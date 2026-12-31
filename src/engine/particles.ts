import * as THREE from 'three';
import { LIGHTING, TERRAIN } from './glsl';
import { OVER, rawMaterial, type Uniforms } from './gpu';
import { mulberry } from './props';
import { WATERLINE } from './water';

/** Particelle senza stato: la posizione è funzione del seme e del tempo, avvolta attorno alla camera. */
export type DriftParams = { kind: 'drift'; count: number; box: readonly [number, number, number]; velocity: readonly [number, number, number]; turbulence: number; size: readonly [number, number]; color: readonly [number, number, number]; emissive: number; nearLava?: boolean; streak?: number; glint?: number; /** Neve marina: sta nel mare in cui si scende, le altre ne restano fuori. */ inWater?: boolean };
/** Colonne di vapore o fumo che salgono da punti fissi. */
export type PlumeParams = { kind: 'plume'; sources: readonly { x: number; y: number; z: number; r: number; h: number; n: number }[]; color: readonly [number, number, number]; opacity: number; wind: readonly [number, number]; glow: number };
export type ParticleParams = DriftParams | PlumeParams;

const SOFT = /* glsl */ `uniform sampler2D tSceneDepth; uniform vec2 uRes; uniform mat4 uInvP; float sceneZ(){ vec2 u=gl_FragCoord.xy/uRes; vec4 p=uInvP*vec4(vec3(u,textureLod(tSceneDepth,u,0.).r)*2.-1.,1.); return -p.z/p.w; }`;

const DRIFT_VERT = TERRAIN + LIGHTING + /* glsl */ `uniform float uWet; in vec3 position; in vec4 iSeed; uniform mat4 uView,uProj; uniform vec3 uBox,uVel; uniform vec2 uSize; uniform float uTurb,uNearLava,uStreak,uPx; out vec2 vQ; out float vZ,vA,vK; out vec3 vW;
void main(){ float sp=.6+.8*iSeed.w; vec3 q=iSeed.xyz*uBox+uVel*uTime*sp; float a=uTime*(.5+iSeed.w)+iSeed.x*40.; q+=uTurb*vec3(sin(a*1.1+iSeed.y*9.)+.5*sin(a*2.7),.6*sin(a*.9+iSeed.z*7.),cos(a*1.3+iSeed.x*8.)+.5*cos(a*2.3)); vec3 c=uCam+vec3(0,uBox.y*.28,0); vec3 p=mod(q-c+uBox*.5,uBox)-uBox*.5; vec3 w=c+p; vec3 e=abs(p)/(uBox*.5); vA=smoothstep(1.,.75,max(e.x,max(e.y,e.z)));
  float gh=w.y-terrainHFast(w.xz); vA*=smoothstep(0.,.12,gh); if(uNearLava>.5) vA*=smoothstep(.004,.05,lavaField(w.xz).w)*smoothstep(26.,5.,gh)*step(iSeed.y,.25+4.*lavaField(w.xz).w);

#ifdef IN_WATER
  vA*=smoothstep(.05,.5,uSea.x-w.y);
#else
  if(uSea.y>0.) vA*=smoothstep(0.,.4,w.y-uSea.x)*step(uWet,.75);
#endif
  vec4 v=uView*vec4(w,1.); float s=mix(uSize.x,uSize.y,iSeed.w*iSeed.w); float px=-v.z*uPx; float k=max(s,px*.75); vA*=sq(s/k); vec2 ax=vec2(1,0); vec2 vel=(uView*vec4(uVel,0.)).xy; if(uStreak>0.&&length(vel)>1e-3) ax=normalize(vel); vec2 ay=vec2(-ax.y,ax.x); v.xy+=(ax*position.x*(1.+uStreak)+ay*position.y)*k; vQ=position.xy; vZ=-v.z; vK=iSeed.w; vW=w; if(vA<=.002) v.xyz=vec3(0,0,10.); gl_Position=uProj*v; }`;
const DRIFT_FRAG = TERRAIN + LIGHTING + `\n#ifdef IN_WATER\n${WATERLINE}uniform mat4 uInvVP;\n#endif\n` + SOFT + /* glsl */ `uniform vec3 uCol; uniform float uEmi,uGlint; in vec2 vQ; in float vZ,vA,vK; in vec3 vW; out vec4 o;
void main(){ float d=dot(vQ,vQ); if(d>1.) discard; float a=exp(-d*3.2)*(1.-d)*vA*smoothstep(0.,.25,sceneZ()-vZ)*smoothstep(.12,.7,vZ/(1.+6.*step(.001,uEmi))); if(a<.003) discard; vec3 v=normalize(uCam-vW); vec3 c;
#ifdef IN_WATER
  if(!wetAt(gl_FragCoord.xy/uRes,uInvVP)) discard;
  float dp=max(uSea.x-vW.y,0.), g=pow(sat(dot(-v,uSeaSun)),5.)*5.+.5; o=vec4((uCol*(uSunCol*uSunDir.y*g*caustic(vW,2.)/PI*seaDown(dp)+seaGlow(dp)*2.))*exp(-uSeaExt*vZ)*a,a); return;
#endif
  if(uEmi>0.){ c=uCol*uEmi*(.35+.65*sq(sin(uTime*(3.+vK*9.)+vK*60.)))*mix(.4,1.,vK); o=vec4(c*a,0.); return; }
  float ph=pow(sat(dot(-v,uSunDir)),6.)*2.4+.35; c=uCol*(uSunCol*terrainN(vW.xz).z*ph/PI+uSH[0]+lavaLight(vW.xz,vec3(0,1,0))); if(uGlint>0.) c+=uSunCol*uGlint*pow(sat(sin(uTime*(2.+5.*vK)+vK*300.)),24.)*(.3+2.*pow(sat(dot(-v,uSunDir)),3.)); o=vec4(c*a,a); }`;

