import * as THREE from 'three';
import { LIGHTING, TERRAIN } from './glsl';
import { rawMaterial, type Uniforms } from './gpu';
import type { HeightField } from './heightfield';

/** Campionamento degli scan: due copie sfasate per nascondere la ripetizione, triplanare sulle pareti. */
export const LAYERS = /* glsl */ `
uniform sampler2DArray tLayA, tLayB; uniform sampler2D tMask, tFmask;
uniform vec4 uLScale, uLDisp; uniform vec3 uLTint[4]; uniform vec4 uLRough, uLNor;
struct Tap { vec3 alb; float h; vec2 n; float rough, ao; };
void variants(vec2 uv, float seed, out vec2 a, out vec2 b, out float k){ float v=vnoise(uv*.31+seed*17.)*6., i=floor(v); k=smoothstep(.25,.75,v-i); a=sin(vec2(3.,7.)*(i+seed))*.5; b=sin(vec2(3.,7.)*(i+1.+seed))*.5; }
Tap tapUV(vec2 uv, vec2 dx, vec2 dy, int L, vec2 lock){ vec2 a,b; float k; variants(uv,float(L),a,b,k); a*=lock; b*=lock; float l=float(L);
  vec4 A=mix(textureGrad(tLayA,vec3(uv+a,l),dx,dy),textureGrad(tLayA,vec3(uv+b,l),dx,dy),k), B=mix(textureGrad(tLayB,vec3(uv+a,l),dx,dy),textureGrad(tLayB,vec3(uv+b,l),dx,dy),k);
  Tap t; t.alb=pow(A.rgb,vec3(2.2)); t.h=A.a; t.n=B.xy*2.-1.; t.rough=B.z; t.ao=B.w; return t; }
Tap tapMix(Tap a, Tap b, float k){ a.alb=mix(a.alb,b.alb,k); a.h=mix(a.h,b.h,k); a.n=mix(a.n,b.n,k); a.rough=mix(a.rough,b.rough,k); a.ao=mix(a.ao,b.ao,k); return a; }
float layerH(vec2 uv, int L, float lod, vec2 lock){ vec2 a,b; float k; variants(uv,float(L),a,b,k); return mix(textureLod(tLayA,vec3(uv+a*lock,float(L)),lod).a,textureLod(tLayA,vec3(uv+b*lock,float(L)),lod).a,k); }
/** Chi sporge di più vince: ciottoli che emergono dalla sabbia invece di sfumarvi. */
vec4 heightBlend(vec4 w, vec4 h, float soft){ vec4 x=h*.55+w*1.35-step(w,vec4(.004))*9.; float m=max(max(x.x,x.y),max(x.z,x.w))-soft; x=max(x-m,0.); return x/(x.x+x.y+x.z+x.w); }
`;

/** Di quanti metri gli scan sollevano il suolo lungo la normale: chi ci cammina sopra deve saperlo. Vuole i pesi dell'era. */
export const LIFT = /* glsl */ `
float layerLift(vec2 p, float h, vec3 n, float lod){ vec4 mk=textureLod(tMask,p/NS+.5,0.), w=layerWeights(p,h,n,mk), hh=vec4(.5);
  if(w.x>.004) hh.x=layerH(p/uLScale.x,0,max(0.,lod-log2(uLScale.x)),vec2(1)); if(w.y>.004) hh.y=layerH(p/uLScale.y,1,max(0.,lod-log2(uLScale.y)),vec2(1)); if(w.w>.004) hh.w=layerH(p/uLScale.w,3,max(0.,lod-log2(uLScale.w)),vec2(1));
  if(w.z>.004){ float l=max(0.,lod-log2(uLScale.z)); vec2 a=abs(n.xz); float k=smoothstep(-.15,.15,a.x-a.y); hh.z=mix(layerH(vec2(p.x,h)/uLScale.z,2,l,vec2(1,0)),layerH(vec2(p.y,h)/uLScale.z,2,l,vec2(1,0)),k); }
  return dot(heightBlend(w,hh,.35),(hh-.5)*uLDisp); }
`;

const N = 256, B = 64, LEVELS = 11, C0 = 0.05;

