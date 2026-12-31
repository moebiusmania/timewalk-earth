import { beforeAll, describe, expect, test } from 'bun:test';
import { HeightField, decodeHeights } from '../src/engine/heightfield';
import { ERAS } from '../src/eras';
import { ERA_IDS, SPAWN, WALK_RADIUS, type EraId } from '../src/eras/layout';
import type { Observation, Place, Site } from '../src/eras/types';
import { Compass, dwellers } from '../src/game/compass';
import type { Visible } from '../src/game/gaze';
import { Guide } from '../src/game/guide';
import { Paths, type Ground, type Route } from '../src/game/route';
import { pointed } from '../src/ui/wheel';

type P = { x: number; y: number; z: number };
const note = (title: string, place: Place = { x: 0, z: 0, r: 1, reach: 9 }): Observation => ({ title, text: '', source: '', place });
const at = (x: number, z: number): P => ({ x, y: 0, z });
/** Pianura con ciò che si vuole di invalicabile. */
const flat = (blocked: (s: Site) => boolean = () => false, rocks: { x: number; z: number; r: number; top: number }[] = []): Ground => ({ era: { blocked }, site: (x, z) => ({ x, z, h: 0, slope: 0, field: null as unknown as HeightField }), collidersAt: () => rocks });
const trace = (r: Route) => Array.from({ length: Math.ceil(r.length) + 1 }, (_, i) => r.at(Math.min(i, r.length)));

describe('strada', () => {
  test('in piano è una linea dritta, da dove si è fino alla meta', () => {
    const r = new Paths(flat()).find(at(3, 4), at(63, 31)), ideal = Math.hypot(60, 27);
    expect(r.at(0)).toMatchObject({ x: 3, z: 4 }); expect(r.at(r.length).x).toBeCloseTo(63); expect(r.at(r.length).z).toBeCloseTo(31); expect(r.length).toBeLessThan(ideal * 1.01);
  });
  test('aggira ciò in cui non si entra', () => {
    const wall = (s: Site) => Math.abs(s.x - 40) < 6 && s.z < 30, r = new Paths(flat(wall)).find(at(0, 0), at(80, 0));
    expect(r.at(r.length).x).toBeCloseTo(80); expect(r.at(r.length).z).toBeCloseTo(0); for (const p of trace(r)) expect(wall({ ...p } as unknown as Site)).toBe(false);
  });
  test('gira attorno a un masso', () => { const rock = { x: 20, z: 0, r: 1.2, top: 2 }, r = new Paths(flat(undefined, [rock])).find(at(0, 0), at(40, 0)); for (const p of trace(r)) expect(Math.hypot(p.x - rock.x, p.z - rock.z)).toBeGreaterThan(rock.r); });
  test('se la meta sta in mezzo alla lava arriva fino alla riva', () => { const lake = (s: Site) => Math.hypot(s.x - 60, s.z) < 20, r = new Paths(flat(lake)).find(at(0, 0), at(55, 0)), end = r.at(r.length); expect(lake({ ...end } as unknown as Site)).toBe(false); expect(Math.hypot(end.x - 60, end.z)).toBeLessThan(26); });
  test('di una meta chiusa tutt’attorno si avvicina quanto può', () => { const moat = (s: Site) => Math.abs(Math.hypot(s.x - 60, s.z) - 20) < 6, r = new Paths(flat(moat)).find(at(0, 0), at(60, 0)), end = r.at(r.length); expect(Math.hypot(end.x - 60, end.z)).toBeLessThan(32); });
  test('sa a che punto si è e di quanto ci si è scostati', () => { const r = new Paths(flat()).find(at(0, 0), at(100, 0)), [s, off] = r.near(30, 4); expect(s).toBeCloseTo(30, 0); expect(off).toBeCloseTo(4, 0); });
});

