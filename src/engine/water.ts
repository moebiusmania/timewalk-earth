import * as THREE from 'three';
import { LIGHTING, TERRAIN } from './glsl';
import { blit, fsMaterial, rawMaterial, type Uniforms } from './gpu';
import type { Pool } from '../eras/layout';
import { mulberry } from './props';

type V3 = readonly [number, number, number];
export type SeaParams = {
  level: number; wind: number; height: number; absorb: V3; scatter: V3;
  /** Altezza dei frangenti rispetto a quelli dell'Archeano. */
  surf?: number;
  /** Di quanti metri l'onda risale la riva; quasi zero dove una barra ferma i frangenti prima. */
  swash?: number;
  /** C'è solo dove si può scendere sott'acqua: forza delle caustiche ed esposizione dell'occhio immerso. */
  dive?: { caustics: number; exposure: number };
  /** Acqua torbida a monte, dove z supera `from`; di lì si schiarisce a poco a poco fino a `to`. */
  murk?: { from: number; to: number; absorb: V3; scatter: V3 };
};
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Com'è l'acqua in un punto del cammino: quanto assorbe e quanto diffonde. */
export function seaAt(sea: SeaParams, z: number): { absorb: V3; scatter: V3 } {
  const m = sea.murk;
  if (!m) return sea;
  const t = Math.min(1, Math.max(0, (z - m.to) / (m.from - m.to))), k = t * t * (3 - 2 * t);
  return { absorb: mix(sea.absorb, m.absorb, k), scatter: mix(sea.scatter, m.scatter, k) };
}
export type PoolParams = { pools: readonly Pool[]; absorb: readonly [number, number, number]; scatter: readonly [number, number, number]; steam: number; ice: number };

const WAVES = 40, CASCADES = [131, 23.7, 4.3] as const;
/** Piastrella delle caustiche, in metri. */
const CAUSTIC_TILE = 9;
/** Oltre questa distanza dal livello medio nessun'onda può arrivare alla camera. */
const WAVE_REACH = 1.3;

/** Uniform del mare, uguali per tutti i materiali. Le texture le riempie `Water`. */
export function seaUniforms(sea: SeaParams | null, sunDir: THREE.Vector3): Uniforms {
  // Direzione del sole dopo la rifrazione: sott'acqua è sempre più alto.
  const r = new THREE.Vector3(sunDir.x / 1.333, 0, sunDir.z / 1.333); r.y = Math.sqrt(1 - r.lengthSq());
  const v = (c?: V3) => ({ value: new THREE.Vector3(...(c ?? [0, 0, 0])) });
  return {
    uSea: { value: new THREE.Vector4(sea?.level ?? 0, sea?.dive?.caustics ?? 0, CAUSTIC_TILE, 0) }, uSeaExt: v(sea?.absorb), uSeaCol: v(sea?.scatter), uSeaSun: { value: r },
    uSeaH: { value: sea?.height ?? 0 }, uSurf: { value: sea?.surf ?? 1 }, uSwash: { value: sea?.swash ?? 0.17 }, uWet: { value: 0 }, tCaustic: { value: null }, tD0: { value: null }, tD1: { value: null },
  };
}
/** Dove sta l'occhio: 0 in aria, 1 in acqua, ½ se la linea dell'acqua può attraversare lo schermo. */
export const wetness = (sea: SeaParams | undefined, y: number) => (!sea?.dive ? 0 : y > sea.level + WAVE_REACH ? 0 : y < sea.level - WAVE_REACH ? 1 : 0.5);

