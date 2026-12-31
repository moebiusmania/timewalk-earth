import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LIGHTING, TERRAIN } from './glsl';
import { rawMaterial, type Uniforms } from './gpu';
import type { HeightField } from './heightfield';
import { LAYERS, LIFT } from './terrain';

/** Un'istanza: x y z scala | quaternione | scala verticale, seme, affondamento, tipo. */
const STRIDE = 12;
export type Instances = number[];
export type PropModel = { lods: THREE.BufferGeometry[]; color: THREE.Texture | null; normal: THREE.Texture | null; live?: Live };
/**
 * Un essere vivente: la forma si muove nel vertex shader e ha una superficie tutta sua.
 * Le sue istanze usano le ultime quattro voci per curvatura del corpo, seme, fase del passo o del nuoto, ampiezza del moto.
 */
export type Live = {
  /** `vec3 deform(vec3 p)`: vede rig, uv, iPos, iVar e uTime. */
  deform: string;
  /** `void liveSurface(inout Surf s, float dist)`: vede vL, vT, vRig, vVar; `thin` è quanta luce passa attraverso. */
  surface: string;
  /** Sta sul fondo: segue anche il rilievo fine degli scan. */
  grounded: boolean;
  /** `bool hollow(vec2 t, vec4 r, vec2 px)`: dove la superficie è bucata, anche nell'ombra che fa. `px`: quanto di `t` copre un pixel. */
  hollow?: string;
};

export function mulberry(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const q = new THREE.Quaternion(), qy = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), axis = new THREE.Vector3();
/** Posa un oggetto sul terreno: ruotato a caso, inclinato con il pendio, in parte sepolto. */
export function place(out: Instances, f: HeightField, x: number, z: number, scale: number, o: { rnd: () => number; sink: number; tilt: number; align: number; squash?: number; kind?: number }) {
  const [gx, gz] = f.gradient(x, z, Math.max(0.5, scale * 0.5));
  nrm.set(-gx * o.align, 1, -gz * o.align).normalize();
  q.setFromUnitVectors(up, nrm);
  axis.set(o.rnd() - 0.5, 0, o.rnd() - 0.5).normalize();
  q.multiply(qy.setFromAxisAngle(axis, (o.rnd() - 0.5) * 2 * o.tilt)).multiply(qy.setFromAxisAngle(up, o.rnd() * 6.2832));
  out.push(x, f.height(x, z) - o.sink * scale, z, scale, q.x, q.y, q.z, q.w, o.squash ?? 0.85 + o.rnd() * 0.35, o.rnd(), o.sink, o.kind ?? 0);
}

const INST_VERT = /* glsl */ `
in vec3 position; in vec3 normal; in vec2 uv; in vec4 iPos, iQuat, iVar;
vec3 rot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
vec3 instPos(){ vec3 p=position; p.y*=iVar.x; return iPos.xyz+rot(iQuat,p)*iPos.w; }
`;
const VERT = INST_VERT + /* glsl */ `
uniform mat4 viewProj; out vec3 vW, vN; out vec2 vT; flat out vec4 vVar; out float vY;
void main(){ vW=instPos(); vN=rot(iQuat,normalize(normal/vec3(1.,iVar.x,1.))); vT=uv; vVar=vec4(iVar.xy,iPos.w,iVar.w); vY=position.y; gl_Position=viewProj*vec4(vW,1.); }`;
const DEPTH_FRAG = `out vec4 o; void main(){ o=vec4(1.); }`;
const DEPTH_VERT = INST_VERT + /* glsl */ `uniform mat4 uLightVP; void main(){ gl_Position=uLightVP*vec4(instPos(),1.); }`;

