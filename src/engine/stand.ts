import type { SPAWN } from '../eras/layout';
import type { Site, StandParams } from '../eras/types';
import type { HeightField } from './heightfield';
import { place, type Instances } from './props';
import type { Collider } from './world';

/** Attorno a chi arriva, libero da tutto. */
const CLEARING = 3.5;
const WIDE = { x: 0, z: 0, r: 1000 };

/** Dove cresce ogni pianta di un popolamento, forma per forma, e che cosa ferma chi cammina. Uguale a ogni ingresso. */
export function sow(p: StandParams, home: (typeof SPAWN)[keyof typeof SPAWN], f: HeightField, site: (x: number, z: number) => Site, rnd: () => number): { lists: Instances[]; solid: Collider[] } {
  const lists: Instances[] = Array.from({ length: p.shapes }, () => []), solid: Collider[] = [], taken = new Map<string, [number, number][]>();
  for (let i = 0, n = p.at?.length ?? p.count; i < n; i++) {
    const c = p.within ?? (i % 2 ? WIDE : { x: home.x, z: home.z * 0.6, r: 175 }), d = c.r * Math.sqrt(rnd()), a = rnd() * 6.2832, x = p.at?.[i]!.x ?? Math.cos(a) * d + c.x, z = p.at?.[i]!.z ?? Math.sin(a) * d + c.z, size = p.size[0] + (p.size[1] - p.size[0]) * rnd(), pick = rnd(), s = site(x, z);
    if (rnd() > p.chance(s) || Math.hypot(x - home.x, z - home.z) < CLEARING) continue;
    const ci = Math.floor(x / p.gap), cj = Math.floor(z / p.gap);
    let free = true;
    for (let j = -1; j <= 1 && free; j++) for (let k = -1; k <= 1; k++) if (taken.get(`${ci + k},${cj + j}`)?.some(([u, v]) => Math.hypot(u - x, v - z) < p.gap)) { free = false; break; }
    if (!free) continue;
    const cell = `${ci},${cj}`, l = lists[Math.floor(pick * p.shapes)]!;
    taken.set(cell, [...(taken.get(cell) ?? []), [x, z]]);
    place(l, f, x, z, size, { rnd, sink: 0.008, tilt: 0.05, align: p.align ?? 0 });
    l.splice(-4, 4, 0, rnd(), 0, 1);
    if (p.solid) solid.push({ x, z, r: size * p.solid.r, top: s.h + size * p.solid.top });
  }
  return { lists, solid };
}
