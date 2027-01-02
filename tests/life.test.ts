import { describe, expect, test } from 'bun:test';
import { roams, type Rover } from '../src/engine/fauna';
import { bearing, body, crawl, fly, mate, stroll, swim, type Land, type Sea, type Trunk } from '../src/engine/motion';
import { creature, SPECIES } from '../src/engine/species';
import { seaAt } from '../src/engine/water';
import { ERAS } from '../src/eras';
import { ERA_IDS } from '../src/eras/layout';

/** Fondale ondulato fra -5,5 e -4,5 m. */
const sea: Sea = { floor: (x, z) => -5 + 0.5 * Math.sin(x * 0.3) * Math.cos(z * 0.2), level: 0 };
const FAR = { x: 1e4, y: 0, z: 1e4 }, DT = 1 / 60;
const cruise = { speed: 0.62, range: 34, height: [1.3, 3.2], berth: 3.4, agility: 0.62, beat: 0.75 } as const;

describe('moto degli animali', () => {
  test('la rotta punta verso la meta', () => { expect(bearing({ x: 0, z: 0 }, { x: 0, z: -5 })).toBeCloseTo(0); expect(bearing({ x: 0, z: 0 }, { x: -5, z: 0 })).toBeCloseTo(Math.PI / 2); });
  test('chi striscia resta sul fondo e vicino a casa, a passo lento', () => {
    for (const seed of [0.1, 0.4, 0.8]) {
      const b = body(3, 0, 4, 0.08, seed); let gone = 0;
      for (let t = 0; t < 240; t += DT) { const { x, z } = b; crawl(b, DT, t, FAR, sea); gone += Math.hypot(b.x - x, b.z - z); expect(b.y).toBe(sea.floor(b.x, b.z)); expect(Math.hypot(b.x - 3, b.z - 4)).toBeLessThan(3); }
      expect(gone).toBeGreaterThan(1); expect(gone / 240).toBeLessThan(0.05);
    }
  });
  test('chi striscia scappa se ci si avvicina', () => {
    const b = body(0, 0, 0, 0.08, 0.3), threat = { x: 0.4, y: sea.floor(0, 0) + 1.7, z: 0.2 }, before = Math.hypot(b.x - threat.x, b.z - threat.z);
    for (let t = 0; t < 12; t += DT) crawl(b, DT, t, threat, sea);
    expect(Math.hypot(b.x - threat.x, b.z - threat.z)).toBeGreaterThan(before + 0.4);
  });
  test('chi sa chiudersi non scappa: si ferma, si appallottola e poi si riapre', () => {
    const b = body(0, 0, 0, 0.05, 0.3), threat = { x: 0.4, y: sea.floor(0, 0) + 1.7, z: 0.2 };
    for (let t = 0; t < 4; t += DT) crawl(b, DT, t, threat, sea, true);
    expect(b.effort).toBeLessThan(0.05); const { x, z } = b;
    for (let t = 4; t < 8; t += DT) crawl(b, DT, t, threat, sea, true);
    expect(Math.hypot(b.x - x, b.z - z)).toBeLessThan(0.01);
    for (let t = 8; t < 40; t += DT) crawl(b, DT, t, FAR, sea, true);
    expect(b.effort).toBeGreaterThan(0.95); expect(Math.hypot(b.x - x, b.z - z)).toBeGreaterThan(0.02);
  });
  test('un guscio lungo sei metri resta quasi orizzontale e non tocca il fondo né la superficie', () => {
    const o = { speed: 0.5, range: 40, height: [1.8, 3], berth: 4.5, agility: 0.16, beat: 0.3, tilt: 0.12 } as const, deep: Sea = { floor: (x, z) => sea.floor(x, z) - 4, level: 0 };
    for (const seed of [0.1, 0.45, 0.8]) {
      const b = body(0, -6, 0, 5.7, seed);
      for (let t = 0; t < 300; t += DT) { swim(b, DT, t, FAR, deep, o); expect(Math.abs(b.pitch)).toBeLessThan(0.14); const tip = b.y - Math.sin(Math.abs(b.pitch)) * b.size * 0.5; expect(tip).toBeGreaterThan(deep.floor(b.x, b.z)); expect(b.y).toBeLessThan(-0.5); }
    }
  });
  test('chi nuota resta fra il fondo e la superficie e non si perde', () => {
    for (const seed of [0.05, 0.35, 0.7, 0.95]) {
      const b = body(0, -3, 0, 0.9, seed);
      for (let t = 0; t < 400; t += DT) { swim(b, DT, t, FAR, sea, cruise); expect(b.y).toBeGreaterThan(sea.floor(b.x, b.z) + 0.25); expect(b.y).toBeLessThan(-0.3); expect(Math.hypot(b.x, b.z)).toBeLessThan(cruise.range + 12); }
    }
  });
  test('il predatore gira al largo da chi lo guarda', () => {
    for (const seed of [0.1, 0.5, 0.9]) for (const start of [-6, 6]) {
      const b = body(start, -3, 0, 0.9, seed), eye = { x: 0, y: -3.2, z: 0 }; b.yaw = bearing(b, eye);
      for (let t = 0; t < 120; t += DT) { swim(b, DT, t, eye, sea, cruise); expect(Math.hypot(b.x - eye.x, b.z - eye.z)).toBeGreaterThan(0.9); }
    }
  });
  test('il branco si apre intorno a chi ci cammina in mezzo, senza scatti', () => {
    const lead = body(0, -3, 0, 0.03, 0.4), a = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: -3, z: 0 }; let last: [number, number, number] | null = null;
    for (let x = -4; x < 4; x += 0.02) {
      eye.x = x; mate(lead, 7, 0, [1.5, 0.45], eye, sea, a);
      expect(Math.hypot(a.x - eye.x, a.z - eye.z, a.y - eye.y)).toBeGreaterThan(0.7);
      if (last) expect(Math.hypot(a.x - last[0], a.y - last[1], a.z - last[2])).toBeLessThan(0.2);
      last = [a.x, a.y, a.z];
    }
  });
});