const LIVE_INST = (l: Live, weights: string) => TERRAIN + LAYERS + (l.grounded ? weights + LIFT : '') + INST_VERT + /* glsl */ `
in vec4 rig; uniform float uTime; uniform vec3 uCam;
${l.deform}
vec3 origin(){ vec3 o=iPos.xyz; ${l.grounded ? 'vec3 n=decN(terrainN(o.xz).xy); o.y+=layerLift(o.xz,terrainH(o.xz),n,7.05)*n.y;' : ''} return o; }
`;
/** La normale si ricava spostando il vertice di poco lungo la superficie: vale per qualunque deformazione. */
const LIVE_VERT = (l: Live, weights: string) => LIVE_INST(l, weights) + /* glsl */ `
uniform mat4 viewProj; out vec3 vW, vN, vL; out vec2 vT; flat out vec4 vVar; flat out float vSize; out vec4 vRig;
void main(){ vec3 n=normalize(normal), t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))), b=cross(n,t), p=deform(position); const float e=.003;
  vN=rot(iQuat,normalize(cross(deform(position+t*e)-p,deform(position+b*e)-p))); vW=origin()+rot(iQuat,p)*iPos.w; vL=position; vT=uv; vVar=iVar; vSize=iPos.w; vRig=rig; gl_Position=viewProj*vec4(vW,1.); }`;