const PLUME_VERT = TERRAIN + LIGHTING + /* glsl */ `in vec3 position; in vec4 iSrc,iSeed; uniform mat4 uView,uProj; uniform vec2 uWind; out vec2 vQ; out float vZ,vA,vT,vS,vR; out vec3 vW;
void main(){ float life=fract(iSeed.x+uTime*(.05+.03*iSeed.y)/max(.35,iSrc.w*.12)), H=iSeed.w; float y=life*H; float r=iSrc.w*(.32+life*1.7*sqrt(H/ (iSrc.w*4.+2.)))*(.7+.6*iSeed.z); float an=iSeed.y*6.283; vec3 w=iSrc.xyz+vec3(cos(an),0,sin(an))*iSrc.w*.62*sqrt(iSeed.z)*(1.-life*.5)+vec3(uWind.x,0,uWind.y)*pow(y,1.25)*.16; w.y+=y; w.xz+=.25*r*vec2(sin(uTime*.31+an*3.),cos(uTime*.27+an*5.));
  vA=smoothstep(0.,.12,life)*pow(1.-life,1.4); vec4 v=uView*vec4(w,1.); float ro=an+uTime*.05*(iSeed.z-.5); vec2 q=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*position.xy; v.xy+=q*r; vQ=position.xy; vZ=-v.z; vT=life; vS=iSeed.z*31.+iSeed.x*7.; vR=r; vW=w; gl_Position=uProj*v; }`;
const PLUME_FRAG = TERRAIN + LIGHTING + SOFT + /* glsl */ `uniform vec3 uCol; uniform float uOp,uGlow; in vec2 vQ; in float vZ,vA,vT,vS,vR; in vec3 vW; out vec4 o;
void main(){ float d=length(vQ); if(d>1.) discard; vec2 q=vQ*1.5+vS; float n=fbm(q+vec2(0,-uTime*.09)+.6*vnoise(q*1.7+uTime*.05)); float a=smoothstep(1.,.15,d+(n-.5)*1.5)*smoothstep(1.,.55,d)*vA*uOp*smoothstep(0.,vR*.6,sceneZ()-vZ)*smoothstep(.5,3.5,vZ); if(a<.002) discard; vec3 v=normalize(uCam-vW); vec4 nt=terrainN(vW.xz);
  float ph=.45+2.2*pow(sat(dot(-v,uSunDir)),5.); float e=.16, nx=fbm(q+vec2(e,0))-n; vec3 c=uCol*(uSunCol*mix(nt.z,1.,.3)*ph/PI*(.75+nx*3.*sign(uSunDir.x))+shIrr(vec3(0,1,0))*.9+lavaLight(vW.xz,vec3(0,-1,0))*uGlow+uFlash*.4); o=vec4(max(c,0.)*a,a); }`;

export class Particles {
  readonly meshes: THREE.Mesh[] = [];
  readonly inWater = new Set<THREE.Mesh>();
  private readonly px: THREE.IUniform<number>[] = [];

  constructor(list: readonly ParticleParams[], sceneU: Uniforms) {
    const rnd = mulberry(5150), quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
    const blend = { ...OVER, side: THREE.DoubleSide } as const;
    for (const p of list) {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      let m: THREE.RawShaderMaterial;
      if (p.kind === 'drift') {
        const px = { value: 0.001 }; this.px.push(px);
        g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: p.count * 4 }, rnd), 4)); g.instanceCount = p.count;
        m = rawMaterial({ vert: DRIFT_VERT, frag: DRIFT_FRAG, uniforms: { ...sceneU, uBox: { value: new THREE.Vector3(...p.box) }, uVel: { value: new THREE.Vector3(...p.velocity) }, uSize: { value: new THREE.Vector2(...p.size) }, uTurb: { value: p.turbulence }, uNearLava: { value: p.nearLava ? 1 : 0 }, uStreak: { value: p.streak ?? 0 }, uPx: px, uCol: { value: new THREE.Vector3(...p.color) }, uEmi: { value: p.emissive }, uGlint: { value: p.glint ?? 0 } }, defines: p.inWater ? { IN_WATER: 1 } : {}, ...blend });
      } else {
        const src: number[] = [], seed: number[] = [];
        for (const s of p.sources) for (let i = 0; i < s.n; i++) { src.push(s.x, s.y, s.z, s.r); seed.push(rnd(), rnd(), rnd(), s.h * (0.7 + 0.6 * rnd())); }
        g.setAttribute('iSrc', new THREE.InstancedBufferAttribute(Float32Array.from(src), 4)); g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(Float32Array.from(seed), 4)); g.instanceCount = src.length / 4;
        m = rawMaterial({ vert: PLUME_VERT, frag: PLUME_FRAG, uniforms: { ...sceneU, uWind: { value: new THREE.Vector2(...p.wind) }, uCol: { value: new THREE.Vector3(...p.color) }, uOp: { value: p.opacity }, uGlow: { value: p.glow } }, ...blend });
      }
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = p.kind === 'plume' ? 5 : 6; this.meshes.push(mesh);
      if (p.kind === 'drift' && p.inWater) this.inWater.add(mesh);
    }
  }

  /** Metri per pixel a 1 m: le particelle non scendono mai sotto il pixel, sfumano. */
  update(cam: THREE.PerspectiveCamera, height: number) { const v = (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / height; this.px.forEach((u) => (u.value = v)); }
  dispose() { this.meshes.forEach((m) => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }); }
}
