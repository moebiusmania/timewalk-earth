import * as THREE from 'three';
import type { Site } from '../eras/types';
import type { HeightField } from './heightfield';
import { body, crawl, drift, fly, mate, stroll, swim, type Body, type Land, type Trunk } from './motion';
import { mulberry, place, type Instances, type PropModel, type PropSet } from './props';
import { creature, type SpeciesId } from './species';

type Common = { species: SpeciesId; /** Lunghezza o altezza vera, in metri. */ size: readonly [number, number]; /** Quanto dettaglio merita rispetto alla taglia. */ bias?: number };
/** Chi sta fisso e chi striscia abita celle attorno al giocatore: numero al m² dove `chance` vale 1. */
export type Settled = Common & { habit: 'fisso' | 'striscia'; density: number; /** Varianti di forma. */ shapes?: number; /** Chi striscia e, invece di scappare, si chiude a palla. */ curls?: boolean; chance(s: Site): number };
/** Chi nuota, cammina o vola vive attorno a dei luoghi: a branchi, o da solo se `members` vale 1. `height`: quote sul fondo o sul suolo. */
export type Rover = Common & { habit: 'nuota' | 'cammina' | 'vola'; homes: readonly { x: number; z: number }[]; members: number; spread: readonly [number, number]; height: readonly [number, number]; speed: number; range: number; berth: number; agility: number; beat: number; tilt?: number; /** Chi cammina: scappa invece di scansarsi. */ shy?: boolean; /** Chi cammina ed è un ostacolo, per il giocatore e per gli altri: mezza larghezza rispetto alla lunghezza. */ girth?: number; /** Chi cammina: che parte del tempo sta fermo, 0–1, e a che quote sul pelo dell’acqua vive. */ rest?: number; depth?: readonly [number, number]; /** Chi vola: quanto spesso plana, 0–1. */ glide?: number };
export type LifeParams = Settled | Rover;
/** Chi cammina in branco ha il proprio passo e segue il capo da lontano, `dx` e `dz` più in là; `trunks` sono gli ostacoli fermi raccolti attorno a `x` e `z`. */
type Walker = { b: Body; lead: Body | null; dx: number; dz: number; trunks: readonly Trunk[]; x: number; z: number };
type Bulk = Trunk & { who: Body };
export const roams = (p: LifeParams): p is Rover => 'homes' in p;

/** Celle popolate attorno a chi guarda: oltre 30 m l'acqua nasconde tutto ciò che è più piccolo di un palmo. */
const CELL = 6, REACH = 5, SIGHT = 60;
/** Per cella: i corpi di chi striscia, o le istanze di chi sta fisso, una lista per variante. */
type Colony = { p: Settled; sets: PropSet[]; bodies: Map<string, Body[]>; stands: Map<string, Instances[]> };
type School = { p: Rover; set: PropSet; leads: Body[]; sizes: number[] };
type Herd = { p: Rover; set: PropSet; walkers: Walker[]; /** Come si muove chi segue il capo. */ follow: Rover };

/** Tutto ciò che vive: chi è fisso si posa una volta per cella, chi si muove si aggiorna a ogni fotogramma. */
export class Fauna {
  readonly sets: PropSet[] = [];
  private readonly colonies: Colony[] = [];
  private readonly schools: School[] = [];
  private readonly herds: Herd[] = [];
  /** Gli ingombri di chi ne ha uno, lungo tutto il corpo, dov’erano al fotogramma scorso. */
  bulks: readonly Bulk[] = [];
  private readonly sea: Land;
  private cell = '';

