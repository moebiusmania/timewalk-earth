import { describe, expect, test } from 'bun:test';
import { ERAS } from '../src/eras';
import { ERA_IDS, fordZ, LAST_WOOD, MOUTH, SPAWN } from '../src/eras/layout';
import { SLACK, Threshold, type Crossing } from '../src/game/crossing';

const LINE = 6, C: Crossing = { line: () => LINE, ages: [365, 380], back: { title: 'a', text: 'b' }, forth: { title: 'c', text: 'd' } };
const DT = 1 / 60;
const wait = (t: Threshold, z: number, sec: number) => { const out: string[] = []; for (let s = 0; s < sec; s += DT) { const e = t.update(DT, 0, z); if (e) out.push(e.way); } return out; };

describe('soglia del tempo', () => {
  test('scatta una volta per verso, e finché non si torna non scatta più', () => {
    const t = new Threshold([C], 0, 40);
    expect(wait(t, 40, 1)).toEqual([]);
    expect(wait(t, -10, 8)).toEqual(['back']); expect(wait(t, -60, 3)).toEqual([]);
    expect(wait(t, 30, 8)).toEqual(['forth']); expect(wait(t, 30, 2)).toEqual([]);
  });
  test('chi esita sulla linea non la fa scattare di continuo', () => {
    const t = new Threshold([C], 0, 40); let n = 0;
    for (let s = 0; s < 30; s += DT) if (t.update(DT, 0, LINE + Math.sin(s * 3) * SLACK * 0.95)) n++;
    expect(n).toBe(0); expect(t.warp).toBe(0); expect(t.age).toBe(365);
  });
  test('l’età va da un’epoca all’altra senza uscirne e arriva esatta', () => {
    const t = new Threshold([C], 0, 40); expect(t.age).toBe(365); let last = 365;
    for (let s = 0; s < 8; s += DT) { t.update(DT, 0, -20); expect(t.age).toBeGreaterThanOrEqual(last); last = t.age; }
    expect(t.age).toBe(380);
    wait(t, 40, 8); expect(t.age).toBe(365);
  });
  test('la distorsione nasce e muore a zero, senza scatti neppure a pochi fotogrammi al secondo', () => {
    for (const dt of [1 / 144, 1 / 20]) {
      const t = new Threshold([C], 0, 40); let last = 0, top = 0;
      for (let s = 0; s < 8; s += dt) { t.update(dt, 0, -20); expect(Math.abs(t.warp - last)).toBeLessThan(0.1); last = t.warp; top = Math.max(top, last); }
      expect(top).toBeGreaterThan(0.95); expect(t.warp).toBe(0); expect(Math.abs(t.flow)).toBeLessThan(0.01);
    }
  });
  test('tornando indietro a metà il tempo si inverte senza salti', () => {
    const t = new Threshold([C], 0, 40); wait(t, -10, 1.6);
    let { warp, age, flow } = t; expect(warp).toBeGreaterThan(0.5); expect(flow).toBeLessThan(-0.5);
    for (let s = 0; s < 8; s += DT) { t.update(DT, 0, 20); expect(Math.abs(t.warp - warp)).toBeLessThan(0.1); expect(Math.abs(t.age - age)).toBeLessThan(0.6); expect(Math.abs(t.flow - flow)).toBeLessThan(0.2); ({ warp, age, flow } = t); }
    expect(t.age).toBe(365); expect(t.warp).toBe(0);
  });
  test('dove il lato lontano è più recente, attraversando si va avanti nel tempo', () => {
    const t = new Threshold([{ ...C, ages: [255, 252] }], 0, 40); expect(t.beyond).toBe(0);
    expect(wait(t, -10, 1.6)).toEqual(['forth']); expect(t.flow).toBeGreaterThan(0.5); expect(t.beyond).toBeGreaterThan(0.2); wait(t, -10, 6); expect(t.age).toBe(252); expect(t.beyond).toBe(1);
    expect(wait(t, 40, 1.6)).toEqual(['back']); expect(t.flow).toBeLessThan(-0.5); wait(t, 40, 6); expect(t.age).toBe(255); expect(t.beyond).toBe(0);
  });
  test('chi arriva già sul lato del mare ci si trova, senza attraversare nulla', () => { const t = new Threshold([C], 0, -30); expect(t.age).toBe(380); expect(wait(t, -30, 2)).toEqual([]); });

  const TWO: Crossing[] = [{ line: (x) => 50 + x, ages: [275, 253], back: { title: 'a', text: 'b' }, forth: { title: 'c', text: 'd' } }, { ...C, ages: [253, 252] }];
  test('due soglie in fila si passano una alla volta, ciascuna con il suo testo, all’andata e al ritorno', () => {
    const t = new Threshold(TWO, 0, 90), walk = (z: number) => { const out: string[] = []; let top = 0; for (let s = 0; s < 6; s += DT) { const e = t.update(DT, 0, z); if (e) out.push(e.passage.title); top = Math.max(top, t.warp); } return { out, top }; };
    expect(t.age).toBe(275);
    for (const [z, title, age, beyond] of [[30, TWO[0]!.forth, 253, 1], [-10, TWO[1]!.forth, 252, 2], [30, TWO[1]!.back, 253, 1], [90, TWO[0]!.back, 275, 0]] as const) {
      const { out, top } = walk(z); expect(out).toEqual([title.title]); expect(top).toBeGreaterThan(0.95); expect(t.warp).toBe(0); expect(t.age).toBe(age); expect(t.beyond).toBe(beyond);
    }
  });
  test('la linea può piegare: conta dov’è nel punto in cui si passa', () => {
    const t = new Threshold(TWO, -20, 40); expect(t.age).toBe(275); expect(t.update(DT, -20, 31)).toBeNull(); expect(t.update(DT, -20, 26)?.way).toBe('forth');
    expect(new Threshold(TWO, 20, 40).age).toBe(253);
  });
  test('chi corre oltre la seconda prima che la prima sia finita arriva senza salti', () => {
    const t = new Threshold(TWO, 0, 90); wait(t, 30, 1); let { age, warp } = t;
    for (let s = 0; s < 12; s += DT) { t.update(DT, 0, -10); expect(t.age).toBeLessThanOrEqual(age); expect(Math.abs(t.age - age)).toBeLessThan(0.6); expect(Math.abs(t.warp - warp)).toBeLessThan(0.1); ({ age, warp } = t); }
    expect(t.age).toBe(252); expect(t.warp).toBe(0);
  });
});