/** Mare come somma spettrale diretta: 120 onde su tre piastrelle periodiche, sintetizzate ogni frame. */
const SPEC_FRAG = /* glsl */ `uniform vec4 uW[${WAVES}]; uniform float uL,uTime,uChop; in vec2 vUv; layout(location=0) out vec4 oD; layout(location=1) out vec4 oS;
void main(){ vec2 x=vUv*uL; vec3 d=vec3(0); vec2 s=vec2(0); float j=0.; for(int i=0;i<${WAVES};i++){ vec2 k=uW[i].xy; float K=length(k), a=uW[i].z, th=dot(k,x)-sqrt(9.81*K)*uTime+uW[i].w, c=cos(th), n=sin(th); d+=vec3(-k.x/K*a*n*uChop,a*c,-k.y/K*a*n*uChop); s-=k*a*n; j+=K*a*c; } oD=vec4(d,j); oS=vec4(s,0.,1.); }`;

/** Sole rifratto: una griglia di raggi scende dalla superficie al fondo; dove si addensa, la luce si concentra. */
const CAUSTIC_VERT = /* glsl */ `in vec3 position; uniform vec4 uW[${WAVES}]; uniform float uTime; out vec2 vO;
void main(){ vec2 x=position.xy*${CAUSTIC_TILE.toFixed(1)}, s=vec2(0); for(int i=0;i<${WAVES};i++){ vec2 k=uW[i].xy; s-=k*uW[i].z*sin(dot(k,x)-sqrt(9.81*length(k))*uTime+uW[i].w); } vO=x; gl_Position=vec4((x-s*.25*4.2)/${CAUSTIC_TILE.toFixed(1)}*2.-1.,0.,1.); }`;
const CAUSTIC_FRAG = /* glsl */ `in vec2 vO; out vec4 o; void main(){ vec2 a=dFdx(vO),b=dFdy(vO); o=vec4(min(abs(a.x*b.y-a.y*b.x)*${(1024 ** 2 / CAUSTIC_TILE ** 2).toFixed(1)},9.)); }`;

const SHORE = /* glsl */ `
uniform sampler2D tMask; uniform float uSurf, uSwash;
/** Frangenti: treni d'onda che seguono la costa, si impennano sul basso fondale e salgono sulla battigia. */
vec3 breaker(vec2 p){ // x quota, y schiuma, z risalita
  float S=textureLod(tMask,p/NS+.5,0.).r*160.; float al=vnoise(p*.017)*2.4+vnoise(p*.05)*.7, lam=mix(9.,21.,smoothstep(0.,70.,S)), x=(S+uTime*3.1)/19.+al, id=floor(x), f=fract(x);
  float A=(.45+.75*hash12(vec2(id,3.)))*smoothstep(110.,42.,S)*smoothstep(1.,13.,S)*(.5+.9*vnoise(p*.024+id*7.))*uSurf; float prof=exp(-sq((f-.42)/.13))*step(f,.42)+exp(-sq((f-.42)/.3))*step(.42,f);
  float brk=smoothstep(34.,12.,S)*smoothstep(-1.,3.,S), fo=brk*(smoothstep(.33,.42,f)*exp(-max(f-.42,0.)*7.5))*smoothstep(.3,.75,A+.2);
  float run=(sin(uTime*.42+al*3.)*.5+.5)*uSwash*smoothstep(26.,0.,S); return vec3(A*prof*mix(.95,.5,brk)+run,fo*step(.5,S),run); }
`;