  constructor(life: readonly LifeParams[], private readonly field: HeightField, level: number, trunks: Land['trunks'], make: (m: PropModel, cap: number, bias: number, moves: boolean) => PropSet) {
    this.sea = { floor: (x, z) => field.height(x, z), level, trunks };
    for (const p of life) {
      const bias = p.bias ?? 3;
      if (roams(p)) {
        const n = p.homes.length * p.members, set = make(creature(p.species), n + 1, bias, true), rnd = mulberry(p.species.length * 977 + n), size = () => p.size[0] + (p.size[1] - p.size[0]) * rnd();
        if (p.habit === 'cammina') {
          const walkers = p.homes.flatMap((h) => { let lead: Body | null = null; return Array.from({ length: p.members }, (_, i) => { const a = i * 2.39996 + h.x, d = i && p.spread[0] * Math.sqrt(i / (p.members - 1)), dx = Math.cos(a) * d, dz = Math.sin(a) * d, b = body(h.x + dx, 0, h.z + dz, size(), rnd()), w: Walker = { b, lead, dx, dz, trunks: [], x: NaN, z: NaN }; lead ??= b; return w; }); });
          this.herds.push({ p, set, walkers, follow: { ...p, range: Math.max(p.spread[0] * 0.4, 1.5 * p.size[1]) } }); this.sets.push(set); continue;
        }
        const leads = p.homes.map((h) => { const l = body(h.x, 0, h.z, p.members > 1 ? p.size[1] : size(), rnd()); l.y = this.sea.floor(h.x, h.z) + p.height[0] + (p.height[1] - p.height[0]) * 0.5; return l; });
        this.schools.push({ p, set, leads, sizes: Array.from({ length: p.members }, size) }); this.sets.push(set);
      } else {
        const sets = Array.from({ length: p.shapes ?? 1 }, (_, i) => make(creature(p.species, 11 + i * 17), Math.ceil(p.density * (2 * REACH * CELL + CELL) ** 2) + 8, bias, p.habit === 'striscia'));
        this.colonies.push({ p, sets, bodies: new Map(), stands: new Map() }); this.sets.push(...sets);
      }
    }
  }

  private site(x: number, z: number): Site { const [gx, gz] = this.field.gradient(x, z, 0.5); return { x, z, h: this.field.height(x, z), slope: Math.hypot(gx, gz), field: this.field }; }

  /** Appoggia un corpo al suolo, inclinato come il terreno che ha sotto. */
  private lay(b: Body) { const [gx, gz] = this.field.gradient(b.x, b.z, Math.max(0.25, b.size * 0.4)); q.setFromUnitVectors(UP, n.set(-gx, 1, -gz).normalize()).multiply(r.setFromAxisAngle(UP, b.yaw)); }

  /** Popola le celle attorno: sempre gli stessi abitanti negli stessi posti. Quelle già viste restano com'erano. */
  private settle(ci: number, cj: number) {
    for (const [k, c] of this.colonies.entries()) {
      const bodies = new Map<string, Body[]>(), stands = new Map<string, Instances[]>();
      for (let j = cj - REACH; j <= cj + REACH; j++) for (let i = ci - REACH; i <= ci + REACH; i++) {
        const id = `${i},${j}`, seed = (i * 73856093) ^ (j * 19349663) ^ ((k + 1) * 83492791);
        if (c.p.habit === 'striscia') bodies.set(id, c.bodies.get(id) ?? this.populate(c, i, j, seed).here);
        else stands.set(id, c.stands.get(id) ?? this.populate(c, i, j, seed).lists);
      }
      c.bodies = bodies; c.stands = stands;
      if (c.p.habit === 'fisso') c.sets.forEach((s, i) => { const all: Instances = []; for (const l of stands.values()) for (const v of l[i]!) all.push(v); s.set(all); });
    }
  }

  private populate({ p, sets }: Colony, i: number, j: number, seed: number) {
    const rnd = mulberry(seed), here: Body[] = [], lists: Instances[] = sets.map(() => []);
    for (let n = p.density * CELL * CELL; n > 0; n--) {
      const x = (i + rnd()) * CELL, z = (j + rnd()) * CELL, size = p.size[0] + (p.size[1] - p.size[0]) * rnd() ** 2, pick = rnd(), own = rnd();
      if (n < 1 && pick > n) break;
      if (rnd() > p.chance(this.site(x, z))) continue;
      if (p.habit === 'striscia') here.push(body(x, this.sea.floor(x, z), z, size, own));
      else { const l = lists[Math.floor(own * lists.length)]!; place(l, this.field, x, z, size, { rnd, sink: 0.02, tilt: 0.1, align: 0.45 }); l.splice(-4, 4, 0, rnd(), 0, 1); }
    }
    return { here, lists };
  }