const VERT = (era: string) => TERRAIN + LAYERS + /* glsl */ `
in vec3 position; in vec4 iBlock; uniform mat4 viewProj; uniform vec3 uCam; uniform float uTime;
out vec3 vP; out vec3 vW; flat out float vCell;
${era}${LIFT}
void main(){
  float c=iBlock.z; vec2 g=position.xy, p=iBlock.xy+g*c, d=abs(p-uCam.xz); float m=smoothstep(.74,.955,max(d.x,d.y)/(c*${(N / 2).toFixed(1)}));
  p-=fract(g*.5)*2.*c*m; float h=terrainH(p), dist=distance(vec3(p.x,h,p.y),uCam); vec3 q=vec3(p.x,h,p.y);
  float amp=smoothstep(85.,35.,dist);
  if(amp>0.){ vec3 n=decN(terrainN(p).xy); q+=n*layerLift(p,h,n,log2(max(c*(1.+m)*1.3*2048.,1.)))*amp; }
  vP=vec3(p.x,h,p.y); vW=q; vCell=c; gl_Position=viewProj*vec4(q,1.); }`;

const FRAG = (era: string) => TERRAIN + LAYERS + LIGHTING + /* glsl */ `
in vec3 vP; in vec3 vW; flat in float vCell; out vec4 outColor;
${era}
void main(){
  vec2 p=vP.xz; float dist=distance(vW,uCam); vec4 nt=terrainN(p); vec3 N0=decN(nt.xy); vec4 mk=nearK(p)>0.?texture(tMask,p/NS+.5)*vec4(vec3(nearK(p)),1.):vec4(0);
  vec4 w=layerWeights(p,vP.y,N0,mk); vec2 dx=dFdx(p),dy=dFdy(p); vec3 px=dFdx(vP),py=dFdy(vP);
  // Da lontano gli stessi scan tornano a scala maggiore: niente ripetizioni a perdita d'occhio.
  float fs=smoothstep(24.,150.,dist); Tap t[4]; vec4 hh=vec4(0);
  for(int i=0;i<4;i++){ if(i==2||w[i]<.004) continue; float s=uLScale[i]; Tap a=tapUV(p/s,dx/s,dy/s,i,vec2(1)); if(fs>0.) a=tapMix(a,tapUV(p/(s*7.3)+.37,dx/(s*7.3),dy/(s*7.3),i,vec2(1)),fs*.75); t[i]=a; hh[i]=a.h; }
  vec3 cliffN=N0;
  if(w.z>.004){ vec2 a=abs(N0.xz); float k=smoothstep(-.15,.15,a.x-a.y), s=uLScale.z; vec2 ux=vP.xy/s,uz=vP.zy/s; Tap A,C; bool ha=k<1.,hc=k>0.;
    if(ha){ A=tapUV(ux,px.xy/s,py.xy/s,2,vec2(1,0)); if(fs>0.) A=tapMix(A,tapUV(ux/6.1,px.xy/(s*6.1),py.xy/(s*6.1),2,vec2(1,0)),fs*.8); }
    if(hc){ C=tapUV(uz,px.zy/s,py.zy/s,2,vec2(1,0)); if(fs>0.) C=tapMix(C,tapUV(uz/6.1,px.zy/(s*6.1),py.zy/(s*6.1),2,vec2(1,0)),fs*.8); }
    vec3 na=ha?normalize(vec3(N0.x+A.n.x*uLNor.z,N0.y+A.n.y*uLNor.z,N0.z)):vec3(0), nc=hc?normalize(vec3(N0.x,N0.y+C.n.y*uLNor.z,N0.z+C.n.x*uLNor.z)):vec3(0);
    if(ha&&hc){ t[2]=tapMix(A,C,k); cliffN=normalize(mix(na,nc,k)); } else if(ha){ t[2]=A; cliffN=na; } else { t[2]=C; cliffN=nc; } hh.z=t[2].h; }
  // Il campo lontano ha maglie da 16 m: creste e canaloni minori nascono qui, solo nella normale.
  float fk=(1.-nearK(p))*smoothstep(7000.,2500.,dist); if(fk>0.){ float st=1.-N0.y, e=5.; vec2 q=p*.021+vec2(0,vP.y*.012); vec2 g=vec2(fbm(q+vec2(e*.021,0))-fbm(q),fbm(q+vec2(0,e*.021))-fbm(q)); vec2 q2=p*.09; g+=.45*vec2(fbm(q2+vec2(.09,0))-fbm(q2),fbm(q2+vec2(0,.09))-fbm(q2)); vec3 d=normalize(vec3(N0.x-g.x*fk*(1.4+9.*st),N0.y,N0.z-g.y*fk*(1.4+9.*st))); N0=d; cliffN=d; w=mix(w,layerWeights(p,vP.y,N0,mk),fk); }
  vec4 b=heightBlend(w,hh,.18); Surf s; s.alb=vec3(0); s.rough=0.; s.ao=0.; s.f0=.04; s.emis=vec3(0); s.sss=vec3(0); s.gn=N0; vec3 nn=vec3(0);
  for(int i=0;i<4;i++){ if(b[i]<=0.) continue; s.alb+=b[i]*t[i].alb*uLTint[i]; s.rough+=b[i]*sat(t[i].rough*uLRough[i]); s.ao+=b[i]*t[i].ao; nn+=b[i]*(i==2?cliffN:normalize(vec3(N0.x+t[i].n.x*uLNor[i],N0.y,N0.z+t[i].n.y*uLNor[i]))); }
  s.n=normalize(nn); float sunV=nt.z, skyV=nt.w;
  // Variazione a grande scala: nessun suolo reale ha una tinta sola.
  float mac=fbm(p*.021)*.6+fbm(p*.0043)*.4; s.alb*=mix(.72,1.3,mac);
  terrainSurface(s,p,vP,vW,dist,b,t,mk,w,sunV,skyV);
  if(sunV>.002) sunV*=objShadow(vW,s.gn,gl_FragCoord.xy);
  outColor=shade(s,vW,sunV,skyV); }`;