/** Spostamento della superficie a una certa distanza dall'occhio. Vuole TERRAIN, uTime e SHORE. */
const DISPLACE = /* glsl */ `
uniform float uSeaH; uniform sampler2D tD0,tD1;
vec3 seaDisp(vec2 p, float dist, float level){ float dep=level-terrainH(p), at=smoothstep(-.2,7.,dep), lod=max(0.,log2(dist*.035)); vec3 d=vec3(0);
  if(dist<2600.) d+=textureLod(tD0,p/${CASCADES[0]}.,lod).xyz*at*smoothstep(2600.,900.,dist); if(dist<260.) d+=textureLod(tD1,p/${CASCADES[1]},lod+1.).xyz*mix(.35,1.,at)*smoothstep(260.,90.,dist);
  d*=uSeaH; if(dist<700.) d.y+=breaker(p).x; return d; }
`;
/** `wetAt` dice se un pixel parte dall'acqua: conta il punto in cui il raggio attraversa il piano vicino, lo stesso che taglia le onde. Vuole TERRAIN e LIGHTING. */
export const WATERLINE = SHORE + DISPLACE + /* glsl */ `
uniform float uWet;
/** Bilineare a precisione piena: quello della GPU ha 256 passi per texel, e a un palmo dall'occhio si vedono come gradini. */
vec3 smooth4(sampler2D t, vec2 uv){ vec2 x=uv*512.-.5, f=fract(x); ivec2 i=ivec2(floor(x)); 
  #define TX(a,b) texelFetch(t,(i+ivec2(a,b))&511,0).xyz
  return mix(mix(TX(0,0),TX(1,0),f.x),mix(TX(0,1),TX(1,1),f.x),f.y); }
float seaAbove(vec3 q){ vec2 p=q.xz, c=uCam.xz; float at=smoothstep(-.2,7.,uSea.x-terrainH(c)), b0=breaker(c).x; vec2 bg=vec2(breaker(c+vec2(.5,0)).x,breaker(c+vec2(0,.5)).x)-b0; vec3 d=vec3(0); for(int i=0;i<3;i++){ d=(smooth4(tD0,p/${CASCADES[0]}.)*at+smooth4(tD1,p/${CASCADES[1]})*mix(.35,1.,at))*uSeaH; p=q.xz-d.xz; } return q.y-uSea.x-d.y-b0-2.*dot(bg,p-c); }
bool wetAt(vec2 uv, mat4 inv){ if(uWet!=.5) return uWet>.5; vec4 q=inv*vec4(uv*2.-1.,-1.,1.); return seaAbove(q.xyz/q.w)<0.; }
`;

const SEA_VERT = TERRAIN + 'uniform float uTime;' + SHORE + DISPLACE + /* glsl */ `
in vec3 position; uniform mat4 viewProj; uniform vec3 uCam; uniform float uLevel; out vec3 vW; out vec2 vP;
void main(){ vec2 p=position.xz+uCam.xz; vec3 d=seaDisp(p,length(position.xz),uLevel); vP=p; vW=vec3(p.x+d.x,uLevel+d.y,p.y+d.z); gl_Position=viewProj*vec4(vW,1.); }`;
const POOL_VERT = /* glsl */ `in vec3 position; in vec4 iPool; uniform mat4 viewProj; out vec3 vW; out vec2 vP,vR; void main(){ vR=position.xz*1.7; vW=vec3(iPool.x+position.x*iPool.w*1.7,iPool.y,iPool.z+position.z*iPool.w*1.7); vP=vW.xz; gl_Position=viewProj*vec4(vW,1.); }`;

