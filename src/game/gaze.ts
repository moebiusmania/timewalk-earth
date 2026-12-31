import { dirFrom } from '../engine/sky';
import type { Hit, Observation, Place, Site, Thing } from '../eras/types';

type Point = { x: number; y: number; z: number };
/** Ciò che serve per guardare: separato dal mondo grafico per poterlo provare da solo. */
export type Visible = {
  /** Quota del mare, se c'è. */
  level: number | null;
  height(x: number, z: number): number;
  site(x: number, z: number): Site;
  each(thing: Thing, visit: (x: number, y: number, z: number, size: number) => void): void;
};
export type Target = { o: Observation; p: Point };

const rad = Math.PI / 180;
/** Oltre questa distanza non c'è più rilievo: è cielo. */
export const HORIZON = 8000;
/** Quanto si può sbagliare mira, e quanto prima che il punto su una superficie si sposti altrove. */
const AIM = 4.5 * rad, DRIFT = 10 * rad;
/** Le superfici si cercano anche poco sotto il centro della vista, e cedono il passo alle cose precise. */
const FAN = [0, 4 * rad, 8 * rad], SOFT = 5 * rad;
const TICK = 0.1, LINGER = 0.4, TURNED = 55 * rad, PATIENCE = 1.3;

const between = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const along = (e: Point, d: Point, t: number): Point => ({ x: e.x + d.x * t, y: e.y + d.y * t, z: e.z + d.z * t });
const toward = (a: Point, b: Point): Point => { const l = between(a, b) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l, z: (b.z - a.z) / l }; };
const angle = (a: Point, b: Point) => Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)));
/** Abbassa una direzione di `a` radianti senza cambiarne l'azimut. */
const lower = (d: Point, a: number): Point => { const el = Math.max(-1.55, Math.asin(d.y) - a), h = Math.hypot(d.x, d.z) || 1, k = Math.cos(el) / h; return { x: d.x * k, y: Math.sin(el), z: d.z * k }; };

/** La prima cosa che lo sguardo incontra entro `max` metri; se non incontra nulla, il cielo. */
export function cast(w: Visible, eye: Point, dir: Point, max: number): Hit {
  const under = w.level !== null && eye.y < w.level, cross = w.level === null || !dir.y ? -1 : (w.level - eye.y) / dir.y, surface = cross > 0 ? cross : Infinity, stop = Math.min(max, surface);
  const gap = (t: number) => eye.y + dir.y * t - w.height(eye.x + dir.x * t, eye.z + dir.z * t);
  const end = (d: number, face: Hit['face']): Hit => ({ ...w.site(eye.x + dir.x * d, eye.z + dir.z * d), y: eye.y + dir.y * d, d, face, dir });
  for (let a = 0, t = 0; ; ) {
    const g = gap(t);
    if (g <= 0) { for (let i = 0; i < 12; i++) { const m = (a + t) / 2; if (gap(m) > 0) a = m; else t = m; } return end(t, 'suolo'); }
    if (t >= stop) break;
    a = t; t = Math.min(stop, t + Math.max(0.2 + 0.02 * t, g * 0.6));
  }
  return surface <= max ? end(surface, under ? 'specchio' : 'mare') : end(max, 'cielo');
}

/** Riconosce che cosa si sta guardando fra le informazioni di un'epoca e lo tiene d'occhio mentre ci si muove. */
export class Gaze {
  target: Target | null = null;
  /** Metri fra l'occhio e il punto; dalla distanza `HORIZON` in su è in cielo. */
  distance = 0;
  private goal: Point = { x: 0, y: 0, z: 0 };
  private next: Observation | null = null;
  private clock = 0;
  private lost = 0;
  private away = 0;

  constructor(private readonly w: Visible, private readonly all: readonly Observation[]) {}

  /** `held`: si sta leggendo, quindi l'argomento non cambia finché non ci si allontana o ci si volta per un po'. */
  update(dt: number, eye: Point, dir: Point, held: boolean) {
    this.follow(eye);
    if (held) this.hold(dt, eye, dir);
    else { this.away = 0; if ((this.clock -= dt) <= 0) { this.clock = TICK; this.choose(eye, dir); } }
    if (!this.target) return;
    const { p } = this.target, k = 1 - Math.exp(-dt * 14), g = this.goal;
    p.x += (g.x - p.x) * k; p.y += (g.y - p.y) * k; p.z += (g.z - p.z) * k;
    this.distance = between(eye, g);
  }