export type LayerParams = { scale: readonly number[]; disp: readonly number[]; tint: readonly (readonly number[])[]; rough: readonly number[]; normal: readonly number[] };

export const layerUniforms = (l: LayerParams): Uniforms => ({
  uLScale: { value: new THREE.Vector4(...l.scale) }, uLDisp: { value: new THREE.Vector4(...l.disp) }, uLRough: { value: new THREE.Vector4(...l.rough) }, uLNor: { value: new THREE.Vector4(...l.normal) },
  uLTint: { value: l.tint.map((t) => new THREE.Vector3(...t)) },
});

/** Clipmap geometrica: 11 anelli concentrici da 5 cm a 51 m per quadretto, un'unica draw call. */
export class Terrain {
  readonly mesh: THREE.Mesh;
  private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly blocks = new THREE.InstancedBufferAttribute(new Float32Array(LEVELS * 16 * 4), 4);
  private readonly box = new THREE.Box3();

  constructor(private readonly field: HeightField, uniforms: Uniforms, glsl: { weights: string; surface: string }, private readonly density: number) {
    // Due quadretti di sormonto per lato coprono lo scarto di aggancio fra anelli contigui.
    const n = B + 4, pos = new Float32Array((n + 1) ** 2 * 3), idx = new Uint32Array(n * n * 6);
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos[k++] = i - 2; pos[k++] = j - 2; pos[k++] = 0; }
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.set([a, d, b, a, c, d], k); k += 6; }
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.blocks.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('iBlock', this.blocks);
    this.mesh = new THREE.Mesh(this.geo, rawMaterial({ vert: VERT(glsl.weights), frag: FRAG(glsl.weights + glsl.surface), uniforms }));
    this.mesh.frustumCulled = false;
  }

  update(cam: THREE.Vector3, frustum: THREE.Frustum) {
    const a = this.blocks.array as Float32Array, { min, max } = this.box;
    let n = 0;
    for (let l = 0; l < LEVELS; l++) {
      const c = C0 * this.density * 2 ** l, s = 2 * c, ox = Math.round(cam.x / s) * s - (N / 2) * c, oz = Math.round(cam.z / s) * s - (N / 2) * c;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        if (l > 0 && i > 0 && i < 3 && j > 0 && j < 3) continue;
        const x = ox + i * B * c, z = oz + j * B * c, w = B * c, h = this.field.height(x + w / 2, z + w / 2), pad = Math.min(1400, 3 + w * 1.6);
        min.set(x - s, h - pad, z - s); max.set(x + w + s, h + pad, z + w + s);
        if (!frustum.intersectsBox(this.box)) continue;
        a[n * 4] = x; a[n * 4 + 1] = z; a[n * 4 + 2] = c; n++;
      }
    }
    this.geo.instanceCount = n;
    this.blocks.clearUpdateRanges();
    this.blocks.addUpdateRange(0, n * 4);
    this.blocks.needsUpdate = true;
  }

  dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