const FRAG = TERRAIN + LIGHTING + SHORE + /* glsl */ `
uniform sampler2D tSceneDepth,tSceneColor,tS0,tS1,tS2,tD0,tD1; uniform mat4 viewProj,uInvVP; uniform vec2 uRes; uniform vec3 uAbs,uScat,uMurkA,uMurkS; uniform vec2 uMurkZ; uniform float uSeaH,uIce,uLevel;
in vec3 vW; in vec2 vP; out vec4 o;
#ifndef SEA
in vec2 vR; uniform float uCut;
#endif
vec3 wpos(vec2 uv){ vec4 p=uInvVP*vec4(vec3(uv,textureLod(tSceneDepth,uv,0.).r)*2.-1.,1.); return p.xyz/p.w; }
vec4 ssr(vec3 p, vec3 r, float j){ float dist=distance(p,uCam), t=.12+dist*.012; for(int i=0;i<30;i++){ vec3 q=p+r*t*(1.+j*.16); vec4 c=viewProj*vec4(q,1.); if(c.w<=0.) break; vec2 u=c.xy/c.w*.5+.5; if(any(lessThan(u,vec2(.002)))||any(greaterThan(u,vec2(.998)))) break; vec3 s=wpos(u); float ds=distance(s,uCam),dq=distance(q,uCam); if(ds<dq-.02&&dq-ds<t*.45+.3&&textureLod(tSceneDepth,u,0.).r<1.){ vec2 e=smoothstep(vec2(0),vec2(.07),u)*smoothstep(vec2(1),vec2(.93),u); return vec4(min(textureLod(tSceneColor,u,0.).rgb,vec3(60.)),e.x*e.y); } t*=1.19; } return vec4(0); }
/** Merletto di schiuma: bolle di tre taglie che si aprono e si strappano, con spessore irregolare. */
float lace(vec2 p, float t){ vec2 q=wobble(p*.9+vec2(t*.07,-t*.05)); float th=vnoise(p*2.3+t*.3); float a=voro(q*1.6,t*.5).x,b=voro(q*4.3+4.,t*.8).x,c=voro(q*10.7,t).x; float w=min(a*(2.2+5.*th),min(b*(3.+4.*th)+.16,c*4.+.3)); return sat(1.-w)*(.72+.28*vnoise(p*23.)); }
#ifdef SEA
/** La superficie vista da sotto: dentro la finestra di Snell il cielo, fuori lo specchio del fondale. */
vec3 underside(vec3 N, vec3 V, float foam, vec2 uv, float dist){
  vec3 I=-V, L=uSunDir; N=normalize(N*vec3(1.6,1.,1.6)); if(dot(I,N)<.03) N=normalize(N+I*(.03-dot(I,N))); float dp=max(uLevel-uCam.y,0.);
  vec3 g=seaGlow(max(uLevel-vW.y,0.)+.4), T=refract(I,-N,1.333), R=reflect(I,-N); R.y=min(R.y,-.02); R=normalize(R);
  // Dove il fondale riflesso è fuori campo lo si ricostruisce: sabbia alla sua profondità, con le sue caustiche.
  float bed=max(vW.y-terrainHFast(vW.xz),.05), t=min(bed/-R.y,60.); vec3 hit=vW+R*t, Tr=exp(-uSeaExt*t), sand=vec3(.2,.165,.115)*(uSunCol*uSunDir.y/PI*caustic(hit,1.5+log2(1.+t*.3))+shIrr(vec3(0,1,0)))*seaDown(bed);
  vec4 m=ssr(vW,R,ign(gl_FragCoord.xy,uFrame)); vec3 mir=mix(sand,m.rgb,m.a)*Tr+seaGlow(bed*.5)*(1.-Tr);
  if(dot(T,T)<.5) return mix(mir,g*1.6,foam*.5);
  float ct=max(dot(T,N),0.), F=.02+.98*pow(1.-ct,5.); T.y=max(T.y,.01); T=normalize(T); vec3 sky=skyRefl(T,.12)+uSunCol*(pow(max(dot(T,L),0.),700.)*70.+pow(max(dot(T,L),0.),60.)*1.4);
  // Le rocce che emergono si vedono attraverso la finestra, spostate dalle onde.
  vec2 u=clamp(uv+N.xz*vec2(1.,-1.)*.07,vec2(.002),vec2(.998)); vec3 b=wpos(u); if(textureLod(tSceneDepth,u,0.).r<1.&&b.y>uLevel) sky=mix(sky,textureLod(tSceneColor,u,0.).rgb,smoothstep(0.,.4,b.y-uLevel));
  return mix(mix(sky*.95,mir,F),g*2.2,foam*.7); }
#endif
void main(){ vec2 uv=gl_FragCoord.xy/uRes; float dist=distance(vW,uCam); vec3 V=(uCam-vW)/dist, bw=wpos(uv); float under=distance(bw,uCam)-dist; 
  float dep=vW.y-terrainH(vW.xz); vec2 s=vec2(0); float foam=0., rough=.045, vis=1.; float mu=uMurkZ.x>uMurkZ.y?smoothstep(uMurkZ.y,uMurkZ.x,vW.z):0.; vec3 absb=mix(uAbs,uMurkA,mu), scat=mix(uScat,uMurkS,mu);
#ifdef SEA
  vec2 p=vP; float at=smoothstep(-.2,7.,dep), sh=mix(.28,1.,at); s+=texture(tS0,p/${CASCADES[0]}.).xy*at+texture(tS1,p/${CASCADES[1]}).xy*sh+texture(tS2,p/${CASCADES[2]}).xy*mix(.35,1.,at)*smoothstep(170.,25.,dist); s*=uSeaH;
  float jac=(texture(tD0,p/${CASCADES[0]}.).w*at+texture(tD1,p/${CASCADES[1]}).w*sh)*uSeaH; foam+=smoothstep(.46,.95,jac)*.8*smoothstep(900.,200.,dist);
  if(dist<700.){ vec3 b=breaker(p); float e=.35; s+=vec2(breaker(p+vec2(e,0)).x-b.x,breaker(p+vec2(0,e)).x-b.x)/e; foam+=b.y; } rough=mix(.05,.2,smoothstep(20.,900.,dist));
#else
  if(length(vR)>uCut) discard;
  s+=(texture(tS2,vP/3.1).xy*.09+texture(tS2,vP/1.3+.3).yx*.05)*(1.-uIce);
#endif
  vec3 N=normalize(vec3(-s.x,1.,-s.y));
#ifdef SEA
  if(!gl_FrontFacing){ o=vec4(min(underside(N,V,sat(foam),uv,dist),vec3(2500.)),1.); return; }
#endif
  if(dot(N,V)<.02) N=normalize(N+V*(.03-dot(N,V)));
  float nv=max(dot(N,V),.02), F=.02+.98*pow(1.-nv,5.); 
  // Rifrazione: il fondo si legge attraverso l'acqua, poi il ferro disciolto assorbe rosso e blu.
  vec2 ru=uv+N.xz*vec2(1.,-1.)*.055*sat(under*.6)/(1.+dist*.06); vec3 rw=wpos(ru); float th=distance(rw,uCam)-dist; if(th<0.){ ru=uv; th=max(under,0.); }
  th=min(th,textureLod(tSceneDepth,ru,0.).r>=1.?1e3:th); vec3 bed=textureLod(tSceneColor,ru,0.).rgb, Tr=exp(-absb*(th+max(dep,0.)*.6*step(uSea.y,0.))); vec4 nt=terrainN(vW.xz); float sunV=nt.z*objShadow(vW,vec3(0,1,0),gl_FragCoord.xy);
  vec3 L=uSunDir; float sssW=pow(sat(dot(V,-normalize(L+N*.45))),4.)*.62*sat(.12+max(0.,vW.y-uLevel-.15)*.8)*mix(.55,1.25,vnoise(vP*vec2(.9,.35))); vec3 inl=uSunCol*sunV*(max(L.y,.05)*.32+sssW)+shIrr(vec3(0,1,0))*1.15; vec3 body=scat*inl/PI*3.; vec3 refr=bed*Tr+body*(1.-Tr);
  vec3 R=reflect(-V,N); R.y=abs(R.y)+.004; R=normalize(R); vec3 env=skyRefl(R,rough*.6);
#ifndef SEA
  vec4 rs=ssr(vW,R,ign(gl_FragCoord.xy,uFrame)); env=mix(env,rs.rgb,rs.a);
#endif
  vec3 c=mix(refr,env,F)+ggx(N,V,L,max(rough,.06),.02)*uSunCol*sunV*(1.-foam*.8);
#ifdef SEA
  float lc=lace(vP*.55,uTime*.7); foam=sat(foam*1.25)*mix(.35,1.,smoothstep(0.,.5,foam)); float fk=smoothstep(1.-foam,1.35-foam,lc+.22*vnoise(vP*9.)); fk*=smoothstep(0.,.05,dep+.03); vec3 fa=vec3(.62,.66,.55)*(uSunCol*sunV*max(L.y,.1)/PI*1.4+shIrr(vec3(0,1,0))); c=mix(c,fa,fk*.88); c=mix(bed,c,smoothstep(0.,.05,under));
#else
  if(uIce>0.){ // Velo di ghiaccio sottile: lastre trasparenti, fratture chiare, brina sui bordi.
    vec3 v1=voro(wobble(vP*.55),1.), v2=voro(wobble(vP*1.7),2.); float cr=exp(-v1.x*62.)*.75+exp(-v2.x*70.)*.28; float open=smoothstep(.40,.47,fbm(vP*.17+vW.y*9.)); float fr=(cr+.16*smoothstep(.35,.8,fbm(vP*2.1)))*open; vec3 snow=vec3(.75,.84,.9)*(uSunCol*sunV*max(L.y,.1)/PI+shIrr(vec3(0,1,0))); c=mix(c,snow,sat(fr)*uIce*.8); c=mix(c,snow,smoothstep(.16,.02,dep)*.8*open); }
  c=mix(bed,c,smoothstep(0.,.03,under));
#endif
  o=vec4(min(c,vec3(2500.)),1.); }`;

