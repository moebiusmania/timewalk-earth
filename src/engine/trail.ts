import * as THREE from 'three';
import { OVER, rawMaterial, type Uniforms } from './gpu';

/** Una linea da disegnare a terra: quanto è lunga e dove passa, metro per metro. */
type Line = { readonly length: number; at(s: number): { x: number; z: number } };

/** Tratti e vuoti, in metri, e quanti al massimo: bastano per attraversare tutta l'area esplorabile. */
const DASH = 0.95, EMPTY = 0.75, MAX = 1400;
/** Mezza larghezza del tratto; quanto il suolo vero può scostarsi dal rilievo, per via degli scan che lo sollevano: di più sarebbero fiori e animali. */
const HALF = 0.075, LIFT = 0.4;

const VERT = /* glsl */ `in vec3 position, iA, iB; in float iS; uniform mat4 viewProj; uniform vec3 uCam; uniform vec2 uWalk; flat out vec3 vA, vB; flat out float vK;
void main(){ vA=iA; vB=iB; vec3 m=(iA+iB)*.5; vec2 d=iB.xz-iA.xz; float l=max(length(d),1e-3); d/=l;
  vK=uWalk.y*smoothstep(uWalk.x+.6,uWalk.x+2.,iS)*smoothstep(75.,40.,distance(m,uCam));
  vec2 q=m.xz+d*position.x*(l*.5+${(HALF * 3).toFixed(3)})+vec2(-d.y,d.x)*position.z*${(HALF * 3).toFixed(3)};
  gl_Position=vK<=.004?vec4(2,2,2,1):viewProj*vec4(q.x,m.y+position.y*(${LIFT.toFixed(2)}+abs(iB.y-iA.y)*.5),q.y,1.); }`;

/** Ogni tratto è una scatola che cerca nella profondità il suolo che contiene, e lo dipinge: così segue sassi e crepe.
 * Il tratto schiarisce ciò che c'è sotto e vi aggiunge un velo di bianco: la grana del suolo resta visibile. Un alone scuro lo stacca anche dalla neve. */
const FRAG = /* glsl */ `uniform sampler2D tSceneDepth, tExposure; uniform mat4 uInvVP; uniform vec2 uRes; uniform vec3 uCam, uSeaExt; uniform vec4 uSea; flat in vec3 vA, vB; flat in float vK; out vec4 o;
void main(){ float z=texelFetch(tSceneDepth,ivec2(gl_FragCoord.xy),0).r; if(z>=1.) discard; vec4 q=uInvVP*vec4(vec3(gl_FragCoord.xy/uRes,z)*2.-1.,1.); vec3 p=q.xyz/q.w;
  vec2 ab=vB.xz-vA.xz, ap=p.xz-vA.xz; float t=sat(dot(ap,ab)/dot(ab,ab)), d=length(ap-ab*t), far=distance(p,uCam), e=.006+far*.0011;
  float k=vK*smoothstep(${LIFT.toFixed(2)},${(LIFT * 0.7).toFixed(2)},abs(p.y-mix(vA.y,vB.y,t))), core=smoothstep(${HALF}+e,${HALF}-e,d), halo=smoothstep(${(HALF * 2.6).toFixed(3)},${HALF},d); if(k*halo<.004) discard;
  float ex=texelFetch(tExposure,ivec2(0),0).r; vec3 c=vec3(ex>0.?.34/ex:0.);
  // Dall'aria il fondale si vede attraverso l'acqua; da sott'acqua ci pensa già l'assorbimento della scena.
  if(uCam.y>uSea.x&&p.y<uSea.x){ vec3 T=exp(-uSeaExt*far*(uSea.x-p.y)/(uCam.y-p.y)); c*=T; k*=T.g; }
  // Alfa negativo: la miscela moltiplica lo sfondo per 1-alfa, quindi lo schiarisce.
  o=vec4(c*core,mix(halo*.32,-1.1,core))*k; }`;

/** La traccia della guida: tratti bianchi trasparenti posati sul suolo, davanti a chi cammina. */
export class Trail {
  readonly mesh: THREE.Mesh;
  private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly s = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
  /** Metri già percorsi, visibilità 0–1. */
  private readonly walk = new THREE.Vector2(0, 0);
  private line: Line | null = null;

  constructor(sceneU: Uniforms, private readonly height: (x: number, z: number) => number) {
    const box = new THREE.BoxGeometry(2, 2, 2);
    this.geo.setAttribute('position', box.getAttribute('position')); this.geo.setIndex(box.getIndex());
    this.geo.setAttribute('iA', this.a); this.geo.setAttribute('iB', this.b); this.geo.setAttribute('iS', this.s); this.geo.instanceCount = 0;
    // Solo le facce interne: la scatola funziona anche standoci dentro.
    this.mesh = new THREE.Mesh(this.geo, rawMaterial({ vert: VERT, frag: FRAG, uniforms: { ...sceneU, uWalk: { value: this.walk } }, ...OVER, side: THREE.BackSide }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    // Dopo l'acqua, prima di fumo e polvere.
    this.mesh.renderOrder = 2;
  }

  /** La linea da mostrare, o nessuna, e a che punto si è arrivati. */
  follow(line: Line | null, along: number) {
    if (line !== this.line) { this.line = line; if (line) { this.lay(line); this.walk.y = 0; } }
    if (line) this.walk.x = along;
  }

  private lay(line: Line) {
    const put = (to: THREE.InstancedBufferAttribute, i: number, s: number) => { const { x, z } = line.at(s); to.setXYZ(i, x, this.height(x, z), z); };
    let n = 0;
    for (let s = EMPTY; s + DASH <= line.length && n < MAX; s += DASH + EMPTY, n++) { put(this.a, n, s); put(this.b, n, s + DASH); this.s.setX(n, s + DASH / 2); }
    for (const x of [this.a, this.b, this.s]) { x.clearUpdateRanges(); x.addUpdateRange(0, n * x.itemSize); x.needsUpdate = true; }
    this.geo.instanceCount = n;
  }

  /** Compare e svanisce con dolcezza. */
  update(dt: number) {
    const w = this.walk, to = this.line ? 1 : 0;
    w.y += (to - w.y) * (1 - Math.exp(-dt * 5));
    this.mesh.visible = w.y > 0.01;
  }
  dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