describe('le epoche che ne hanno', () => {
  const eras = ERA_IDS.map((id) => ERAS[id]).filter((e) => e.crossings), all = eras.flatMap((e) => e.crossings!.map((c) => ({ e, c })));
  test('il Devoniano alla foce; il Permiano al guado, lungo le anse del fiume, e in fondo al bosco', () => {
    expect(eras.map((e) => [e.id, e.crossings!.length])).toEqual([['devoniano', 1], ['permiano', 2]]);
    const [ford, wood] = ERAS.permiano.crossings!;
    for (let x = -120; x <= 120; x += 8) { expect(ERAS.devoniano.crossings![0]!.line(x)).toBe(MOUTH); expect(ford!.line(x)).toBe(fordZ(x)); expect(wood!.line(x)).toBe(LAST_WOOD); }
  });
  test('sono in ordine dalla partenza, lontane fra loro, e l’età di arrivo dell’una è quella di partenza dell’altra', () => {
    for (const e of eras) { const { x: sx, z: sz } = SPAWN[e.id], cs = e.crossings!; expect(sz).toBeGreaterThan(cs[0]!.line(sx) + SLACK); cs.slice(1).forEach((c, i) => { expect(c.ages[0]).toBe(cs[i]!.ages[1]); for (let x = -900; x <= 900; x += 5) expect(cs[i]!.line(x) - c.line(x)).toBeGreaterThan(40); }); }
  });
  test('solo il Devoniano porta indietro', () => { for (const { e, c } of all) expect(Math.sign(c.ages[1] - c.ages[0])).toBe(e.id === 'devoniano' ? 1 : -1); });
  test('i due testi sono brevi e diversi, e dove c’è stata un’estinzione la dicono', () => { for (const { e, c } of all) { const { back, forth } = c; expect(back.text).not.toBe(forth.text); for (const p of [back, forth]) { expect(p.title.length).toBeGreaterThan(5); expect(p.text.split(' ').length).toBeLessThan(60); if (c !== ERAS.permiano.crossings![0]) expect(`${e.id}: ${p.text}`).toMatch(/estinzion/); } } });
  test('al guado i testi dicono i due luoghi e le due età', () => { const { back, forth, ages } = ERAS.permiano.crossings![0]!; expect(ages).toEqual([275, 253]); expect(forth.text).toContain('253'); expect(forth.text).toContain('Karoo'); expect(back.text).toContain('275'); expect(back.text).toContain('Texas'); });
  test('ogni specie sta tutta da una parte di ogni soglia', () => {
    for (const { e, c } of all) for (const l of e.life ?? []) if ('homes' in l) for (const h of l.homes) {
      const past = (k: { x: number; z: number }) => k.z - c.line(k.x), sides = e.life!.filter((m) => m.species === l.species).flatMap((m) => ('homes' in m ? m.homes : [])).map((k) => Math.sign(past(k)));
      expect(new Set(sides).size).toBe(1); expect(Math.abs(past(h))).toBeGreaterThan(l.range + (l.members > 1 && l.habit === 'cammina' ? l.spread[0] : 0) + 2);
    }
  });
});