export class Water {
  readonly meshes: THREE.Mesh[] = [];
  private readonly owned: { dispose(): void }[] = [];
  private readonly passes: { m: THREE.RawShaderMaterial; t: THREE.WebGLRenderTarget }[] = [];
  private caustics: { scene: THREE.Scene; target: THREE.WebGLRenderTarget } | null = null;

  constructor(private readonly r: THREE.WebGLRenderer, sceneU: Uniforms, sea: SeaParams | null, pools: PoolParams | null) {
    const rnd = mulberry(77), windDir = 0.35;
    CASCADES.forEach((L, c) => {
      const w: THREE.Vector4[] = [], lo = c === 2 ? 3 : 2, hi = c === 0 ? 11 : 17;
      let rms = 0;
      while (w.length < WAVES) {
        const n = lo + rnd() ** 1.6 * (hi - lo), a = windDir + (rnd() + rnd() + rnd() - 1.5) * (c === 0 ? 0.9 : 1.9), i = Math.round(Math.cos(a) * n), j = Math.round(Math.sin(a) * n);
        if (!i && !j) continue;
        const kx = (i * 2 * Math.PI) / L, kz = (j * 2 * Math.PI) / L, K = Math.hypot(kx, kz), amp = K ** -1.75 * (0.5 + rnd());
        w.push(new THREE.Vector4(kx, kz, amp, rnd() * 6.283)); rms += (K * amp) ** 2 / 2;
      }
      const target = [0.075, 0.1, 0.12][c]! * (sea?.wind ?? 1), f = target / Math.sqrt(rms);
      w.forEach((v) => (v.z *= f));
      const t = new THREE.WebGLRenderTarget(512, 512, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, depthBuffer: false });
      this.passes.push({ m: fsMaterial(SPEC_FRAG, { uW: { value: w }, uL: { value: L }, uTime: sceneU.uTime!, uChop: { value: 0.85 } }), t });
    });
    const tex = (c: number, i: number) => ({ value: this.passes[c]!.t.textures[i]! });
    sceneU.tD0!.value = this.passes[0]!.t.textures[0]; sceneU.tD1!.value = this.passes[1]!.t.textures[0];
    if (sea?.dive) sceneU.tCaustic!.value = this.addCaustics(sceneU.uTime!);
    const m = sea?.murk, none = [0, 0, 0] as const, murk = { uMurkZ: { value: new THREE.Vector2(m?.from ?? 0, m?.to ?? 0) }, uMurkA: { value: new THREE.Vector3(...(m?.absorb ?? none)) }, uMurkS: { value: new THREE.Vector3(...(m?.scatter ?? none)) } };
    const common = { ...sceneU, ...murk, tS0: tex(0, 1), tS1: tex(1, 1), tS2: tex(2, 1) };
    const add = (geo: THREE.BufferGeometry, m: THREE.RawShaderMaterial) => { const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 1; this.meshes.push(mesh); this.owned.push(geo, m); };