  /** Restituisce se le colonie fisse sono cambiate (ombre da rifare) e se qualcosa si muove vicino. */
  update(cam: THREE.Vector3, dt: number, t: number): { settled: boolean; moving: boolean } {
    const ci = Math.floor(cam.x / CELL), cj = Math.floor(cam.z / CELL), id = `${ci},${cj}`, settled = id !== this.cell;
    if (settled) { this.cell = id; this.settle(ci, cj); }
    let near = 1e9;
    for (const c of this.colonies) {
      if (c.p.habit !== 'striscia') continue;
      const out: Instances = [];
      for (const l of c.bodies.values()) for (const b of l) {
        crawl(b, dt, t, cam, this.sea, c.p.curls); near = Math.min(near, Math.hypot(b.x - cam.x, b.z - cam.z));
        this.lay(b);
        out.push(b.x, b.y, b.z, b.size, q.x, q.y, q.z, q.w, clamp(-b.turn * 0.9), b.seed, b.phase % 64, b.effort);
      }
      c.sets[0]!.set(out);
    }
    for (const { p, set, leads, sizes } of this.schools) {
      const out: Instances = [];
      for (const l of leads) {
        if (Math.hypot(l.home.x - cam.x, l.home.z - cam.z) > SIGHT + p.range) continue;
        (p.habit === 'vola' ? fly : swim)(l, dt, t, cam, this.sea, p);
        near = Math.min(near, Math.hypot(l.x - cam.x, l.z - cam.z));
        for (let i = 0; i < p.members; i++) {
          const s = (l.seed * 97 + i * 0.618034) % 1, solo = p.members === 1;
          if (solo) at.x = l.x, at.y = l.y, at.z = l.z; else mate(l, i, t, p.spread, cam, this.sea, at);
          const wander = solo ? 0 : 1;
          q.setFromEuler(e.set(l.pitch + wander * 0.22 * drift(s, t * 0.8), l.yaw + wander * 0.4 * drift(s + 2, t * 0.6), l.roll + wander * 0.12 * drift(s + 4, t), 'YXZ'));
          out.push(at.x, at.y, at.z, solo ? l.size : sizes[i]!, q.x, q.y, q.z, q.w, clamp(-l.turn * 0.8), s, (l.phase * (0.85 + 0.3 * s) + s * 9) % 64, l.effort);
        }
      }
      set.set(out);
    }
    near = Math.min(near, this.walk(cam, dt, t));
    return { settled, moving: near < 40 };
  }

  /** Chi cammina: ognuno per sé, scansando gli altri; restituisce quanto è vicino il più vicino, in proporzione alla taglia. */
  private walk(cam: THREE.Vector3, dt: number, t: number) {
    const now: Bulk[] = []; let near = 1e9;
    for (const { p, set, walkers, follow } of this.herds) {
      const out: Instances = [];
      for (const w of walkers) {
        const { b, lead } = w, d = Math.hypot(b.x - cam.x, b.z - cam.z);
        // In pianura un animale di tre metri si vede da lontano: la distanza a cui comincia a esistere segue la taglia.
        if (d > Math.max(SIGHT, SIGHT * b.size) + p.range) continue;
        if (lead) { b.home.x = lead.x + w.dx; b.home.z = lead.z + w.dz; }
        const reach = 2 * b.size + 1, solid = [...this.around(w, reach)];
        for (const c of this.bulks) if (c.who !== b && Math.hypot(c.x - b.x, c.z - b.z) < reach + c.r) solid.push(c);
        stroll(b, dt, t, cam, { floor: this.sea.floor, level: this.sea.level, trunks: () => solid }, lead ? follow : p);
        near = Math.min(near, d / Math.max(1, b.size));
        if (p.girth) for (const k of [-0.32, 0, 0.32]) now.push({ x: b.x - Math.sin(b.yaw) * k * b.size, z: b.z - Math.cos(b.yaw) * k * b.size, r: p.girth * b.size, top: b.y + b.size, who: b });
        this.lay(b);
        out.push(b.x, b.y, b.z, b.size, q.x, q.y, q.z, q.w, -b.bend, b.seed, (b.phase + b.seed * 9) % 64, b.effort);
      }
      set.set(out);
    }
    this.bulks = now;
    return near;
  }

  /** Ciò che sta fermo attorno a chi cammina: si cerca di nuovo solo quando si è spostato. */
  private around(w: Walker, reach: number) {
    const { b } = w, slack = 0.25 * reach;
    if (!(Math.hypot(b.x - w.x, b.z - w.z) < slack)) {
      const found = new Set<Trunk>(), r = reach + slack;
      for (let x = -r; x < r + 2; x += 2) for (let z = -r; z < r + 2; z += 2) for (const c of this.sea.trunks(b.x + x, b.z + z)) found.add(c);
      w.trunks = [...found]; w.x = b.x; w.z = b.z;
    }
    return w.trunks;
  }

  /** Tutti gli esemplari di una specie, forma per forma. */
  of(species: SpeciesId): readonly PropSet[] { return [...this.colonies, ...this.schools, ...this.herds].filter((c) => c.p.species === species).flatMap((c) => ('sets' in c ? c.sets : [c.set])); }
}

const UP = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), e = new THREE.Euler(), at = { x: 0, y: 0, z: 0 };
/** Il corpo non si piega oltre una curva stretta. */
const clamp = (x: number) => Math.max(-1.6, Math.min(1.6, x));