const LIVE_DEPTH = (l: Live, weights: string) => LIVE_INST(l, weights) + /* glsl */ `uniform mat4 uLightVP; out vec2 vT; out vec4 vRig; void main(){ vT=uv; vRig=rig; gl_Position=uLightVP*vec4(origin()+rot(iQuat,deform(position))*iPos.w,1.); }`;
const HOLLOW_FRAG = (hollow: string) => `in vec2 vT; in vec4 vRig; out vec4 o; uniform int uFrame; ${hollow} void main(){ if(hollow(vT,vRig,fwidth(vT))) discard; o=vec4(1.); }`;
/** Quanto si è spostato sullo schermo ogni punto dal fotogramma prima: senza, l'antialias temporale vede solo un mondo fermo. */
const LIVE_VELOCITY = (l: Live, weights: string) => LIVE_INST(l, weights) + `in vec4 pPos, pQuat, pVar; uniform float uTimePrev;\n` + l.deform.replace(/\b(deform|surge)\(/g, '$1Prev(').replace(/\biVar\b/g, 'pVar').replace(/\biPos\b/g, 'pPos').replace(/\buTime\b/g, 'uTimePrev') + /* glsl */ `
uniform mat4 viewProj, uVPNow, uVPPrev; out vec4 vNow, vPrev;
void main(){ vec3 o=origin(), w=o+rot(iQuat,deform(position))*iPos.w, p=o-iPos.xyz+pPos.xyz+rot(pQuat,deformPrev(position))*pPos.w; vNow=uVPNow*vec4(w,1.); vPrev=uVPPrev*vec4(p,1.); gl_Position=viewProj*vec4(w,1.); }`;
const VELOCITY_FRAG = /* glsl */ `uniform sampler2D tDepth; in vec4 vNow, vPrev; out vec4 o; void main(){ float d=texelFetch(tDepth,ivec2(gl_FragCoord.xy),0).r; if(gl_FragCoord.z>d+(1.-d)*.004) discard; o=vec4((vNow.xy/vNow.w-vPrev.xy/vPrev.w)*.5,1.,1.); }`;
const LIVE_FRAG = (l: Live) => TERRAIN + LIGHTING + /* glsl */ `
in vec3 vW, vN, vL; in vec2 vT; flat in vec4 vVar; flat in float vSize; in vec4 vRig; out vec4 outColor; float thin=0.;
/** Rilievo da una quota in unità del corpo, con le derivate di schermo. */
vec3 bump(vec3 N, float h, float k){ vec3 a=dFdx(vW),b=dFdy(vW),r1=cross(b,N),r2=cross(N,a); float d=dot(a,r1); h*=vSize*k; return normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)); }
${l.hollow ?? ''}
${l.surface}
void main(){ ${l.hollow ? 'if(hollow(vT,vRig,fwidth(vT))) discard; ' : ''}float dist=distance(vW,uCam); vec3 V=(uCam-vW)/dist, G=normalize(vN), F=cross(dFdx(vW),dFdy(vW)); if(dot(F,V)<0.) F=-F; if(dot(G,F)<0.) G=-G;
  Surf s; s.gn=G; s.n=G; s.alb=vec3(.3); s.rough=.5; s.ao=1.; s.f0=.04; s.emis=vec3(0); s.sss=vec3(0); vec4 nt=terrainN(vW.xz); float gh=terrainHFast(vW.xz);
  liveSurface(s,dist); float sunV=mix(nt.z,1.,smoothstep(1.,6.,vW.y-gh)); if(sunV>.002) sunV*=objShadow(vW,G,gl_FragCoord.xy);
  float dp=max(uSea.x-vW.y,0.); s.emis+=thin*s.alb*(uSunCol*sunV*max(dot(-G,uSeaSun),0.)/PI*seaDown(dp)+seaGlow(dp)*.6);
  outColor=shade(s,vW,sunV,mix(nt.w,1.,.5)); }`;

const FRAG = (surface: string) => TERRAIN + LAYERS + LIGHTING + /* glsl */ `
uniform sampler2D tScan, tScanN; uniform float uScanAvg, uHasScan;
in vec3 vW, vN; in vec2 vT; flat in vec4 vVar; in float vY; out vec4 outColor;
${surface}
void main(){
  vec3 G=normalize(vN), N=G, scan=vec3(1.); float dist=distance(vW,uCam);
  if(uHasScan>.5){ vec3 a=dFdx(vW),b=dFdy(vW); vec2 u=dFdx(vT),v=dFdy(vT); vec3 bp=cross(b,G),ap=cross(G,a),T=bp*u.x+ap*v.x,B=bp*u.y+ap*v.y; float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
    vec3 m=texture(tScanN,vT).xyz*2.-1.; N=normalize(T*iv*m.x-B*iv*m.y+G*m.z); scan=texture(tScan,vT).rgb/uScanAvg; }
  // Grana fine dallo scan della parete dell'era: un masso da vicino non può essere liscio.
  vec3 bw=pow(abs(G),vec3(4.)); bw/=bw.x+bw.y+bw.z; float ds=.9; vec4 dA=vec4(0),dB=vec4(0); vec3 dn=vec3(0);
  { vec4 A,B; vec2 u;
    u=vW.zy/ds; A=texture(tLayA,vec3(u,2.)); B=texture(tLayB,vec3(u,2.)); dA+=A*bw.x; dB+=B*bw.x; dn+=bw.x*vec3(0,B.y*2.-1.,B.x*2.-1.);
    u=vW.xz/ds; A=texture(tLayA,vec3(u,2.)); B=texture(tLayB,vec3(u,2.)); dA+=A*bw.y; dB+=B*bw.y; dn+=bw.y*vec3(B.x*2.-1.,0,B.y*2.-1.);
    u=vW.xy/ds; A=texture(tLayA,vec3(u,2.)); B=texture(tLayB,vec3(u,2.)); dA+=A*bw.z; dB+=B*bw.z; dn+=bw.z*vec3(B.xy*2.-1.,0); }
  float df=smoothstep(45.,8.,dist); N=normalize(N+dn*.75*df);
  vec4 nt=terrainN(vW.xz); float gh=terrainH(vW.xz), above=vW.y-gh; vec4 mk=nearK(vW.xz)>0.?texture(tMask,vW.xz/NS+.5):vec4(0);
  Surf s; s.gn=G; s.n=N; s.alb=scan; s.rough=.85; s.ao=mix(1.,dB.w,df)*smoothstep(-.25,.5,above/max(.35,vVar.z*.4)+.35); s.f0=.04; s.emis=vec3(0); s.sss=vec3(0);
  float sunV=mix(nt.z,1.,smoothstep(1.,14.,above)), skyV=nt.w*mix(.62,1.,sat(.5+.5*N.y));
  propSurface(s,scan,dA,above,dist,mk,nt);
  if(sunV>.002) sunV*=objShadow(vW,G,gl_FragCoord.xy);
  outColor=shade(s,vW,sunV,skyV); }`;

class Bucket {
  readonly geo = new THREE.InstancedBufferGeometry();
  private readonly attrs: THREE.InstancedInterleavedBuffer;
  readonly mesh: THREE.Mesh;
  constructor(src: THREE.BufferGeometry, mat: THREE.Material, readonly cap: number, private readonly stride = STRIDE) {
    this.geo.index = src.index;
    for (const [k, a] of Object.entries(src.attributes)) this.geo.setAttribute(k, a);
    this.attrs = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * stride), stride);
    this.attrs.setUsage(THREE.DynamicDrawUsage);
    ['iPos', 'iQuat', 'iVar', 'pPos', 'pQuat', 'pVar'].slice(0, stride / 4).forEach((n, i) => this.geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.attrs, 4, i * 4)));
    this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
  }
  n = 0;
  push(src: ArrayLike<number>, o: number) { if (this.n >= this.cap) return; const { stride } = this, a = this.attrs.array, k = this.n++ * stride; for (let i = 0; i < stride; i++) a[k + i] = src[o + i]!; }
  flush() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; this.attrs.clearUpdateRanges(); this.attrs.addUpdateRange(0, this.n * this.stride); this.attrs.needsUpdate = true; this.n = 0; }
}