describe('chi cammina e chi vola', () => {
  /** Un bosco a scacchiera storta, con una pozza in mezzo e tronchi ogni quattro metri. */
  const wood: Trunk[] = []; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const x = i * 4 + 1.3 * Math.sin(i * 5 + j * 3), z = j * 4 + 1.3 * Math.cos(i * 2 + j * 7), r = 0.2 + 0.25 * Math.abs(Math.sin(i * 3 + j)); if (Math.hypot(x, z) > 2.6 && Math.hypot(x - 9, z) > 4.5) wood.push({ x, z, r, top: i % 3 ? 14 : 3 }); }
  const near = new Map<string, Trunk[]>(); for (const c of wood) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = `${Math.floor(c.x / 2) + i},${Math.floor(c.z / 2) + j}`; near.set(k, [...(near.get(k) ?? []), c]); }
  const land: Land = { floor: (x, z) => 0.6 + 0.15 * Math.sin(x * 0.4) - 1.6 * Math.max(0, 1 - Math.hypot(x - 9, z) / 4), level: 0, trunks: (x, z) => near.get(`${Math.floor(x / 2)},${Math.floor(z / 2)}`) ?? [] };
  const beast = { speed: 0.4, range: 13, berth: 1.6, agility: 0.7, beat: 5 } as const, lizard = { speed: 0.16, range: 2.4, berth: 1.6, agility: 4, beat: 2, shy: true } as const, hawk = { speed: 4.5, range: 15, height: [1.4, 5], berth: 2.6, agility: 3, beat: 11, glide: 0.35 } as const;
  const along = (b: { x: number; z: number; yaw: number; size: number }, k: number) => ({ x: b.x - Math.sin(b.yaw) * k * b.size, z: b.z - Math.cos(b.yaw) * k * b.size });
  test('un artropode di due metri e mezzo non attraversa i tronchi, non entra in acqua e non resta fermo a girare', () => {
    for (const seed of [0.07, 0.31, 0.52, 0.76, 0.93]) {
      const b = body(0, 0.6, 0, 2.5, seed); let gone = 0, spun = 0; const seen = new Set<string>();
      for (let t = 0; t < 400; t += 1 / 30) {
        const { x, z, yaw } = b; stroll(b, 1 / 30, t, FAR, land, beast); gone += Math.hypot(b.x - x, b.z - z); spun += Math.abs(Math.atan2(Math.sin(b.yaw - yaw), Math.cos(b.yaw - yaw))); seen.add(`${Math.round(b.x / 3)},${Math.round(b.z / 3)}`);
        /* Nel primo istante può doversi liberare da un tronco; poi mai uno scatto. */ if (t > 0.5) expect(Math.hypot(b.x - x, b.z - z)).toBeLessThan(0.12);
        for (let k = -0.45; k <= 0.46; k += 0.075) { const p = along(b, k); /* La testa e il corpo restano all’asciutto; la coda, girando, può sfiorare la riva. */ if (land.floor(p.x, p.z) <= (k < 0 ? -0.2 : 0)) throw new Error(`in acqua, seme ${seed}, ${t.toFixed(0)} s`); for (const c of land.trunks(p.x, p.z)) if (Math.hypot(c.x - p.x, c.z - p.z) < c.r + 0.05) throw new Error(`dentro un tronco, seme ${seed}, ${t.toFixed(0)} s`); }
        expect(Math.hypot(b.x, b.z)).toBeLessThan(beast.range + 8);
      }
      expect(gone).toBeGreaterThan(25); expect(seen.size).toBeGreaterThan(9); expect(spun / gone).toBeLessThan(2.2);
    }
  });
  /** Chi cammina sulla terra, in tutte le epoche. */
  const walkers = ERA_IDS.flatMap((id) => ERAS[id].life ?? []).filter((p): p is Rover => roams(p) && p.habit === 'cammina'), plain: Land = { floor: () => 0.6, level: 0, trunks: () => [] };
  test.each(walkers.map((p) => [p.species, p] as const))('%s: gira solo camminando, sta fermo davvero, e ogni giro è diverso', (_, p) => {
    for (const ground of [plain, land]) for (const seed of [0.12, 0.47, 0.83]) {
      const b = body(0, 0.6, 0, p.size[1], seed), o = { ...p, depth: undefined }, seen = new Set<string>(); let walked = 0, n = 0, gone = 0;
      for (let t = 0; t < 300; t += 1 / 30) {
        const { x, z, yaw } = b; stroll(b, 1 / 30, t, FAR, ground, o); if (t < 0.5) continue;
        const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz), turned = Math.abs(Math.atan2(Math.sin(b.yaw - yaw), Math.cos(b.yaw - yaw))), mid = yaw + Math.atan2(Math.sin(b.yaw - yaw), Math.cos(b.yaw - yaw)) / 2;
        // Una curva non è mai più stretta del corpo, e non si scivola mai di lato.
        if (turned > (1.25 * d) / b.size + 1e-9) throw new Error(`${p.species}, seme ${seed}: a ${t.toFixed(1)} s gira di ${(turned * 57.3).toFixed(2)}° in ${(d * 100).toFixed(2)} cm`);
        if (Math.abs(dx * Math.cos(mid) - dz * Math.sin(mid)) > 1e-6) throw new Error(`${p.species}, seme ${seed}: a ${t.toFixed(1)} s scivola di lato`);
        n++; gone += d; if (d > 0.1 * p.speed / 30) walked++; seen.add(`${Math.floor(b.x / b.size)},${Math.floor(b.z / b.size)}`); expect(Math.hypot(b.x, b.z)).toBeLessThan(p.range + 3 * b.size);
      }
      expect(walked / n).toBeGreaterThan(0.45); if (p.rest) expect(walked / n).toBeLessThan(0.95);
      expect(gone).toBeGreaterThan(60 * p.speed); expect(seen.size).toBeGreaterThan(8);
    }
  });
  test('due animali uguali fanno giri diversi, e lo stesso non ripete il suo', () => {
    const p = walkers.find((w) => w.species === 'dimetrodon')!, run = (seed: number) => { const b = body(0, 0.6, 0, 3, seed), out: [number, number][] = []; for (let t = 0; t < 600; t += 1 / 30) { stroll(b, 1 / 30, t, FAR, plain, p); if (Math.round(t * 30) % 300 === 0) out.push([b.x, b.z]); } return out; };
    const a = run(0.2), c = run(0.7), far = (u: [number, number][], v: [number, number][]) => u.reduce((m, q, i) => m + Math.hypot(q[0] - v[i]![0], q[1] - v[i]![1]), 0) / u.length;
    expect(far(a, c)).toBeGreaterThan(3); for (const lag of [6, 12, 18, 24, 30]) expect(far(a.slice(0, 30), a.slice(lag, lag + 30))).toBeGreaterThan(3);
  });
  test('non passa sopra i piedi di chi lo guarda', () => {
    for (const seed of [0.2, 0.6]) { const b = body(0, 0.6, 3, 2.3, seed), eye = { x: 0, y: 2.2, z: 0 }; b.yaw = 0; for (let t = 0; t < 60; t += DT) { stroll(b, DT, t, eye, land, beast); expect(Math.hypot(along(b, 0.4).x, along(b, 0.4).z)).toBeGreaterThan(0.25); } }
  });
  test('un animale schivo scappa, ma resta nei dintorni e ci torna', () => {
    const b = body(0, 0.6, 0, 0.2, 0.4), eye = { x: 0.6, y: 2, z: 0.3 };
    for (let t = 0; t < 6; t += DT) stroll(b, DT, t, eye, land, lizard);
    expect(Math.hypot(b.x - eye.x, b.z - eye.z)).toBeGreaterThan(1.4);
    for (let t = 6; t < 200; t += DT) stroll(b, DT, t, FAR, land, lizard);
    expect(Math.hypot(b.x, b.z)).toBeLessThan(lizard.range + 1.5);
  });
  test('chi vola non tocca né suolo, né acqua, né tronchi, e non si perde', () => {
    for (const seed of [0.04, 0.33, 0.58, 0.81]) {
      const b = body(0, 3, 0, 0.4, seed); let still = 0, n = 0;
      for (let t = 0; t < 200; t += DT) { fly(b, DT, t, FAR, land, hawk); n++; if (b.effort < 0.3) still++; expect(b.y - Math.max(0, land.floor(b.x, b.z))).toBeGreaterThan(0.25); expect(b.y).toBeLessThan(6.5); expect(Math.hypot(b.x, b.z)).toBeLessThan(hawk.range + 9); for (const c of wood) if (c.top > b.y && Math.hypot(c.x - b.x, c.z - b.z) < c.r) throw new Error(`contro un tronco, seme ${seed}`); }
      expect(still / n).toBeGreaterThan(0.08); expect(still / n).toBeLessThan(0.7);
    }
  });
  test('chi vola non arriva mai in faccia a chi guarda, e lo fa senza scatti', () => {
    for (const seed of [0.1, 0.45, 0.7]) { const eye = { x: 1, y: 2.3, z: 0.5 }, b = body(5, 2.4, 0, 0.4, seed); b.yaw = bearing(b, eye); for (let t = 0; t < 200; t += DT) { const { x, y, z } = b; fly(b, DT, t, eye, land, hawk); expect(Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z)).toBeGreaterThan(0.55); expect(Math.hypot(b.x - x, b.y - y, b.z - z)).toBeLessThan(0.3); } }
  });
});

