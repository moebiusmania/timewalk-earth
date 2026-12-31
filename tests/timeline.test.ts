import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { ERAS } from '../src/eras';
import { ERA_IDS } from '../src/eras/layout';
import { lookAt, turn } from '../src/eras/looks';
import { AGE, ageAt, CHAPTERS, chapterOf, indexOf, inkOn, isOpen, luminance, MAP_AGES, STOPS, stopAtAge, stopOf, TODAY, widthOf } from '../src/eras/timeline';
import { damp, Orbit } from '../src/game/orbit';
import { number } from '../src/ui/dom';

const A = new URL('../public/assets/', import.meta.url).pathname;

describe('linea del tempo', () => {
  test('le tappe coprono tutta la storia della Terra senza buchi né sovrapposizioni', () => {
    expect(STOPS[0]!.from).toBe(AGE); expect(STOPS.at(-1)!.to).toBe(0);
    for (let i = 1; i < STOPS.length; i++) expect(STOPS[i]!.from).toBe(STOPS[i - 1]!.to);
  });
  test('ogni tappa sta in un solo capitolo e il suo momento nel suo intervallo', () => {
    for (const s of STOPS) { expect(chapterOf(s)).toBeDefined(); expect(s.moment).toBeLessThan(s.from); expect(s.moment).toBeGreaterThan(s.to); }
    for (let i = 1; i < CHAPTERS.length; i++) expect(CHAPTERS[i]!.from).toBe(CHAPTERS[i - 1]!.to);
  });
  test('le suddivisioni partono dall’inizio della tappa e scendono verso oggi', () => {
    for (const s of STOPS) if (s.parts) { expect(s.parts[0]![1]).toBe(s.from); for (let i = 1; i < s.parts.length; i++) expect(s.parts[i]![1]).toBeLessThan(s.parts[i - 1]![1]); expect(s.parts.at(-1)![1]).toBeGreaterThan(s.to); }
  });
  test('si entra solo dove c’è una scena, e l’età dichiarata è quella della scena', () => {
    expect(STOPS.filter((s) => isOpen(s.id)).map((s) => s.id)).toEqual([...ERA_IDS]);
    for (const id of ERA_IDS) { expect(ERAS[id].content.moment).toStartWith(number(stopOf(id).moment)); expect(ERAS[id].content.eon).toBe(stopOf(id).name); }
  });
  test('l’età scende sempre andando verso oggi', () => {
    expect(ageAt(0)).toBe(STOPS[0]!.moment); expect(ageAt(TODAY)).toBe(0);
    for (let p = 0.05; p <= TODAY; p += 0.05) expect(ageAt(p)).toBeLessThan(ageAt(p - 0.05));
    STOPS.forEach((s, i) => expect(ageAt(i)).toBe(s.moment));
  });
  test('ogni età trova la sua tappa', () => { for (const s of STOPS) { expect(stopAtAge(s.moment)).toBe(s); expect(stopAtAge(s.from)).toBe(s); } expect(stopAtAge(0).id).toBe('quaternario'); });
  test('la larghezza del nome resta nell’asse del carattere', () => { for (const s of STOPS) { expect(widthOf(s)).toBeGreaterThanOrEqual(62); expect(widthOf(s)).toBeLessThanOrEqual(125); } expect(widthOf(stopOf('cretaceo'))).toBe(125); });
  test('numeri all’italiana', () => { expect(number(4600)).toBe('4.600'); expect(number(2.6)).toBe('2,6'); });
  test('mappe e rocce presenti per ogni tappa', () => {
    for (const a of MAP_AGES) expect(existsSync(`${A}planet/${a}.webp`)).toBe(true);
    for (const n of ['clouds', 'lights', 'moon']) expect(existsSync(`${A}planet/${n}.webp`)).toBe(true);
    for (const s of STOPS) expect(existsSync(`${A}menu/carota_${s.id}.jpg`)).toBe(true);
    // Il pianeta sta fermo su una mappa vera, mai a metà fra due.
    for (const s of STOPS) if (s.moment >= 1 && s.moment <= 1000) expect(MAP_AGES).toContain(s.moment);
  });
});