/** Un modello con le sue istanze: sceglie il dettaglio per distanza e proietta ombre. */
export class PropSet {
  private readonly view: Bucket[];
  private readonly cast: Bucket[];
  private data = new Float32Array(0);
  private readonly sphere = new THREE.Sphere();
  private readonly mat: THREE.RawShaderMaterial;

  private readonly depth: THREE.RawShaderMaterial | null;
  private readonly speed: THREE.RawShaderMaterial | null = null;
  /** I vivi portano con sé anche la posa del fotogramma precedente. */
  private readonly stride: number;

  constructor(private readonly model: PropModel, uniforms: Uniforms, glsl: { weights: string; prop: string }, depth: THREE.RawShaderMaterial, scene: THREE.Scene, casters: readonly THREE.Scene[], cap: number, private readonly bias = 1, velocity: THREE.Scene | null = null) {
    const live = model.live;
    this.stride = live ? 2 * STRIDE : STRIDE;
    this.depth = live ? rawMaterial({ vert: LIVE_DEPTH(live, glsl.weights), frag: live.hollow ? HOLLOW_FRAG(live.hollow) : DEPTH_FRAG, uniforms: { ...uniforms, uLightVP: depth.uniforms.uLightVP! }, side: THREE.DoubleSide }) : null;
    this.mat = live ? rawMaterial({ vert: LIVE_VERT(live, glsl.weights), frag: LIVE_FRAG(live), uniforms, side: THREE.DoubleSide }) : rawMaterial({ vert: VERT, frag: FRAG(glsl.prop), uniforms: { ...uniforms, tScan: { value: model.color }, tScanN: { value: model.normal }, uHasScan: { value: model.color ? 1 : 0 }, uScanAvg: { value: 0.18 } } });
    this.view = model.lods.map((g) => new Bucket(g, this.mat, cap, this.stride));
    this.cast = casters.map((s, i) => { const b = new Bucket(model.lods[live && !velocity ? model.lods.length - 1 : Math.min(i + 1, model.lods.length - 1)]!, this.depth ?? depth, cap, this.stride); s.add(b.mesh); return b; });
    this.view.forEach((b) => scene.add(b.mesh));
    if (live && velocity) {
      this.speed = rawMaterial({ vert: LIVE_VELOCITY(live, glsl.weights), frag: VELOCITY_FRAG, uniforms, side: THREE.DoubleSide });
      for (const b of this.view) { const m = new THREE.Mesh(b.geo, this.speed); m.frustumCulled = false; velocity.add(m); this.twins.push(m); }
    }
  }
  private readonly twins: THREE.Mesh[] = [];

  set(list: Instances) {
    if (this.stride === STRIDE) { this.data = Float32Array.from(list); return; }
    // Se il gruppo è cambiato le vecchie pose non corrispondono più: si riparte da fermi.
    const old = this.data, same = old.length === list.length * 2, d = new Float32Array(list.length * 2);
    for (let i = 0, o = 0; i < list.length; i += STRIDE, o += 2 * STRIDE) for (let k = 0; k < STRIDE; k++) { d[o + k] = list[i + k]!; d[o + STRIDE + k] = same ? old[o + k]! : list[i + k]!; }
    this.data = d;
  }

  update(cam: THREE.Vector3, frustum: THREE.Frustum) {
    const d = this.data;
    for (let o = 0; o < d.length; o += this.stride) {
      const s = d[o + 3]!, dist = Math.hypot(d[o]! - cam.x, d[o + 1]! - cam.y, d[o + 2]! - cam.z), k = (s / Math.max(dist - s, 0.3)) * this.bias;
      if (k < 0.0016) continue;
      this.sphere.center.set(d[o]!, d[o + 1]! + s * 0.6, d[o + 2]!); this.sphere.radius = s * 1.8;
      if (!frustum.intersectsSphere(this.sphere)) continue;
      this.view[k > 0.13 ? 0 : k > 0.03 ? Math.min(1, this.view.length - 1) : this.view.length - 1]!.push(d, o);
    }
    this.view.forEach((b, i) => { b.flush(); if (this.twins[i]) this.twins[i]!.visible = b.mesh.visible; });
  }

