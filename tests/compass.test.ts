import { describe, expect, test } from 'bun:test';
import type { HeightField } from '../src/engine/heightfield';
import type { Observation, Place, Thing } from '../src/eras/types';
import { Compass, turn } from '../src/game/compass';
import type { Visible } from '../src/game/gaze';

const deg = 180 / Math.PI, eye = { x: 0, y: 1.7, z: 0 };
type Item = [thing: Thing, x: number, y: number, z: number, size: number];
const flat = (items: Item[] = [], level: number | null = null, height: (x: number, z: number) => number = () => 0): Visible => ({ level, height, site: (x, z) => ({ x, z, h: height(x, z), slope: 0, field: null as unknown as HeightField }), each: (t, visit) => items.forEach(([k, ...p]) => { if (k === t) visit(...p); }) });
const note = (place: Place): Observation => ({ title: '', text: '', source: '', place });
const run = (c: Compass, from = eye, heading = 0, sec = 2) => { for (let t = 0; t < sec; t += 1 / 60) c.update(1 / 60, from, heading); return c.bearings[0]!; };

describe('bussola', () => {
  test('ci si gira sempre dal lato più corto', () => { expect(turn(3.5)).toBeCloseTo(3.5 - 2 * Math.PI); expect(turn(-3.5)).toBeCloseTo(2 * Math.PI - 3.5); expect(turn(1)).toBe(1); });
  test('un luogo sta nella sua direzione, da qualunque parte si guardi', () => {
    for (const [x, z, az] of [[0, -50, 0], [50, 0, 90], [-50, 0, -90], [50, 50, 135]] as const) for (const heading of [0, 2, -3]) expect(run(new Compass(flat(), [note({ x, z, r: 1, reach: 9 })]), eye, heading).az * deg).toBeCloseTo(az, 5);
  });
  test('gli astri restano dove sono anche camminando', () => { const c = new Compass(flat(), [note({ sky: [-58, 30], r: 1 })]); run(c); const b = run(c, { x: 700, y: 9, z: -400 }); expect(b.az * deg).toBeCloseTo(-58, 1); expect(b.el * deg).toBeCloseTo(30, 1); });
  test('di una superficie indica il pezzo più vicino', () => { const c = new Compass(flat(), [note({ on: (h) => h.face === 'suolo' && h.x > 100 })]); for (const [x, z] of [[0, 0], [60, -300]] as const) expect(Math.abs(run(c, { x, y: 1.7, z }).az * deg - 90)).toBeLessThan(12); });
  test('ciò che si ha attorno compare davanti, resta lì se ci si gira e ricompare davanti proseguendo', () => {
    const c = new Compass(flat(), [note({ on: (h) => h.face === 'suolo' })]);
    const first = run(c, eye, 0).az; expect(Math.abs(first)).toBeLessThan(0.9); expect(run(c, eye, 3).az).toBeCloseTo(first, 3);
    expect(Math.abs(run(c, { x: 0, y: 1.7, z: -60 }, 0).az)).toBeLessThan(0.9);
  });
  test('il cielo sopra la testa sta in alto, dalla parte verso cui si guarda', () => { const b = run(new Compass(flat(), [note({ on: (h) => h.face === 'cielo' && h.dir.y > 0.62 })]), eye, 1); expect(b.az).toBeCloseTo(1, 1); expect(b.el * deg).toBeCloseTo(40, 1); });
  test('sott’acqua: il fondale si indica dove è abbastanza profondo', () => { const c = new Compass(flat([], 0, (_, z) => z / 20), [note({ on: (h) => h.face === 'specchio' })]); const b = run(c, { x: 0, y: 1.7, z: 0 }); expect(Math.abs(b.az * deg)).toBeLessThan(10); expect(Math.tan(b.el) * -40).toBeGreaterThan(1.4); });
  test('un animale lontano si cerca dove vive, vicino lo si segue', () => {
    const fish: Item = ['isoxys', 0, 1, 20, 0.03], items: Item[] = [], home = { species: 'isoxys', habit: 'nuota', homes: [{ x: 90, z: 0 }], height: [1, 2] } as never;
    const c = new Compass(flat(items), [note({ thing: 'isoxys', reach: 7 })], [home]); expect(run(c).az * deg).toBeCloseTo(90, 1);
    items.push(fish); expect(Math.abs(run(c).az * deg)).toBeCloseTo(180, 1);
    for (let i = 0; i < 600; i++) { fish[1] += 0.01; c.update(1 / 60, eye, 0); } expect(c.bearings[0]!.az * deg).toBeCloseTo(163, -1);
  });
  test('fra due animali non salta avanti e indietro', () => {
    const items: Item[] = [['trilobite', 5, 0, -5, 0.1], ['trilobite', -5, 0, -5.2, 0.1]], c = new Compass(flat(items), [note({ thing: 'trilobite', reach: 6 })]), side = Math.sign(run(c).az);
    for (let i = 0; i < 20; i++) expect(Math.sign(run(c, { x: i % 2 ? 1.5 : -1.5, y: 1.7, z: 0 }, 0, 0.3).az)).toBe(side);
  });
  test('a richiesta lascia ciò che si ha sotto i piedi per ciò che si ha davanti', () => {
    const o = note({ on: (h) => h.face === 'suolo' }), c = new Compass(flat(), [o]);
    run(c); const first = { ...c.goals[0]! }, me = { x: first.x, y: 1.7, z: first.z }; run(c, me); expect(c.goals[0]).toEqual(first);
    c.renew(o); const g = c.goals[0]!; expect(Math.hypot(g.x - me.x, g.z - me.z)).toBeGreaterThan(3); expect(g.z).toBeLessThan(me.z); run(c, me); expect(c.goals[0]).toEqual(g);
  });
  test('di ciò che non si trova non indica nulla', () => expect(run(new Compass(flat(), [note({ thing: 'choia', reach: 5 })])).az).toBeNaN());
});
