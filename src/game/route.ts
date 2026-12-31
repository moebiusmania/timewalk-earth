import { WALK_RADIUS } from '../eras/layout';
import type { Site } from '../eras/types';
import type { Collider } from '../engine/world';

type Spot = { x: number; z: number };
/** Ciò che serve per trovare una strada: separato dal mondo grafico per poterlo provare da solo. */
export type Ground = { era: { blocked(s: Site): boolean }; site(x: number, z: number): Site; collidersAt(x: number, z: number): readonly Collider[] };

/** Lato di una cella in metri, e quante per lato coprono l'area esplorabile. */
const CELL = 2.5, SIDE = Math.ceil((2 * WALK_RADIUS) / CELL), RIM = WALK_RADIUS - 8;
/** Pendenza oltre la quale non si sale, quanto costa salire, quanto costa scavalcare un masso, e quanto se ne sta alla larga. */
const STEEP = 1.05, CLIMB = 1.25, ROCK = 8, BERTH = 0.9;
/** Una stima appena ottimista del resto: la ricerca va verso la meta invece di allargarsi. */
const EAGER = 1.15, PATIENCE = 60_000;
/** Quante celle avanti si guarda per tagliare dritto, quante ad anello attorno a una meta in cui non si entra. */
const AHEAD = 40, AROUND = 24;

const cell = (v: number) => Math.max(0, Math.min(SIDE - 1, Math.floor((v + WALK_RADIUS) / CELL)));
const index = (p: Spot) => cell(p.z) * SIDE + cell(p.x);
const centre = (i: number): Spot => ({ x: ((i % SIDE) + 0.5) * CELL - WALK_RADIUS, z: (Math.floor(i / SIDE) + 0.5) * CELL - WALK_RADIUS });
const apart = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.z - a.z);

/** Una linea da percorrere: i punti sono a passi uguali. */
export class Route {
  readonly length: number;
  private readonly step: number;
  constructor(private readonly points: readonly Spot[]) { this.length = points.reduce((s, p, i) => s + (i ? apart(points[i - 1]!, p) : 0), 0); this.step = this.length / Math.max(1, points.length - 1) || 1; }
  /** Il punto a `s` metri dalla partenza. */
  at(s: number): Spot {
    const last = this.points.length - 1, t = Math.max(0, Math.min(last, s / this.step)), i = Math.min(Math.floor(t), Math.max(0, last - 1)), a = this.points[i]!, b = this.points[Math.min(last, i + 1)]!;
    return { x: a.x + (b.x - a.x) * (t - i), z: a.z + (b.z - a.z) * (t - i) };
  }
  /** A quanti metri dalla partenza si è, e di quanti ci si è scostati. */
  near(x: number, z: number): [along: number, off: number] {
    let best = Infinity, along = 0;
    this.points.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; along = i * this.step; } });
    return [along, best];
  }
}

/** Trova la strada a piedi in un'epoca. Il costo di ogni cella si calcola la prima volta che serve. */
export class Paths {
  private readonly cost = new Float32Array(SIDE * SIDE).fill(NaN);
  /** Gli spigoli, in comune fra le celle: 0 da guardare, 1 libero, 2 chiuso. */
  private readonly corners = new Uint8Array((SIDE + 1) ** 2);
  constructor(private readonly w: Ground) {}

  /** Quanto costa un metro qui: 1 in piano, infinito dove non si passa. */
  private toll(i: number): number {
    const known = this.cost[i]!;
    if (!Number.isNaN(known)) return known;
    const { x, z } = centre(i), s = this.w.site(x, z);
    const shut = Math.hypot(x, z) > RIM || s.slope > STEEP || this.w.era.blocked(s) || [0, 1].some((j) => [0, 1].some((k) => this.shut((i % SIDE) + k, Math.floor(i / SIDE) + j)));
    return (this.cost[i] = shut ? Infinity : 1 + CLIMB * s.slope + (this.w.collidersAt(x, z).some((c) => Math.hypot(c.x - x, c.z - z) < c.r + BERTH) ? ROCK : 0));
  }

  private shut(i: number, j: number) { const k = j * (SIDE + 1) + i; return (this.corners[k] ||= this.w.era.blocked(this.w.site(i * CELL - WALK_RADIUS, j * CELL - WALK_RADIUS)) ? 2 : 1) === 2; }