describe('guida', () => {
  /** Le tappe si chiamano 0, 1, 2… e il giro le segue in quest'ordine, se non se ne dà un altro. */
  const setup = (goals: (P | null)[], tour = goals.map((_, i) => String(i))) => { const all = goals.map((_, i) => note(String(i))), read = new Set<string>(), known = (o: Observation) => read.has(o.title), renewed: string[] = [], g = new Guide(flat(), all, { goals, renew: (o) => renewed.push(o.title) }, tour); return { g, read, known, goals, renewed }; };
  const end = (g: Guide) => { const { x, z } = g.route!.at(g.route!.length); return [Math.round(x), Math.round(z)]; };
  /** Sta fermo in un punto abbastanza da ripartire. */
  const wait = (g: Guide, me: P, known: (o: Observation) => boolean, s = 2.5) => { for (let t = 0; t < s; t += 0.1) g.update(0.1, me, known); };
  test('comincia dal punto più vicino ancora da leggere, anche se uno letto è più vicino', () => { const { g, read, known } = setup([at(10, 0), at(90, 0), at(-40, 0)]); read.add('0'); g.start(at(0, 0), known); expect(end(g)).toEqual([-40, 0]); });
  test('fra punti lontani quasi uguale comincia da quello che nel giro viene prima', () => { const { g, known } = setup([at(10, 0), at(20, 0), at(90, 0)], ['2', '1', '0']); g.start(at(0, 0), known); expect(g.target!.title).toBe('1'); });
  test('non comincia da ciò che si ha già sotto i piedi, se c’è altro verso cui camminare', () => { const { g, known } = setup([at(2, 0), at(30, 0)]); g.start(at(0, 0), known); expect(g.target!.title).toBe('1'); const alone = setup([at(2, 0)]); alone.g.start(at(0, 0), alone.known); expect(alone.g.target!.title).toBe('0'); });
  test('letta la meta passa subito alla tappa dopo, nell’ordine del giro e non per vicinanza; finite tutte si spegne', () => {
    const { g, read, known } = setup([at(10, 0), at(20, 0), at(90, 0)], ['0', '2', '1']); g.start(at(0, 0), known); expect(g.target!.title).toBe('0');
    read.add('0'); g.update(0.1, at(10, 0), known); expect(end(g)).toEqual([90, 0]); read.add('2'); g.update(0.1, at(90, 0), known); expect(end(g)).toEqual([20, 0]); read.add('1'); g.update(0.1, at(20, 0), known); expect(g.on).toBe(false); expect(g.route).toBeNull();
  });
  test('basta arrivarci: dopo un attimo per guardarsi attorno riparte da sola', () => {
    const { g, known } = setup([at(30, 0), at(90, 0)]); g.start(at(0, 0), known); g.update(0.1, at(20, 0), known); wait(g, at(20, 0), known); expect(g.target!.title).toBe('0');
    g.update(0.1, at(28, 0), known); expect(g.target!.title).toBe('0'); wait(g, at(28, 0), known); expect(end(g)).toEqual([90, 0]);
  });
  test('l’attimo passa anche se intanto ci si allontana', () => { const { g, known } = setup([at(30, 0), at(90, 0)]); g.start(at(0, 0), known); g.update(0.1, at(28, 0), known); wait(g, at(33.5, 0), known); expect(g.target!.title).toBe('1'); });
  test('dove non si entra si è arrivati in fondo alla strada', () => { const lake = (s: Site) => Math.hypot(s.x - 60, s.z) < 20, goals = [at(60, 0), at(0, 60)], g = new Guide(flat(lake), [note('0'), note('1')], { goals, renew: () => {} }, ['0', '1']), none = () => false; g.start(at(20, 0), none); expect(g.target!.title).toBe('0'); wait(g, { ...at(0, 0), ...g.route!.at(g.route!.length) }, none); expect(g.target!.title).toBe('1'); });
  test('letto per strada un altro punto che si ha accanto, riparte da lì verso il più vicino da leggere', () => {
    const { g, read, known } = setup([at(60, 0), at(20, 5), at(-90, 0), at(28, 0)]); g.start(at(50, 0), known); expect(g.target!.title).toBe('0');
    read.add('1'); g.update(0.1, at(20, 0), known); expect(g.target!.title).toBe('3');
    // Le tappe saltate tornano in fondo al giro.
    read.add('3'); g.update(0.1, at(28, 0), known); expect(g.target!.title).toBe('0'); read.add('0'); g.update(0.1, at(60, 0), known); expect(g.target!.title).toBe('2');
  });
  test('letto per primo l’ultimo di un gruppo non lascia indietro gli altri', () => { const { g, read, known } = setup([at(5, 0), at(0, 6), at(0, -7), at(75, 0)]); g.start(at(0, 0), known); const { route } = g; read.add('2'); g.update(0.1, at(0, 0), known); expect(g.target!.title).toBe('0'); expect(g.route).toBe(route); read.add('0'); g.update(0.1, at(0, 0), known); expect(g.target!.title).toBe('1'); });
  test('ciò che si legge da lontano non cambia la meta, e poi non torna', () => { const { g, read, known } = setup([at(20, 0), at(300, 0), at(0, 80)]); g.start(at(0, 0), known); read.add('1'); g.update(0.1, at(0, 0), known); expect(g.target!.title).toBe('0'); wait(g, at(19, 0), known); expect(g.target!.title).toBe('2'); });
  test('leggere una tappa a cui si era già arrivati non sposta la meta', () => { const { g, read, known } = setup([at(20, 0), at(90, 0), at(150, 0)]); g.start(at(0, 0), known); wait(g, at(19, 0), known); expect(g.target!.title).toBe('1'); const { route } = g; read.add('0'); g.update(0.1, at(19, 0), known); expect(g.target!.title).toBe('1'); expect(g.route).toBe(route); });
  test('l’ultima tappa resta indicata finché non la si legge', () => { const { g, read, known } = setup([at(20, 0)]); g.start(at(0, 0), known); wait(g, at(19, 0), known, 10); expect(g.target!.title).toBe('0'); wait(g, at(19, 30), known); expect(g.route!.at(0)).toMatchObject({ x: 19, z: 30 }); read.add('0'); g.update(0.1, at(19, 0), known); expect(g.on).toBe(false); });
  test('se era già tutto letto il giro si rifà arrivando, e alla fine si spegne', () => { const { g, read, known } = setup([at(20, 0), at(60, 0)]); read.add('0').add('1'); g.start(at(0, 0), known); expect(g.target!.title).toBe('0'); g.update(0.1, at(5, 0), known); expect(g.target!.title).toBe('0'); wait(g, at(19, 0), known); expect(g.target!.title).toBe('1'); wait(g, at(59, 0), known); expect(g.on).toBe(false); });
  test('a ogni nuova tappa chiede una meta fresca, ricalcolando la strada no', () => { const { g, read, known, renewed } = setup([at(20, 0), at(90, 0)]); g.start(at(0, 0), known); for (let i = 0; i < 20; i++) g.update(0.1, at(5, 30), known); expect(renewed).toEqual(['0']); read.add('0'); g.update(0.1, at(20, 0), known); expect(renewed).toEqual(['0', '1']); });
  test('ciò che sta in cielo o oltre il limite della camminata non ha strada', () => { const { g, known } = setup([{ x: 1e6, y: 4e6, z: 0 }, at(-2700, -3900), null]); g.start(at(0, 0), known); expect(g.on).toBe(false); expect(setup([{ x: 1e6, y: 4e6, z: 0 }, at(300, 0)]).g.start(at(0, 0), known)).toBeUndefined(); });
  test('fuori strada, o se la meta si sposta, ricalcola; un passo di lato non basta', () => {
    const { g, known, goals } = setup([at(100, 0)]); g.start(at(0, 0), known); const first = g.route;
    for (let i = 0; i < 20; i++) g.update(0.1, at(20, 3), known); expect(g.route).toBe(first); expect(g.along).toBeCloseTo(20, 0);
    for (let i = 0; i < 20; i++) g.update(0.1, at(20, 30), known); expect(g.route).not.toBe(first); expect(g.route!.at(0)).toMatchObject({ x: 20, z: 30 });
    goals[0] = at(100, 40); for (let i = 0; i < 20; i++) g.update(0.1, at(20, 30), known); expect(end(g)).toEqual([100, 40]);
  });
});