  updateCasters(level: number, c: THREE.Vector3, radius: number) {
    const b = this.cast[level]!, d = this.data;
    for (let o = 0; o < d.length; o += this.stride) if (Math.hypot(d[o]! - c.x, d[o + 2]! - c.z) < radius + d[o + 3]! * 6 && d[o + 3]! > radius * 0.0016) b.push(d, o);
    b.flush();
  }

  get count() { return this.data.length / this.stride; }
  each(visit: (x: number, y: number, z: number, size: number) => void) { const d = this.data; for (let o = 0; o < d.length; o += this.stride) visit(d[o]!, d[o + 1]!, d[o + 2]!, d[o + 3]!); }
  /** Posizione, scala e quaternione di un'istanza. */
  at(i: number) { return this.data.subarray(i * this.stride, i * this.stride + 12); }
  dispose() { [...this.view, ...this.cast].forEach((b) => { b.geo.dispose(); b.mesh.removeFromParent(); }); this.model.lods.forEach((g) => g.dispose()); this.model.color?.dispose(); this.model.normal?.dispose(); this.mat.dispose(); this.depth?.dispose(); this.speed?.dispose(); }
}

/** Due cascate ortografiche. Rocce e suolo sono immobili: si ridisegnano solo quando ci si sposta. */
export class Shadows {
  readonly scenes = [new THREE.Scene(), new THREE.Scene()] as const;
  readonly depthMat: THREE.RawShaderMaterial;
  readonly uniforms: Uniforms;
  private readonly targets: THREE.WebGLRenderTarget[];
  private readonly last = [new THREE.Vector3(1e9), new THREE.Vector3(1e9)];
  private static readonly RADII = [34, 230] as const;
  private static readonly DEPTH = 900;

  constructor(private readonly r: THREE.WebGLRenderer, private readonly sunDir: THREE.Vector3, size: number) {
    this.targets = [size, size].map((s) => {
      const t = new THREE.WebGLRenderTarget(s, s, { depthBuffer: true, format: THREE.RedFormat });
      t.depthTexture = new THREE.DepthTexture(s, s, THREE.UnsignedIntType);
      return t;
    });
    this.depthMat = rawMaterial({ vert: DEPTH_VERT, frag: DEPTH_FRAG, uniforms: { uLightVP: { value: new THREE.Matrix4() } }, side: THREE.DoubleSide });
    this.uniforms = {
      tShadow0: { value: this.targets[0]!.depthTexture }, tShadow1: { value: this.targets[1]!.depthTexture },
      uShadowM: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uShadowP: { value: new THREE.Vector4(...Shadows.RADII, Shadows.DEPTH, 1) },
    };
  }

  /** `moving`: qualcosa di vicino si muove da sé, e la cascata stretta va rifatta a ogni fotogramma. */
  update(cam: THREE.Vector3, sets: readonly PropSet[], force = false, moving = false) {
    for (const l of [0, 1] as const) {
      const R = Shadows.RADII[l];
      if (!force && !(moving && l === 0) && this.last[l]!.distanceTo(cam) < R * 0.09) continue;
      this.last[l]!.copy(cam);
      const t = this.targets[l]!, z = this.sunDir, x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
      // Aggancio al texel: spostandosi le ombre non sfarfallano.
      const tx = (2 * R) / t.width, c = new THREE.Vector3().addScaledVector(x, Math.round(cam.dot(x) / tx) * tx).addScaledVector(y, Math.round(cam.dot(y) / tx) * tx).addScaledVector(z, cam.dot(z));
      const eye = c.clone().addScaledVector(z, Shadows.DEPTH / 2), view = new THREE.Matrix4().makeBasis(x, y, z).setPosition(eye).invert();
      const m = (this.uniforms.uShadowM!.value as THREE.Matrix4[])[l]!.makeOrthographic(-R, R, R, -R, 0, Shadows.DEPTH).multiply(view);
      this.depthMat.uniforms.uLightVP!.value = m;
      sets.forEach((s) => s.updateCasters(l, cam, R));
      this.r.setRenderTarget(t);
      this.r.clear();
      this.r.render(this.scenes[l], dummyCam);
    }
    this.r.setRenderTarget(null);
  }

