import * as THREE from 'three';
import type { Live } from './props';

/**
 * Gli attrezzi con cui si costruisce un essere vivente. Unità: la lunghezza del corpo vale 1, il muso guarda verso -z, il dorso verso +y.
 * `rig` accompagna ogni vertice: parte del corpo, posizione lungo la parte 0–1, lato ±1, numero d'ordine.
 */
export type V3 = [number, number, number];
export type V4 = [number, number, number, number];
/** Forma, movimento e pelle di una specie; `lods` è il dettaglio dei tre livelli, dal più vicino. */
export type Anatomy = Live & { build(b: Build, rnd: () => number): void; lods: readonly number[] };

export const { sin, cos, abs, sqrt, PI, min, max, exp } = Math;
export const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Valori letti a passo costante fra 0 e 1. */
export const curve = (v: readonly number[], t: number) => { const x = clamp(t) * (v.length - 1), i = min(v.length - 2, Math.floor(x)); return mix(v[i]!, v[i + 1]!, smooth(0, 1, x - i)); };

/** Accumula le superfici di un corpo; `q` è il livello di dettaglio, 1 = da vicino. */
export class Build {
  private readonly p: number[] = []; private readonly n: number[] = []; private readonly t: number[] = []; private readonly r: number[] = []; private readonly i: number[] = [];
  constructor(readonly q: number) {}
  /** Superficie parametrica; le normali vengono dalle differenze finite, lisce anche sulle cuciture. */
  sheet(nu: number, nv: number, f: (u: number, v: number) => V3, rig: V4 | ((u: number, v: number) => V4)) {
    const a = max(2, Math.round(nu * this.q)), b = max(2, Math.round(nv * this.q)), base = this.p.length / 3, e = 1e-3;
    for (let j = 0; j <= a; j++) for (let k = 0; k <= b; k++) {
      const u = j / a, v = k / b, uc = clamp(u, 2 * e, 1 - 2 * e), vc = clamp(v, 2 * e, 1 - 2 * e);
      this.p.push(...f(u, v)); this.t.push(u, v); this.r.push(...(typeof rig === 'function' ? rig(u, v) : rig));
      this.n.push(...unit(cross(sub(f(uc + e, vc), f(uc - e, vc)), sub(f(uc, vc + e), f(uc, vc - e)))));
    }
    for (let j = 0; j < a; j++) for (let k = 0; k < b; k++) { const o = base + j * (b + 1) + k, d = o + b + 1; this.i.push(o, d, o + 1, o + 1, d, d + 1); }
  }
  /** Tubo lungo una linea: `rad` dà semilarghezza e semialtezza, `up` orienta la seconda. */
  tube(rings: number, seg: number, path: (t: number) => V3, rad: (t: number, a: number) => number | [number, number], rig: V4 | ((t: number) => V4), up: V3 = [0, 1, 0]) {
    this.sheet(rings, max(3 / this.q, seg), (t, v) => {
      const e = 1e-3, d = unit(sub(path(min(1, t + e)), path(max(0, t - e)))), s = unit(cross(d, up)), w = cross(s, d), c = path(t), a = v * 2 * PI, r = rad(t, a), [rx, ry] = typeof r === 'number' ? [r, r] : r, x = cos(a) * rx, y = sin(a) * ry;
      return [c[0] + s[0] * x + w[0] * y, c[1] + s[1] * x + w[1] * y, c[2] + s[2] * x + w[2] * y];
    }, typeof rig === 'function' ? (t) => rig(t) : rig);
  }
  spine(a: V3, b: V3, r: number, rig: V4 | ((t: number) => V4), bow: V3 = [0, 0, 0], rings = 6, seg = 6) {
    this.tube(rings, seg, (t) => { const k = 4 * t * (1 - t); return [mix(a[0], b[0], t) + bow[0] * k, mix(a[1], b[1], t) + bow[1] * k, mix(a[2], b[2], t) + bow[2] * k]; }, (t) => r * (1 - 0.92 * t), rig, abs(b[1] - a[1]) > 0.8 * Math.hypot(b[0] - a[0], b[2] - a[2]) ? [1, 0, 0.01] : [0, 1, 0.01]);
  }
  ball(c: V3, r: number | V3, rig: V4, n = 14) {
    const [x, y, z] = typeof r === 'number' ? [r, r, r] : r;
    this.sheet(n, n * 1.4, (u, v) => { const th = u * PI, ph = v * 2 * PI; return [c[0] + x * sin(th) * cos(ph), c[1] + y * cos(th), c[2] + z * sin(th) * sin(ph)]; }, rig);
  }
  /** Una maglia già pronta. */
  add(points: readonly V3[], normals: readonly V3[], uv: readonly (readonly [number, number])[], rig: readonly V4[], index: readonly number[]) {
    const base = this.p.length / 3;
    points.forEach((p, i) => { this.p.push(...p); this.n.push(...normals[i]!); this.t.push(...uv[i]!); this.r.push(...rig[i]!); });
    for (const i of index) this.i.push(base + i);
  }
  done() {
    const g = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.t, 2)); g.setAttribute('rig', f(this.r, 4)); g.setIndex(this.i);
    return g;
  }
}

/** Flessione laterale del corpo in curva: testa e coda verso l'interno. iVar.x = curvatura. */
export const BEND = `p.x+=.5*iVar.x*p.z*p.z;`;
/** Risacca: sul fondo basso le onde muovono tutto avanti e indietro, con la stessa fase per vicini. */
export const SWAY = `vec2 surge(float k){ float a=uTime*.95+dot(iPos.xz,vec2(.21,.5)); return k*vec2(.25*sin(a*.7+iVar.y*3.),sin(a)+.3*sin(a*2.3+iVar.y*6.)); }`;
/** Come `surge`, ma nella stessa direzione per tutto il prato, e chi passa in mezzo scosta gli steli. Solo per chi sta fisso. */
export const SWELL = `vec3 toBody(vec3 w){ return rot(vec4(-iQuat.xyz,iQuat.w),w); }
vec3 swell(float k){ float a=uTime*.95+dot(iPos.xz,vec2(.21,.5)); return toBody(k*vec3(.3*sin(a*.7+iVar.y*2.),0.,sin(a)+.3*sin(a*2.3+iVar.y*6.))); }
vec3 parted(float y){ vec2 d=iPos.xz-uCam.xz; float l=max(length(d),.02), k=smoothstep(.95,.1,l)*smoothstep(-2.4,-1.,iPos.y-uCam.y); return toBody(vec3(d.x/l,0.,d.y/l)*k*.55*y); }`;