  /** Gli animali si spostano e gli astri restano all'infinito: la meta li segue a ogni fotogramma. */
  private follow(eye: Point) {
    const pl = this.target?.o.place;
    if (!pl) return;
    if ('sky' in pl) this.goal = along(eye, dirFrom(...pl.sky), HORIZON);
    if (!('thing' in pl)) return;
    let best = 0.8, at: Point | null = null;
    this.w.each(pl.thing, (x, y, z, s) => { const q = { x, y: y + s * 0.4, z }, d = between(q, this.goal); if (d < best) { best = d; at = q; } });
    if (at) this.goal = at;
  }

  private hold(dt: number, eye: Point, dir: Point) {
    if (!this.target) return;
    const reach = reachOf(this.target.o.place);
    this.away = angle(dir, toward(eye, this.goal)) > TURNED || between(eye, this.goal) > reach * 1.5 + 6 ? this.away + dt : 0;
    if (this.away > PATIENCE) { this.target = null; this.away = 0; }
  }

  private choose(eye: Point, dir: Point) {
    const found = this.search(eye, dir);
    if (!found) { this.next = null; if ((this.lost += TICK) > LINGER) this.target = null; return; }
    this.lost = 0;
    if (this.target?.o === found.o) { this.goal = found.p; return; }
    // Due letture di fila: attraversare qualcosa con lo sguardo non basta.
    if (this.next !== found.o) { this.next = found.o; return; }
    this.goal = found.p; this.target = { o: found.o, p: { ...found.p } };
  }

  private search(eye: Point, dir: Point): Target | null {
    const rays: Hit[] = [], ray = (i: number) => (rays[i] ??= cast(this.w, eye, lower(dir, FAN[i]!), HORIZON)), found: (Target & { score: number; r: number; sure: boolean })[] = [];
    for (const o of this.all) {
      const pl = o.place, mine = this.target?.o === o, bonus = mine ? 3 * rad : 0;
      const add = (p: Point, off: number, r: number, sure = false) => { if (off < AIM + bonus) found.push({ o, p, score: off - bonus, r, sure }); };
      if ('on' in pl) {
        // Finché il punto già scelto resta vicino al centro della vista non si sposta.
        const i = FAN.findIndex((_, k) => { const h = ray(k); return h.d <= reachOf(pl) && pl.on(h); }), off = mine ? angle(dir, toward(eye, this.goal)) : Infinity, stay = off < DRIFT && between(eye, this.goal) <= reachOf(pl) * 1.1;
        if (i >= 0 || (stay && off < AIM)) found.push({ o, p: stay ? this.goal : ray(i), score: SOFT + (i >= 0 ? FAN[i]! : off) - bonus, r: 0, sure: true });
      } else if ('sky' in pl) add(along(eye, dirFrom(...pl.sky), HORIZON), Math.max(0, angle(dir, dirFrom(...pl.sky)) - pl.r * rad), 0);
      else if ('thing' in pl) {
        let best = Infinity, at: Point | null = null, size = 0, miss = 0;
        this.w.each(pl.thing, (x, y, z, s) => {
          const q = { x, y: y + s * 0.4, z }, d = between(eye, q);
          if (d > pl.reach) return;
          const off = Math.max(0, angle(dir, toward(eye, q)) - Math.atan((s * 0.5) / d)), k = off + (0.04 * d) / pl.reach - (mine && between(q, this.goal) < 0.4 ? 2 * rad : 0);
          if (k < best) { best = k; at = q; size = s; miss = off; }
        });
        if (at) add(at, miss, Math.max(size, 0.2));
      } else {
        const p = { x: pl.x, y: this.w.height(pl.x, pl.z) + (pl.up ?? 0), z: pl.z }, d = between(eye, p);
        if (d <= pl.reach) add(p, Math.max(0, angle(dir, toward(eye, p)) - Math.min(8 * rad, Math.atan(pl.r / d))), pl.r);
      }
    }
    // Un rilievo o il pelo dell'acqua in mezzo nascondono tutto.
    const clear = (p: Point, r: number) => { const d = between(eye, p) - r; return d <= 0 || cast(this.w, eye, toward(eye, p), d).face === 'cielo'; };
    return found.sort((a, b) => a.score - b.score).find((f) => f.sure || clear(f.p, f.r)) ?? null;
  }
}

const reachOf = (pl: Place) => ('reach' in pl && pl.reach !== undefined ? pl.reach : HORIZON);