    if (sea) {
      // Griglia polare: passo proporzionale alla distanza.
      const A = 384, R = 300, pos = new Float32Array((A + 1) * (R + 1) * 3), idx: number[] = [];
      for (let j = 0, k = 0; j <= R; j++) { const rad = j && 0.15 * Math.pow(9500 / 0.15, (j / R) ** 0.92); for (let i = 0; i <= A; i++) { const a = (i / A) * Math.PI * 2; pos[k++] = Math.cos(a) * rad; pos[k++] = 0; pos[k++] = Math.sin(a) * rad; } }
      for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
      add(g, rawMaterial({ vert: SEA_VERT, frag: FRAG, side: THREE.DoubleSide, defines: { SEA: 1 }, uniforms: { ...common, uLevel: { value: sea.level }, uAbs: { value: new THREE.Vector3(...sea.absorb) }, uScat: { value: new THREE.Vector3(...sea.scatter) }, uIce: { value: 0 } } }));
    }
    if (pools) {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('iPool', new THREE.InstancedBufferAttribute(Float32Array.from(pools.pools.flatMap((p) => [p.x, p.level, p.z, p.r])), 4)); g.instanceCount = pools.pools.length;
      add(g, rawMaterial({ vert: POOL_VERT, frag: FRAG, side: THREE.DoubleSide, uniforms: { ...common, uLevel: { value: 0 }, uSeaH: { value: 0 }, uAbs: { value: new THREE.Vector3(...pools.absorb) }, uScat: { value: new THREE.Vector3(...pools.scatter) }, uIce: { value: pools.ice }, uCut: { value: pools.ice ? 1.66 : 1.24 } } }));
    }
  }

  private addCaustics(time: THREE.IUniform) {
    const N = 320, rnd = mulberry(909), w: THREE.Vector4[] = [], pos = new Float32Array((N + 1) ** 2 * 3), idx: number[] = [];
    let rms = 0;
    while (w.length < WAVES) {
      const n = 2 + rnd() ** 1.4 * 11, a = 0.35 + (rnd() + rnd() - 1) * 2.4, i = Math.round(Math.cos(a) * n), j = Math.round(Math.sin(a) * n);
      if (!i && !j) continue;
      const kx = (i * 2 * Math.PI) / CAUSTIC_TILE, kz = (j * 2 * Math.PI) / CAUSTIC_TILE, K = Math.hypot(kx, kz), amp = K ** -2.1 * (0.5 + rnd());
      w.push(new THREE.Vector4(kx, kz, amp, rnd() * 6.283)); rms += (K * amp) ** 2 / 2;
    }
    w.forEach((v) => (v.z *= 0.17 / Math.sqrt(rms)));
    // La griglia sborda dalla piastrella: i raggi che escono da un lato sono quelli che entrano dall'altro.
    for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { pos[k++] = (i / N) * 1.24 - 0.12; pos[k++] = (j / N) * 1.24 - 0.12; pos[k++] = 0; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = rawMaterial({ vert: CAUSTIC_VERT, frag: CAUSTIC_FRAG, uniforms: { uW: { value: w }, uTime: time }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    const mesh = new THREE.Mesh(g, m), scene = new THREE.Scene(), target = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, depthBuffer: false });
    mesh.frustumCulled = false; scene.add(mesh);
    this.owned.push(g, m, target); this.caustics = { scene, target };
    return target.texture;
  }

  update() {
    for (const { m, t } of this.passes) blit(this.r, m, t);
    if (this.caustics) { this.r.setRenderTarget(this.caustics.target); this.r.clear(); this.r.render(this.caustics.scene, eye); }
  }
  dispose() { this.passes.forEach(({ m, t }) => { m.dispose(); t.dispose(); }); this.owned.forEach((o) => o.dispose()); }
}
const eye = new THREE.Camera();
