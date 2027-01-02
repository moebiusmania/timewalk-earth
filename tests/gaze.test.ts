import { beforeAll, describe, expect, test } from 'bun:test';
import { HeightField, decodeHeights } from '../src/engine/heightfield';
import { dirFrom } from '../src/engine/sky';
import { ERAS } from '../src/eras';
import { ERA_IDS, SPAWN, type EraId } from '../src/eras/layout';
import type { Observation, Place, Site, Thing } from '../src/eras/types';
import { Compass, dwellers } from '../src/game/compass';
import { cast, Gaze, type Visible } from '../src/game/gaze';

const eye = { x: 0, y: 1.7, z: 0 }, dir = (az: number, el: number) => dirFrom(az, el);
type Item = [thing: Thing, x: number, y: number, z: number, size: number];
/** Pianura a quota zero con un muro alto 20 m fra z=-60 e z=-70, solo per x > 5. */
const plain = (level: number | null = null, items: Item[] = [], floor = 0): Visible => {
  const height = (x: number, z: number) => (x > 5 && z < -60 && z > -70 ? 20 : floor);
  return { level, height, site: (x, z) => ({ x, z, h: height(x, z), slope: 0, field: null as unknown as HeightField }), each: (t, visit) => items.forEach(([k, ...p]) => { if (k === t) visit(...p); }) };
};
const note = (title: string, place: Place): Observation => ({ title, text: '', source: '', place });
const watch = (g: Gaze, sec: number, d: { x: number; y: number; z: number }, held = false, from = eye) => { for (let t = 0; t < sec; t += 1 / 60) g.update(1 / 60, from, d, held); return g.target?.o.title ?? null; };

describe('raggio dello sguardo', () => {
  test('guardando a terra trova il suolo alla distanza giusta', () => { const h = cast(plain(), eye, dir(0, -45), 1000); expect(h.face).toBe('suolo'); expect(h.d).toBeCloseTo(1.7 * Math.SQRT2, 1); expect(h.z).toBeCloseTo(-1.7, 1); });
  test('guardando in alto trova il cielo', () => expect(cast(plain(), eye, dir(0, 20), 8000).face).toBe('cielo'));
  test('un muro ferma lo sguardo', () => { const h = cast(plain(), { ...eye, x: 10 }, dir(0, 2), 8000); expect(h.face).toBe('suolo'); expect(h.d).toBeCloseTo(60, 0); });
  test('dall’alto l’acqua si vede prima del fondale, da sotto è uno specchio', () => {
    expect(cast(plain(0, [], -5), eye, dir(0, -30), 1000)).toMatchObject({ face: 'mare', h: -5 });
    expect(cast(plain(0, [], -5), { ...eye, y: -3 }, dir(0, 40), 1000).face).toBe('specchio');
    expect(cast(plain(0, [], -5), { ...eye, y: -3 }, dir(0, -40), 1000).face).toBe('suolo');
  });
});

describe('che cosa si sta guardando', () => {
  const crater = note('cratere', { x: 0, z: -40, r: 4, reach: 80 }), ground = note('suolo', { on: (h) => h.face === 'suolo', reach: 15 }), moon = note('luna', { sky: [90, 30], r: 1 });
  test('un luogo compare solo se lo si guarda', () => { const g = new Gaze(plain(), [crater]); expect(watch(g, 1, dir(0, -1))).toBe('cratere'); expect(watch(g, 1, dir(60, 0))).toBeNull(); });
  test('un’occhiata di passaggio non basta', () => { const g = new Gaze(plain(), [crater]); g.update(1 / 60, eye, dir(0, -1), false); expect(g.target).toBeNull(); });
  test('troppo lontano o dietro un rilievo non c’è', () => {
    expect(watch(new Gaze(plain(), [note('lontano', { x: 0, z: -90, r: 4, reach: 80 })]), 1, dir(0, -1))).toBeNull();
    const hidden = note('nascosto', { x: 10, z: -100, r: 2, reach: 200 }); expect(watch(new Gaze(plain(), [hidden]), 1, dir(0, 0), false, { ...eye, x: 10 })).toBeNull();
  });
  test('gli astri si leggono nel cielo, non attraverso il terreno né da sott’acqua', () => {
    expect(watch(new Gaze(plain(), [moon]), 1, dir(91, 29))).toBe('luna'); expect(watch(new Gaze(plain(0, [], -9), [moon]), 1, dir(90, 30), false, { ...eye, y: -4 })).toBeNull();
    expect(watch(new Gaze(plain(), [note('basso', { sky: [0, 5], r: 1 })]), 1, dir(0, 5), false, { ...eye, x: 10 })).toBeNull();
  });
  test('una cosa precisa vince sulla superficie che le sta attorno', () => { const g = new Gaze(plain(null, [['trilobite', 0, 0, -3, 0.1]]), [ground, note('trilobite', { thing: 'trilobite', reach: 6 })]); expect(watch(g, 1, dir(0, -30))).toBe('trilobite'); expect(watch(g, 1, dir(90, -30))).toBe('suolo'); });
  test('il punto segue l’animale che si muove', () => {
    const fish: Item = ['haikouichthys', 0, 1.7, -3, 0.03], g = new Gaze(plain(null, [fish]), [note('pesce', { thing: 'haikouichthys', reach: 6 })]);
    watch(g, 0.6, dir(0, 0)); for (let i = 0; i < 60; i++) { fish[1] += 0.004; watch(g, 1 / 60, dir(0, 0)); }
    expect(g.target!.p.x).toBeCloseTo(0.24, 1);
  });
  test('sulla stessa superficie il punto resta fermo finché lo si tiene d’occhio', () => { const g = new Gaze(plain(), [ground]); watch(g, 0.6, dir(0, -30)); const { x, z } = g.target!.p; watch(g, 0.6, dir(3, -30)); expect(g.target!.p).toMatchObject({ x, z }); watch(g, 0.9, dir(70, -30)); expect(g.target!.p.x).toBeGreaterThan(2); });
  test('mentre si legge l’argomento non cambia, ma voltandosi a lungo si chiude', () => {
    const g = new Gaze(plain(), [crater, ground]); watch(g, 1, dir(0, -1));
    expect(watch(g, 3, dir(20, -30), true)).toBe('cratere'); expect(watch(g, 0.5, dir(170, 0), true)).toBe('cratere'); expect(watch(g, 2, dir(170, 0), true)).toBeNull();
  });
});