describe('aspetto del pianeta', () => {
  test('è definito e continuo in ogni punto', () => {
    // La longitudine è un angolo: -85° e 275° sono lo stesso punto.
    const flat = (p: number) => { const { lon, ...rest } = lookAt(p); return Object.values(rest).flat() as number[]; };
    for (let p = 0; p <= TODAY - 0.2; p += 0.01) { const a = flat(p), b = flat(p + 0.001); a.forEach((v, i) => { expect(Number.isFinite(v)).toBe(true); expect(Math.abs(v - b[i]!)).toBeLessThan(1.5); }); expect(Math.abs(turn(lookAt(p).lon, lookAt(p + 0.001).lon))).toBeLessThan(1.5); }
  });
  test('gira sempre per la via più breve', () => { expect(turn(170, -170)).toBe(20); expect(turn(-170, 170)).toBe(-20); expect(turn(0, 360)).toBe(0); });
  test('le città esistono solo oggi', () => { expect(lookAt(TODAY).lights).toBe(1); STOPS.forEach((_, i) => expect(lookAt(i).lights).toBe(0)); });
});

describe('regia', () => {
  const run = (o: Orbit, sec: number, dt = 1 / 60, each: () => void = () => {}) => { for (let t = 0; t < sec; t += dt) { o.update(dt); each(); } };
  const arrived = (id: Parameters<typeof indexOf>[0]) => { const o = new Orbit(); o.rise(indexOf(id)); run(o, 3); return o; };
  test('lo smorzamento non dipende dalla frequenza dei fotogrammi e non supera la meta', () => {
    const go = (dt: number) => { let x = 0, v = 0, top = 0; for (let t = 0; t < 1.5; t += dt) { [x, v] = damp(x, v, 1, 0.42, 3, dt); top = Math.max(top, x); } return [x, top] as const; };
    expect(go(1 / 144)[0]).toBeCloseTo(go(1 / 30)[0], 1); expect(go(1 / 60)[1]).toBeLessThan(1.001);
  });
  test('prima di partire si resta fermi a oggi', () => { const o = new Orbit(); run(o, 5); expect(o.p).toBe(TODAY); });
  test('il viaggio iniziale attraversa tutta la storia senza tornare indietro', () => {
    const o = new Orbit(), seen = new Set<string>(); let last = 0;
    o.start(0); run(o, 11, 1 / 60, () => { seen.add(stopAtAge(o.age).id); expect(o.age).toBeGreaterThanOrEqual(last - 1e-6); last = o.age; });
    expect(seen.size).toBe(STOPS.length); expect(o.arrived).toBe(true);
  });
  test('si può saltare', () => { const o = new Orbit(); o.start(0); run(o, 0.5); o.skip(); run(o, 3); expect(o.arrived).toBe(true); });
  test('cambiare meta a metà strada porta all’ultima scelta', () => { const o = arrived('adeano'); o.go(9); run(o, 0.6); o.go(1); run(o, 5); expect(o.p).toBeCloseTo(1, 2); });
  test('il tuffo scende sempre e avvisa quando arriva', async () => {
    const o = arrived('archeano'); let km = o.altitude, landed = false;
    void o.dive().then(() => { landed = true; });
    run(o, 2.6, 1 / 60, () => { expect(o.altitude).toBeLessThanOrEqual(km + 1e-6); km = o.altitude; });
    await Promise.resolve();
    expect(landed).toBe(true); expect(km).toBeLessThan(100);
  });
  test('con meno animazioni si arriva subito', () => { const o = new Orbit(true); o.start(0); o.update(1 / 60); expect(o.p).toBe(0); expect(o.arrived).toBe(true); });
});

test('il pulsante si legge sul colore di ogni tappa', () => {
  const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };
  expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
  for (const s of STOPS) expect(contrast(s.color, inkOn(s.color))).toBeGreaterThan(2.9);
  // Il verde del Siluriano è chiaro; quello del Cambriano regge ancora il bianco.
  expect(inkOn(stopOf('siluriano').color)).toBe('#000000'); expect(inkOn(stopOf('cambriano').color)).toBe('#ffffff');
});