describe('raggiera', () => {
  test('al centro non si sceglie nulla', () => { expect(pointed([0, 0], 1)).toBe(-1); expect(pointed([0.2, -0.3], 1)).toBe(-1); });
  test('una voce sola sta in alto; puntando altrove si annulla', () => { expect(pointed([0, -1], 1)).toBe(0); expect(pointed([0.5, -0.8], 1)).toBe(0); expect(pointed([0, 1], 1)).toBe(-1); expect(pointed([1, 0], 1)).toBe(-1); });
  test('più voci si dividono il giro in senso orario', () => expect([[0, -1], [1, 0], [0, 1], [-1, 0]].map((a) => pointed(a as [number, number], 4))).toEqual([0, 1, 2, 3]));
});

const A = new URL('../public/assets/', import.meta.url).pathname, fields = {} as Record<EraId, HeightField>;
beforeAll(async () => {
  const meta = await Bun.file(`${A}terrain/heights.json`).json();
  await Promise.all(ERA_IDS.map(async (id) => {
    const f = (n: string) => Bun.file(`${A}terrain/${id}_${n}.bin`).arrayBuffer();
    fields[id] = new HeightField(decodeHeights(await f('near'), meta[id].near), decodeHeights(await f('far'), meta[id].far), new Uint8Array(await f('mask')), new Uint8Array(await f('fmask')));
  }));
});

