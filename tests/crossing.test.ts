import { describe, expect, test } from 'bun:test';
import { ERAS } from '../src/eras';
import { ERA_IDS, LAST_WOOD, MOUTH, SPAWN } from '../src/eras/layout';
import { SLACK, Threshold, type Crossing } from '../src/game/crossing';

const C: Crossing = { z: 6, ages: [365, 380], back: { title: 'a', text: 'b' }, forth: { title: 'c', text: 'd' } };
const DT = 1 / 60;
const wait = (t: Threshold, z: number, sec: number) => { const out: string[] = []; for (let s = 0; s < sec; s += DT) { const e = t.update(DT, z); if (e) out.push(e); } return out; };

describe('soglia del tempo', () => {
  test('scatta una volta per verso, e finché non si torna non scatta più', () => {
    const t = new Threshold(C, 40);
    expect(wait(t, 40, 1)).toEqual([]);
    expect(wait(t, -10, 8)).toEqual(['back']); expect(wait(t, -60, 3)).toEqual([]);
    expect(wait(t, 30, 8)).toEqual(['forth']); expect(wait(t, 30, 2)).toEqual([]);
  });
  test('chi esita sulla linea non la fa scattare di continuo', () => {
    const t = new Threshold(C, 40); let n = 0;
    for (let s = 0; s < 30; s += DT) if (t.update(DT, C.z + Math.sin(s * 3) * SLACK * 0.95)) n++;
    expect(n).toBe(0); expect(t.warp).toBe(0); expect(t.age).toBe(365);
  });
  test('l’età va da un’epoca all’altra senza uscirne e arriva esatta', () => {
    const t = new Threshold(C, 40); expect(t.age).toBe(365); let last = 365;
    for (let s = 0; s < 8; s += DT) { t.update(DT, -20); expect(t.age).toBeGreaterThanOrEqual(last); last = t.age; }
    expect(t.age).toBe(380);
    wait(t, 40, 8); expect(t.age).toBe(365);
  });
  test('la distorsione nasce e muore a zero, senza scatti neppure a pochi fotogrammi al secondo', () => {
    for (const dt of [1 / 144, 1 / 20]) {
      const t = new Threshold(C, 40); let last = 0, top = 0;
      for (let s = 0; s < 8; s += dt) { t.update(dt, -20); expect(Math.abs(t.warp - last)).toBeLessThan(0.1); last = t.warp; top = Math.max(top, last); }
      expect(top).toBeGreaterThan(0.95); expect(t.warp).toBe(0); expect(Math.abs(t.flow)).toBeLessThan(0.01);
    }
  });
  test('tornando indietro a metà il tempo si inverte senza salti', () => {
    const t = new Threshold(C, 40); wait(t, -10, 1.6);
    let { warp, age, flow } = t; expect(warp).toBeGreaterThan(0.5); expect(flow).toBeLessThan(-0.5);
    for (let s = 0; s < 8; s += DT) { t.update(DT, 20); expect(Math.abs(t.warp - warp)).toBeLessThan(0.1); expect(Math.abs(t.age - age)).toBeLessThan(0.6); expect(Math.abs(t.flow - flow)).toBeLessThan(0.2); ({ warp, age, flow } = t); }
    expect(t.age).toBe(365); expect(t.warp).toBe(0);
  });
  test('dove il lato lontano è più recente, attraversando si va avanti nel tempo', () => {
    const t = new Threshold({ ...C, ages: [255, 252] }, 40); expect(t.beyond).toBe(0);
    expect(wait(t, -10, 1.6)).toEqual(['forth']); expect(t.flow).toBeGreaterThan(0.5); expect(t.beyond).toBeGreaterThan(0.2); wait(t, -10, 6); expect(t.age).toBe(252); expect(t.beyond).toBe(1);
    expect(wait(t, 40, 1.6)).toEqual(['back']); expect(t.flow).toBeLessThan(-0.5); wait(t, 40, 6); expect(t.age).toBe(255); expect(t.beyond).toBe(0);
  });
  test('chi arriva già sul lato del mare ci si trova, senza attraversare nulla', () => { const t = new Threshold(C, -30); expect(t.age).toBe(380); expect(wait(t, -30, 2)).toEqual([]); });
});

describe('le epoche che ne hanno una', () => {
  const eras = ERA_IDS.map((id) => ERAS[id]).filter((e) => e.crossing);
  test('il Devoniano alla foce, il Permiano in fondo al bosco', () => { expect(eras.map((e) => [e.id, e.crossing!.z])).toEqual([['devoniano', MOUTH], ['permiano', LAST_WOOD]]); for (const e of eras) expect(SPAWN[e.id].z).toBeGreaterThan(e.crossing!.z + SLACK); });
  test('solo il Devoniano porta indietro', () => { expect(eras.map((e) => Math.sign(e.crossing!.ages[1] - e.crossing!.ages[0]))).toEqual([1, -1]); });
  test('i due testi sono brevi, diversi e dicono l’estinzione', () => { for (const e of eras) { const { back, forth } = e.crossing!; expect(back.text).not.toBe(forth.text); for (const p of [back, forth]) { expect(p.title.length).toBeGreaterThan(5); expect(p.text.split(' ').length).toBeLessThan(60); expect(p.text).toMatch(/estinzion/); } } });
  test('ogni specie sta tutta da una parte della soglia', () => {
    for (const e of eras) for (const l of e.life ?? []) if ('homes' in l) for (const h of l.homes) {
      const sides = e.life!.filter((m) => m.species === l.species).flatMap((m) => ('homes' in m ? m.homes : [])).map((k) => Math.sign(k.z - e.crossing!.z));
      expect(new Set(sides).size).toBe(1); expect(Math.abs(h.z - e.crossing!.z)).toBeGreaterThan(l.range + (l.members > 1 && l.habit === 'cammina' ? l.spread[0] : 0) + 2);
    }
  });
});