  /** Se nella meta non si entra ci si ferma nel posto più vicino in cui si può stare. */
  private open(goal: Spot): Spot {
    if (Number.isFinite(this.toll(index(goal)))) return goal;
    const cx = cell(goal.x), cz = cell(goal.z);
    for (let r = 1; r <= AROUND; r++) {
      let best = Infinity, spot: Spot | null = null;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : 2 * r) {
        const x = cx + i, z = cz + j;
        if (x < 0 || z < 0 || x >= SIDE || z >= SIDE || !Number.isFinite(this.toll(z * SIDE + x))) continue;
        const c = centre(z * SIDE + x), d = apart(c, goal);
        if (d < best) { best = d; spot = c; }
      }
      if (spot) return spot;
    }
    return goal;
  }

  find(from: Spot, to: Spot): Route {
    const goal = this.open(to), start = index(from), end = index(goal);
    const spent = new Float32Array(SIDE * SIDE).fill(Infinity), back = new Int32Array(SIDE * SIDE).fill(-1), queue = new Heap(), left = (i: number) => apart(centre(i), goal);
    let near = start, least = left(start);
    spent[start] = 0; queue.push(start, least);
    for (let n = 0; n < PATIENCE; n++) {
      const i = queue.pop();
      if (i < 0) break;
      const rest = left(i);
      if (rest < least) { least = rest; near = i; }
      if (i === end) { near = end; break; }
      const cx = i % SIDE, cz = Math.floor(i / SIDE), here = this.toll(i);
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const x = cx + k, z = cz + j, o = z * SIDE + x;
        if ((!j && !k) || x < 0 || z < 0 || x >= SIDE || z >= SIDE) continue;
        const there = this.toll(o);
        // Di sbieco fra due celle chiuse non si passa.
        if (there === Infinity || (j && k && (this.toll(cz * SIDE + x) === Infinity || this.toll(z * SIDE + cx) === Infinity))) continue;
        const s = spent[i]! + (j && k ? Math.SQRT2 : 1) * CELL * 0.5 * (there + (here === Infinity ? there : here));
        if (s >= spent[o]!) continue;
        spent[o] = s; back[o] = i; queue.push(o, s + left(o) * EAGER);
      }
    }
    const cells: number[] = [];
    for (let i = near; i >= 0; i = back[i]!) cells.push(i);
    cells.reverse();
    const line = cells.map(centre);
    line[0] = { x: from.x, z: from.z };
    if (near === end) { if (line.length > 1) line[line.length - 1] = goal; else line.push(goal); }
    return new Route(this.soften(this.straighten(line, cells.map((i) => spent[i]!))));
  }

  /** Taglia dritto dove costa quanto seguire le celle. */
  private straighten(line: readonly Spot[], spent: readonly number[]): Spot[] {
    const out = [line[0]!];
    for (let i = 0; i < line.length - 1; ) {
      let j = Math.min(line.length - 1, i + AHEAD);
      while (j > i + 1 && this.price(line[i]!, line[j]!) > (spent[j]! - spent[i]!) * 1.01 + CELL * 0.5) j--;
      out.push(line[j]!); i = j;
    }
    return out;
  }
  private price(a: Spot, b: Spot) {
    const d = apart(a, b), n = Math.max(1, Math.ceil(d / (CELL * 0.4)));
    let s = 0;
    for (let i = 1; i <= n && s < Infinity; i++) s += (this.toll(index({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) * d) / n;
    return s;
  }

  /** Punti a un metro l'uno dall'altro, con gli angoli smussati: gli estremi non si muovono, e in ciò che è chiuso non si entra. */
  private soften(line: readonly Spot[]): Spot[] {
    const even = (l: readonly Spot[]) => {
      const total = l.reduce((s, p, i) => s + (i ? apart(l[i - 1]!, p) : 0), 0), n = Math.max(1, Math.round(total)), out: Spot[] = [];
      for (let k = 0, i = 1, before = 0; k <= n; k++) {
        const s = (total * k) / n;
        while (i < l.length - 1 && before + apart(l[i - 1]!, l[i]!) < s) { before += apart(l[i - 1]!, l[i]!); i++; }
        const a = l[i - 1]!, b = l[Math.min(i, l.length - 1)]!, t = Math.min(1, (s - before) / (apart(a, b) || 1));
        out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      }
      return out;
    };
    let p = even(line);
    for (let k = 0; k < 24; k++) p = p.map((c, i) => {
      const a = p[i - 1], b = p[i + 1];
      if (!a || !b) return c;
      const q = { x: (a.x + b.x + 2 * c.x) / 4, z: (a.z + b.z + 2 * c.z) / 4 };
      return this.toll(index(q)) > this.toll(index(c)) + ROCK / 2 ? c : q;
    });
    return even(p);
  }
}

/** Coda con priorità: esce prima chi costa meno. */
class Heap {
  private readonly ids: number[] = [];
  private readonly keys: number[] = [];
  push(id: number, key: number) {
    let i = this.ids.length;
    for (; i > 0; ) { const up = (i - 1) >> 1; if (this.keys[up]! <= key) break; this.ids[i] = this.ids[up]!; this.keys[i] = this.keys[up]!; i = up; }
    this.ids[i] = id; this.keys[i] = key;
  }
  /** Il prossimo, o -1 se non c'è più nessuno. */
  pop(): number {
    const top = this.ids[0] ?? -1, id = this.ids.pop(), key = this.keys.pop(), n = this.ids.length;
    if (id === undefined || key === undefined || !n) return top;
    let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && this.keys[c + 1]! < this.keys[c]!) c++; if (this.keys[c]! >= key) break; this.ids[i] = this.ids[c]!; this.keys[i] = this.keys[c]!; i = c; }
    this.ids[i] = id; this.keys[i] = key;
    return top;
  }
}