describe('modelli', () => {
  test.each(SPECIES)('%s: geometria sana e sempre più leggera da lontano', (id) => {
    const { lods } = creature(id), tris = lods.map((g) => g.index!.count / 3);
    for (const g of lods) for (const v of g.attributes.position!.array) if (!Number.isFinite(v)) throw new Error('coordinata non valida');
    for (let i = 1; i < tris.length; i++) expect(tris[i]!).toBeLessThan(tris[i - 1]!);
    lods[0]!.computeBoundingBox(); const s = lods[0]!.boundingBox!, size = Math.max(s.max.x - s.min.x, s.max.y - s.min.y, s.max.z - s.min.z);
    expect(size).toBeGreaterThan(0.6); expect(size).toBeLessThan(2.6);
  });
  test.each(['dimetrodon', 'eryops', 'diplocaulus', 'pareiasaurus', 'daptocephalus', 'diictodon', 'inostrancevia', 'lystrosaurus'] as const)('%s: una sola pelle chiusa, dai fianchi alle dita', (id) => {
    creature(id).lods.forEach((g, lod) => {
      const P = g.attributes.position!.array, R = g.attributes.rig!.array, I = g.index!.array, seen = new Map<string, number>(), same: number[] = [], up: number[] = [], skin = (v: number) => R[v * 4]! < 0.5;
      for (let v = 0; v < P.length / 3; v++) { const k = [0, 1, 2].map((a) => P[v * 3 + a]!.toFixed(5)).join(); if (!seen.has(k)) seen.set(k, v); same[v] = seen.get(k)!; up[v] = v; }
      const root = (v: number): number => { while (up[v] !== v) v = up[v] = up[up[v]!]!; return v; }, sides = new Set<string>(); let jump = 0;
      for (let i = 0; i < I.length; i += 3) if (skin(I[i]!)) for (let j = 0; j < 3; j++) { const a = I[i + j]!, b = I[i + ((j + 1) % 3)]!; sides.add(`${same[a]},${same[b]}`); up[root(same[a]!)] = root(same[b]!); jump = Math.max(jump, Math.abs(R[a * 4 + 1]! - R[b * 4 + 1]!)); }
      // Ogni lato ha un triangolo anche dall'altra parte: niente buchi, e niente zampe infilate nel corpo.
      let open = 0; for (const s of sides) { const [a, b] = s.split(','); if (a !== b && !sides.has(`${b},${a}`)) open++; } expect(open).toBe(0);
      const pieces = new Set<number>(); for (const s of sides) pieces.add(root(+s.split(',')[0]!)); expect(pieces.size).toBe(1);
      // Il piede segue il passo per intero, e la pelle fra il piede e il corpo cede poco a poco.
      if (lod === 0) expect(jump).toBeLessThan(0.4);
      for (let v = 0; v < P.length / 3; v++) if (skin(v) && R[v * 4 + 3]! > 0.9 && P[v * 3 + 1]! < 0.006) expect(R[v * 4 + 1]!).toBe(1);
    });
  });
  test('gli stessi abitanti ogni volta', () => { const a = creature('alga', 3).lods[0]!.attributes.position!.array, b = creature('alga', 3).lods[0]!.attributes.position!.array; expect(a).toEqual(b); });
});

