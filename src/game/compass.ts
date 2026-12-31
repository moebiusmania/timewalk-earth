import type { LifeParams } from '../engine/fauna';
import { dirFrom } from '../engine/sky';
import { WALK_RADIUS } from '../eras/layout';
import type { EraDef, Hit, Observation, StandParams } from '../eras/types';
import { HORIZON, type Visible } from './gaze';

type Point = { x: number; y: number; z: number };
/** Da che parte sta un'informazione, in radianti: azimut 0 = avanti (-z), positivo verso destra; elevazione sopra l'orizzonte. */
export type Bearing = { readonly o: Observation; az: number; el: number };

/** Chi vive in un'epoca: animali e piante minute, che esistono solo attorno a chi guarda, e ciò che sta piantato ovunque. */
type Dweller = LifeParams | StandParams;
export const dwellers = (e: Pick<EraDef, 'life' | 'stands'>): readonly Dweller[] => [...(e.life ?? []), ...(e.stands ?? [])];

const TAU = Math.PI * 2;
/** Un angolo riportato fra -π e π: di quanto girarsi, dal lato più corto. */
export const turn = (a: number) => a - TAU * Math.round(a / TAU);

/** Passo della ricognizione e quanto si guarda oltre il limite della camminata; il cielo sta tanto lontano da non spostarsi mai. */
const STEP = 8, RANGE = WALK_RADIUS + 140, SKY = HORIZON * 1000;
/** Metri d'acqua che servono per starci sotto con la testa, e quanto un fondale dev'essere abitato perché valga il viaggio. */
const DEPTH = 1.7, PEOPLED = 0.3;
/** Di ciò che sta tutto attorno si indica il pezzo qui davanti, e non se ne cambia finché non lo si è lasciato indietro. */
const AHEAD = 6, SLACK = 10, LOYAL = 1.4, STRIDE = 1.5;

/** Dove si può trovare ognuna delle informazioni di un'epoca; di un animale, dove vive. */
export function survey(w: Visible, all: readonly Observation[], life: readonly Dweller[]): Point[][] {
  const spots: Point[][] = all.map(() => []), { level } = w;
  const far = (d: Point): Point => ({ x: d.x * SKY, y: d.y * SKY, z: d.z * SKY });
  const wide: ((s: ReturnType<Visible['site']>, ground: Point, surface: Point | null) => void)[] = [];
  all.forEach(({ place: pl }, i) => {
    const mine = spots[i]!;
    if ('sky' in pl) mine.push(far(dirFrom(...pl.sky)));
    else if ('on' in pl) wide.push((s, ground, surface) => {
      const on = (face: Hit['face'], p: Point) => pl.on({ ...s, y: p.y, d: 0, face, dir: { x: 0, y: face === 'specchio' ? 1 : -1, z: 0 } }) && mine.push(p);
      // Ciò che sta sott'acqua si guarda da sott'acqua.
      if (!surface) on('suolo', ground);
      else if (!on('mare', surface) && s.h < level! - DEPTH && !on('suolo', ground)) on('specchio', surface);
    });
    else if ('thing' in pl) for (const l of life) {
      if (l.species !== pl.thing) continue;
      if ('homes' in l) mine.push(...l.homes.map((h) => ({ ...h, y: w.height(h.x, h.z) + l.height[0] })));
      else { const c = 'within' in l ? l.within : undefined; wide.push((s, ground) => { if (l.chance(s) > PEOPLED && !(c && Math.hypot(s.x - c.x, s.z - c.z) > c.r)) mine.push(ground); }); }
    }
    else mine.push({ x: pl.x, y: w.height(pl.x, pl.z) + (pl.up ?? 0), z: pl.z });
  });
  for (let z = -RANGE; z <= RANGE; z += STEP) for (let x = -RANGE; x <= RANGE; x += STEP) {
    if (Math.hypot(x, z) > RANGE) continue;
    const s = w.site(x, z), ground = { x, y: s.h, z }, surface = level !== null && s.h < level ? { x, y: level, z } : null;
    for (const f of wide) f(s, ground, surface);
  }
  // Ciò che non sta in nessun luogo sta nel cielo.
  all.forEach(({ place: pl }, i) => {
    if (!('on' in pl) || spots[i]!.length) return;
    for (let el = 5; el < 90; el += 5) for (let az = 0; az < 360; az += 5) {
      const dir = dirFrom(az, el), s = w.site(dir.x * HORIZON, dir.z * HORIZON);
      if (pl.on({ ...s, y: dir.y * HORIZON, d: HORIZON, face: 'cielo', dir })) spots[i]!.push(far(dir));
    }
  });
  return spots;
}