const A = new URL('../public/assets/', import.meta.url).pathname, fields = {} as Record<EraId, HeightField>;
beforeAll(async () => {
  const meta = await Bun.file(`${A}terrain/heights.json`).json();
  await Promise.all(ERA_IDS.map(async (id) => {
    const f = (n: string) => Bun.file(`${A}terrain/${id}_${n}.bin`).arrayBuffer();
    fields[id] = new HeightField(decodeHeights(await f('near'), meta[id].near), decodeHeights(await f('far'), meta[id].far), new Uint8Array(await f('mask')), new Uint8Array(await f('fmask')));
  }));
});

describe.each([...ERA_IDS])('informazioni: %s', (id) => {
  const era = ERAS[id], c = era.content, level = era.sea?.level ?? null;
  const site = (x: number, z: number): Site => { const field = fields[id], [gx, gz] = field.gradient(x, z, 0.7); return { x, z, h: field.height(x, z), slope: Math.hypot(gx, gz), field }; };
  /** Punti in cui si può stare in piedi, da un luogo in fuori. */
  const stands = function* (s: { x: number; z: number }) { for (let r = 0; r < 420; r += 7) for (let a = 0; a < 6.28; a += Math.max(0.2, 9 / (r + 1))) { const p = site(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r); if (!era.blocked(p) && p.slope < 0.8) yield p; } };

  test('sono tante, diverse, e ognuna cita una fonte dell’elenco', () => {
    expect(c.observations.length).toBeGreaterThanOrEqual(10); expect(new Set(c.observations.map((o) => o.title)).size).toBe(c.observations.length);
    for (const o of c.observations) { expect(`${o.title}: ${c.sources.some((s) => s.startsWith(o.source))}`).toBe(`${o.title}: true`); expect(o.source.length).toBeGreaterThan(5); expect(o.text.length).toBeGreaterThan(80); expect(o.text.length).toBeLessThan(420); expect(o.data?.length ?? 0).toBeLessThanOrEqual(3); }
  });
  test('la bussola sa da che parte sta ognuna fin dall’arrivo', () => {
    const w: Visible = { level, site, height: (x, z) => fields[id].height(x, z), each: (t, visit) => { if (t === 'masso' || t === 'stromatolite') visit(9, 1, 9, 1); } }, { x, z, yaw } = SPAWN[id], b = new Compass(w, c.observations, dwellers(era));
    b.update(1 / 60, { x, y: w.height(x, z) + 1.7, z }, -yaw);
    for (const m of b.bearings) expect(`${m.o.title}: ${Number.isFinite(m.az) && Number.isFinite(m.el)}`).toBe(`${m.o.title}: true`);
  });
  test('ognuna si può raggiungere con lo sguardo da un punto in cui si cammina', () => {
    // Ogni ricerca riparte da dove è finita la precedente: di solito la prossima è lì vicino.
    let start: { x: number; z: number } = SPAWN[id];
    for (const o of c.observations) {
      if ('thing' in o.place) { const { thing } = o.place; expect(thing === 'masso' || (thing === 'stromatolite' ? !!era.stromatolites : dwellers(era).some((l) => l.species === thing))).toBe(true); continue; }
      let found = false;
      search: for (const s of stands(start)) {
        const from = { x: s.x, y: s.h + 1.7, z: s.z }, w: Visible = { level, site, height: (x, z) => fields[id].height(x, z), each: () => {} };
        const { place } = o, aims = 'sky' in place ? [dir(...place.sky)] : 'x' in place ? [dir((Math.atan2(place.x - s.x, -(place.z - s.z)) * 180) / Math.PI, 0), dir((Math.atan2(place.x - s.x, -(place.z - s.z)) * 180) / Math.PI, -6)] : [0, 60, 120, 180, 240, 300].flatMap((az) => [-25, -6, 0, 6, 30, 60].map((el) => dir(az, el)));
        for (const d of aims) { const g = new Gaze(w, [o]); for (let k = 0; k < 4; k++) g.update(0.11, from, d, false); if (g.target) { found = true; start = s; break search; } }
      }
      expect(`${o.title}: ${found}`).toBe(`${o.title}: true`);
    }
  });
});