describe.each([...ERA_IDS])('guida sul terreno vero: %s', (id) => {
  const walk = (each: (all: readonly Observation[], guide: Guide, read: Set<Observation>, step: (me?: { x: number; z: number }) => void) => void) => {
    const era = ERAS[id], field = fields[id], all = era.content.observations;
    const site = (x: number, z: number): Site => { const [gx, gz] = field.gradient(x, z, 0.7); return { x, z, h: field.height(x, z), slope: Math.hypot(gx, gz), field }; };
    const w: Visible = { level: era.sea?.level ?? null, site, height: (x, z) => field.height(x, z), each: (t, visit) => { if (t === 'masso' || t === 'stromatolite') visit(9, 1, 9, 1); } };
    const compass = new Compass(w, all, dwellers(era)), guide = new Guide({ era, site, collidersAt: () => [] }, all, compass, era.content.tour), read = new Set<Observation>(), known = (o: Observation) => read.has(o);
    let me = { x: SPAWN[id].x, y: 0, z: SPAWN[id].z };
    const look = () => { me.y = w.height(me.x, me.z) + 1.7; for (let i = 0; i <= all.length; i++) compass.update(1 / 60, me, -SPAWN[id].yaw); };
    look(); guide.start(me, known); expect(guide.on).toBe(true);
    each(all, guide, read, (to) => { if (to) { me = { ...me, ...to }; look(); } guide.update(0.1, me, known); });
    return compass;
  };
  /** Dove si va a piedi per la meta di adesso, dopo aver controllato che ci si passi. */
  const there = ({ route }: Guide) => { for (const p of trace(route!)) { expect(ERAS[id].blocked({ x: p.x, z: p.z, h: fields[id].height(p.x, p.z), slope: Math.hypot(...fields[id].gradient(p.x, p.z, 0.7)), field: fields[id] })).toBe(false); expect(Math.hypot(p.x, p.z)).toBeLessThan(WALK_RADIUS); } return route!.at(route!.length); };

  test('il giro comprende, una volta sola, tutto e solo ciò che si raggiunge a piedi', () => {
    const { tour } = ERAS[id].content, compass = walk(() => {}), reached = ERAS[id].content.observations.filter((_, i) => { const g = compass.goals[i]; return g && Math.hypot(g.x, g.z) < WALK_RADIUS; });
    expect([...tour].sort()).toEqual(reached.map((o) => o.title).sort());
  });
  test('leggendo ogni tappa si fa il giro in ordine, senza mai passare dove non si cammina', () => {
    const seen: string[] = [], { tour } = ERAS[id].content;
    walk((_, guide, read, step) => { while (guide.on) { expect(seen.length).toBeLessThan(tour.length); seen.push(guide.target!.title); read.add(guide.target!); step(there(guide)); } });
    const from = tour.indexOf(seen[0]!); expect(seen).toEqual([...tour.slice(from), ...tour.slice(0, from)]);
  });
  test('anche solo camminando, senza leggere nulla, si passa da tutte le tappe', () => {
    const seen = new Set<string>(), { tour } = ERAS[id].content;
    walk((_, guide, __, step) => { for (let n = 0; n < tour.length; n++) { const t = guide.target!; seen.add(t.title); const to = there(guide); for (let i = 0; i < 60 && guide.target === t; i++) step(i ? undefined : to); } });
    expect([...seen].sort()).toEqual([...tour].sort());
  });
});