describe('l’acqua del Devoniano', () => {
  const sea = ERAS.devoniano.sea!;
  test('è torbida nel fiume, limpida sulla scogliera, e si schiarisce senza salti', () => {
    const { murk } = sea; expect(seaAt(sea, 80).absorb).toEqual([...murk!.absorb]); expect(seaAt(sea, -200).absorb).toEqual([...sea.absorb]);
    let last = seaAt(sea, 40);
    for (let z = 39; z > -200; z--) { const now = seaAt(sea, z); for (const k of [0, 1, 2] as const) { expect(now.absorb[k]).toBeLessThanOrEqual(last.absorb[k] + 1e-9); expect(last.absorb[k] - now.absorb[k]).toBeLessThan(0.01); } last = now; }
  });
  test('dove non c’è torbida resta quella dell’epoca', () => { const s = ERAS.siluriano.sea!; expect(seaAt(s, 50)).toEqual(seaAt(s, -300)); });
  test('in un fiume largo 25 metri nessuno finisce a riva', () => {
    const river: Sea = { floor: (x) => 0.8 - 4.2 * Math.max(0, 1 - (Math.abs(x) / 12.5) ** 2), level: 0 };
    for (const p of ERAS.devoniano.life!) if (p.habit === 'nuota' && (p.species === 'hyneria' || p.species === 'turrisaspis')) for (const seed of [0.15, 0.5, 0.85]) {
      const b = body(0, 0, p.size[1], seed > 0.4 ? 1 : -1, seed); b.y = -1.5;
      for (let t = 0; t < 300; t += 1 / 30) { swim(b, 1 / 30, t, FAR, river, p); if (b.y - river.floor(b.x, b.z) < 0.02 || b.y > -0.05) throw new Error(`${p.species} a riva: x ${b.x.toFixed(1)} dopo ${t.toFixed(0)} s, quota ${b.y.toFixed(2)}`); }
    }
  });
});