/** Sa da che parte sta ogni informazione di un'epoca, vista da chi cammina. */
export class Compass {
  /** Nell'ordine dell'elenco. Finché di una non si sa nulla, i suoi angoli non sono numeri. */
  readonly bearings: readonly Bearing[];
  private readonly spots: Point[][];
  /** Il punto preciso che ogni segno indica, nello stesso ordine; il cielo sta lontanissimo. */
  readonly goals: (Point | null)[];
  private next = -1;
  private eye: Point = { x: 0, y: 0, z: 0 };
  private heading = 0;

  constructor(private readonly w: Visible, private readonly all: readonly Observation[], life: readonly Dweller[] = []) {
    this.spots = survey(w, all, life);
    this.goals = all.map(() => null);
    this.bearings = all.map((o) => ({ o, az: NaN, el: NaN }));
  }

  /** `heading`: azimut dello sguardo. Le mete si riscelgono una per fotogramma, gli angoli si aggiornano tutti. */
  update(dt: number, eye: Point, heading: number) {
    this.eye = eye; this.heading = heading;
    if (this.next < 0) { this.all.forEach((_, i) => this.choose(i, eye, heading)); this.next = 0; }
    else if (this.all.length) this.choose(this.next = (this.next + 1) % this.all.length, eye, heading);
    const k = 1 - Math.exp(-dt * 7);
    this.bearings.forEach((b, i) => {
      const g = this.goals[i];
      if (!g) return;
      const az = Math.atan2(g.x - eye.x, eye.z - g.z), fresh = Number.isNaN(b.az);
      b.az = fresh ? az : turn(b.az + turn(az - b.az) * k); b.el = Math.atan2(g.y - eye.y, Math.hypot(g.x - eye.x, g.z - eye.z));
    });
  }

  /** Lascia la meta di prima per quella che ora si ha davanti. */
  renew(o: Observation) { const i = this.all.indexOf(o); if (i < 0) return; this.goals[i] = null; this.choose(i, this.eye, this.heading); }

  /** Resta sulla meta di prima, seguendola se si muove, finché non ce n'è una molto più vicina. */
  private choose(i: number, eye: Point, heading: number) {
    const pl = this.all[i]!.place, old = this.goals[i], ax = eye.x + Math.sin(heading) * AHEAD, az = eye.z - Math.cos(heading) * AHEAD;
    let near = Infinity, best = Infinity, step = STRIDE, pick: Point | null = null, same: Point | null = null;
    const consider = (x: number, y: number, z: number) => {
      const dy = y - eye.y, d = Math.hypot(x - ax, dy, z - az);
      near = Math.min(near, Math.hypot(x - eye.x, dy, z - eye.z));
      if (d < best) { best = d; pick = { x, y, z }; }
      if (!old) return;
      const moved = Math.hypot(x - old.x, y - old.y, z - old.z);
      if (moved < step) { step = moved; same = { x, y, z }; }
    };
    // Gli animali esistono solo attorno a chi guarda: finché non se ne vede uno vale il posto in cui vivono.
    if ('thing' in pl) this.w.each(pl.thing, consider);
    if (!pick) for (const p of this.spots[i]!) consider(p.x, p.y, p.z);
    const kept = same as Point | null;
    this.goals[i] = kept && Math.hypot(kept.x - eye.x, kept.y - eye.y, kept.z - eye.z) <= near * LOYAL + SLACK ? kept : pick;
  }
}