  dispose() { this.targets.forEach((t) => { t.depthTexture?.dispose(); t.dispose(); }); this.depthMat.dispose(); }
}
const dummyCam = new THREE.Camera();

/** Gli attributi quantizzati di glTF tornano float in spazio modello. */
function bake(mesh: THREE.Mesh) {
  const src = mesh.geometry, m = mesh.matrixWorld, nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), g = new THREE.BufferGeometry();
  const P = src.getAttribute('position'), Nn = src.getAttribute('normal'), T = src.getAttribute('uv'), n = P.count;
  const p = new Float32Array(n * 3), no = new Float32Array(n * 3), t = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(p, i * 3); v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize().toArray(no, i * 3); t[i * 2] = T.getX(i); t[i * 2 + 1] = T.getY(i); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2));
  g.setIndex(src.index);
  return g;
}

export async function loadRock(id: string, aniso: number): Promise<PropModel> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/rocks/${id}.glb`);
  gltf.scene.updateMatrixWorld(true);
  const lods: THREE.BufferGeometry[] = [];
  let mat: THREE.MeshStandardMaterial | null = null;
  for (let i = 0; i < 3; i++) gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh && (o.name === `lod${i}` || o.parent?.name === `lod${i}`)) { lods[i] = bake(o); mat = o.material as THREE.MeshStandardMaterial; } });
  const m = mat as THREE.MeshStandardMaterial | null;
  if (!m || lods.length < 3) throw new Error(`Masso non valido: ${id}`);
  for (const t of [m.map!, m.normalMap!]) t.anisotropy = aniso;
  return { lods, color: m.map, normal: m.normalMap };
}

/** Stromatolite: colonna bulbosa o cono, rugosa e cava alla base come quelle vere. */
export function stromatolite(seed: number, conical: boolean): PropModel {
  const rnd = mulberry(seed), ph = Array.from({ length: 24 }, () => rnd() * 6.283), neck = 0.62 + rnd() * 0.2, tall = conical ? 1.25 : 0.62 + rnd() * 0.55, lobes = 2 + Math.floor(rnd() * 3);
  const make = (seg: number, rings: number) => {
    const p: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
      const t = j / rings, a = (i / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      let r: number, y: number;
      if (conical) { r = Math.pow(1 - t ** 1.7, 0.85) * (0.97 + 0.03 * Math.sin(t * 44 + ph[0]!)); y = t * tall * 0.8; }
      else { const b = t * Math.PI * 0.5 * 1.36 - 0.565; r = Math.max(0, Math.cos(Math.max(b, 0))) ** 0.62 * (b < 0 ? 1 - (1 - neck) * (b / -0.565) ** 0.8 : 1); y = (b < 0 ? 0.42 * (1 + b / 0.565) : 0.42 + 0.58 * Math.sin(b)) * tall; if (j === rings) r = 0; }
      // Bozze a più scale: lobi larghi, poi la grana a cavolfiore delle colonie.
      const n = 0.12 * Math.sin(lobes * a + ph[1]!) + 0.07 * Math.sin((lobes + 3) * a + 3 * y + ph[2]!) + 0.045 * Math.sin(9 * a + ph[3]!) * Math.sin(11 * y + ph[4]!) + 0.018 * Math.sin(21 * a + ph[5]! + 5 * y) * Math.sin(23 * y + ph[6]!) + 0.02 * Math.sin(y * 34 + 2 * Math.sin(a * 2 + ph[7]!));
      const k = 1 + n * (conical ? 0.7 : 1);
      p.push(ca * r * k, y * (1 + n * 0.5) - 0.06, sa * r * k * (0.86 + 0.14 * Math.cos(ph[8]!)));
      uv.push(i / seg, t);
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // Cucitura: stessa normale sui due bordi della falda.
    const N = g.getAttribute('normal') as THREE.BufferAttribute;
    for (let j = 0; j <= rings; j++) { const a = j * (seg + 1), b = a + seg; const v = new THREE.Vector3().fromBufferAttribute(N, a).add(new THREE.Vector3().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    return g;
  };
  return { lods: [make(72, 44), make(28, 18), make(12, 8)], color: null, normal: null };
}
