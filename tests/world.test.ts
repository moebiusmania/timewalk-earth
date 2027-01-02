import { beforeAll, describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { Fauna } from '../src/engine/fauna';
import { HeightField, decodeHeights } from '../src/engine/heightfield';
import { ERAS } from '../src/eras';
import { body, fly, stroll } from '../src/engine/motion';
import { mulberry } from '../src/engine/props';
import { sow } from '../src/engine/stand';
import { DEVON_REEFS, DRIED, ERA_IDS, fordZ, GLADE, HOT_SPRINGS, LAST_POOL, LAST_WOOD, LAVA_LAKE, MEADOW, MERE, MOUTH, RED_PONDS, riverX, SPAWN, STRAND, STUMPS, WALK_RADIUS, type EraId } from '../src/eras/layout';
import type { Site } from '../src/eras/types';
import { Player, type Walkable } from '../src/game/player';
import { Paths } from '../src/game/route';
import { sanitize } from '../src/game/settings';

const A = new URL('../public/assets/', import.meta.url).pathname;
const fields = {} as Record<EraId, HeightField>;
beforeAll(async () => {
  const meta = await Bun.file(`${A}terrain/heights.json`).json();
  await Promise.all(ERA_IDS.map(async (id) => {
    const f = (n: string) => Bun.file(`${A}terrain/${id}_${n}.bin`).arrayBuffer();
    fields[id] = new HeightField(decodeHeights(await f('near'), meta[id].near), decodeHeights(await f('far'), meta[id].far), new Uint8Array(await f('mask')), new Uint8Array(await f('fmask')));
  }));
});
const site = (id: EraId, x: number, z: number): Site => { const field = fields[id], [gx, gz] = field.gradient(x, z, 0.7); return { x, z, h: field.height(x, z), slope: Math.hypot(gx, gz), field }; };
const world = (id: EraId, colliders: { x: number; z: number; r: number; top: number }[] = []): Walkable => ({ era: ERAS[id], site: (x, z) => site(id, x, z), collidersAt: () => colliders });
const walk = (p: Player, sec: number, over: Partial<{ move: [number, number]; run: boolean; rise: number }> = {}, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) p.update(dt, { move: [0, 1], look: [0, 0], run: false, zoom: 0, rise: 0, takeJump: () => false, ...over }, sanitize(null)); };

describe.each([...ERA_IDS])('%s', (id) => {
  test('si parte da terreno libero e quasi piano', () => { const s = SPAWN[id], p = site(id, s.x, s.z); expect(ERAS[id].blocked(p)).toBe(false); expect(p.slope).toBeLessThan(0.7); });
  test('campo vicino e lontano combaciano al bordo', () => {
    let worst = 0;
    for (let a = 0; a < 6.28; a += 0.05) { const x = Math.cos(a), z = Math.sin(a), k = 1024 / Math.max(Math.abs(x), Math.abs(z)); worst = Math.max(worst, Math.abs(fields[id].height(x * k * 0.995, z * k * 0.995) - fields[id].height(x * k * 1.005, z * k * 1.005)) - 9); }
    expect(worst).toBeLessThan(9);
  });
  test('camminando non si entra mai in lava o acqua profonda, né si esce dall’area', () => {
    for (let k = 0; k < 8; k++) {
      const p = new Player(world(id));
      p.yaw = (k / 8) * Math.PI * 2;
      for (let i = 0; i < 12; i++) { walk(p, 12, { run: true }, 1 / 30); p.yaw += 0.35; expect(ERAS[id].blocked(site(id, p.x, p.z))).toBe(false); expect(Math.hypot(p.x, p.z)).toBeLessThan(WALK_RADIUS + 1); expect(Number.isFinite(p.y)).toBe(true); }
    }
  });
  test('contenuti completi e file presenti', () => {
    const c = ERAS[id].content;
    for (const t of [c.eon, c.span, c.moment, c.scene, c.intro, c.licence]) expect(t.length).toBeGreaterThan(5 - 1);
    expect(c.facts.length).toBeGreaterThan(4); expect(c.sources.length).toBeGreaterThan(2);
    for (const l of ERAS[id].layers) for (const k of ['a', 'n', 'h']) expect(existsSync(`${A}layers/${l}_${k}.jpg`)).toBe(true);
    for (const m of [...ERAS[id].rocks.models, ...ERAS[id].rocks.pebbles.models]) expect(existsSync(`${A}rocks/${m}.glb`)).toBe(true);
    for (const m of [id, `carota_${id}`]) expect(existsSync(`${A}menu/${m}.jpg`)).toBe(true);
  });
});

describe('camminata', () => {
  test('si corre più svelti di quanto si cammini', () => { const a = new Player(world('proterozoico')), b = new Player(world('proterozoico')), s = SPAWN.proterozoico; walk(a, 4); walk(b, 4, { run: true }); const d = (p: Player) => Math.hypot(p.x - s.x, p.z - s.z); expect(d(a)).toBeGreaterThan(8); expect(d(b)).toBeGreaterThan(d(a) * 1.6); });
  test('la distanza percorsa non dipende dalla frequenza dei fotogrammi', () => { const a = new Player(world('proterozoico')), b = new Player(world('proterozoico')); walk(a, 3, {}, 1 / 144); walk(b, 3, {}, 1 / 30); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.35); });
  test('una roccia ferma il passo', () => { const s = SPAWN.proterozoico, c = { x: s.x, z: s.z - 6, r: 1.5, top: 1e3 }, p = new Player(world('proterozoico', [c])); p.yaw = 0; walk(p, 5); expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(1.8); });
  test('si salta e si torna a terra', () => { const p = new Player(world('proterozoico')), y0 = p.y; let jump = true, top = 0; for (let i = 0; i < 120; i++) { p.update(1 / 60, { move: [0, 0], look: [0, 0], run: false, zoom: 0, rise: 0, takeJump: () => { const j = jump; jump = false; return j; } }, sanitize(null)); top = Math.max(top, p.y - y0); } expect(top).toBeGreaterThan(0.6); expect(p.y).toBeCloseTo(y0, 1); });
  test('nel Cambriano si scende dalla riva al fondale camminando', () => {
    const p = new Player(world('cambriano')), depth = () => -p.y - 1.7; p.yaw = 0; let t = 0;
    while (depth() < 0.3 && t < 90) { walk(p, 1); t++; }
    expect(t).toBeLessThan(60); walk(p, 40); expect(depth()).toBeGreaterThan(2);
  });
  test('nell’Ordoviciano si cammina dalla riva fino al prato di gigli di mare', () => {
    const p = new Player(world('ordoviciano')); p.yaw = 0; let t = 0;
    while (p.y > -5 && t < 200) { walk(p, 1); t++; }
    expect(t).toBeLessThan(150); let garden = 0; for (let a = 0; a < 6.28; a += 0.2) for (let r = 0; r < 25; r += 2) garden = Math.max(garden, fields.ordoviciano.maskAt(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 1)); expect(garden).toBeGreaterThan(0.8);
  });
  test('nel Siluriano si passa dalla valle alla laguna, alla barra e al mare aperto, in quest’ordine', () => {
    const p = new Player(world('siluriano')); p.yaw = 0; let t = 0; const seen: [number, number][] = [];
    while (p.y > -5 && t < 200) { walk(p, 1); t++; seen.push([p.z, p.y]); }
    expect(t).toBeLessThan(170);
    const low = (a: number, b: number) => Math.min(...seen.filter(([z]) => z < a && z > b).map(([, y]) => y)), crest = Math.max(...seen.filter(([z]) => z < -90 && z > -125).map(([, y]) => y));
    expect(seen[5]![1]).toBeGreaterThan(0.3); expect(low(-20, -90)).toBeLessThan(-1.75); expect(low(-20, -90)).toBeGreaterThan(-2.4); expect(crest).toBeGreaterThan(-0.9); expect(crest).toBeLessThan(0.1);
  });
  test('nel Devoniano si passa dal bosco all’estuario e alla scogliera, in quest’ordine', () => {
    const at = (z: number) => site('devoniano', riverX(Math.max(z, MOUTH)), z).h, span = (a: number, b: number) => Array.from({ length: Math.floor((a - b) / 2) }, (_, i) => at(a - i * 2)), s = SPAWN.devoniano;
    expect(site('devoniano', s.x, s.z).h).toBeGreaterThan(0.3);
    for (const h of span(-14, -96)) { expect(h).toBeLessThan(-0.8); expect(h).toBeGreaterThan(-3.6); }
    expect(Math.min(...span(150, 30))).toBeLessThan(-3.2); expect(Math.min(...span(-180, -260))).toBeLessThan(-5);
  });
  test('sott’acqua si va più piano', () => {
    const dry = new Player(world('cambriano')), wet = new Player(world('cambriano')); dry.z = 40; wet.z = -60; wet.y = site('cambriano', wet.x, -60).h; walk(dry, 2); walk(wet, 2); expect(wet.speed).toBeLessThan(dry.speed * 0.75);
  });
  test('ogni sorgente trattiene la propria acqua', () => { for (const s of HOT_SPRINGS) for (let a = 0; a < 6.28; a += 0.1) expect(fields.archeano.height(s.x + Math.cos(a) * s.r * 1.24, s.z + Math.sin(a) * s.r * 1.24)).toBeGreaterThan(s.level); });
  test('il lago di lava è piatto', () => { for (let a = 0; a < 6.28; a += 0.3) expect(fields.adeano.height(LAVA_LAKE.x + Math.cos(a) * 90, LAVA_LAKE.z + Math.sin(a) * 90)).toBeCloseTo(LAVA_LAKE.level, 0); });
});

describe('nuoto', () => {
  const EYE = 1.7, still: [number, number] = [0, 0];
  const at = (z: number, colliders: { x: number; z: number; r: number; top: number }[] = []) => { const p = new Player(world('cambriano', colliders)); p.x = 0; p.z = z; p.yaw = 0; p.y = site('cambriano', 0, z).h; return p; };
  const floor = (p: Player) => site('cambriano', p.x, p.z).h;
  const rise = (p: Player, sec: number, r: number, move = still) => walk(p, sec, { move, rise: r });
  test('tenendo premuto si sale, lasciando si resta a mezz’acqua, poi si scende fino al fondo', () => {
    const p = at(-200), y0 = p.y;
    rise(p, 1.5, 1); expect(p.y - y0).toBeGreaterThan(2); expect(p.speed).toBeLessThan(0.05);
    rise(p, 1, 0); const y1 = p.y; rise(p, 10, 0); expect(Math.abs(p.y - y1)).toBeLessThan(0.05);
    rise(p, 8, -1); expect(p.y).toBeCloseTo(floor(p), 2);
  });
  test('si riemerge con la testa fuori e non si vola via', () => {
    const p = at(-120); let top = -1e9;
    for (let i = 0; i < 90; i++) { rise(p, 0.1, 1); top = Math.max(top, p.y + EYE); }
    expect(p.y + EYE).toBeGreaterThan(0.05); expect(top).toBeLessThan(0.5);
    rise(p, 5, 0); expect(p.y + EYE).toBeGreaterThan(0.05);
    rise(p, 1.5, -1); expect(p.y + EYE).toBeLessThan(-1);
  });
  test('salendo o scendendo ci si sposta anche in orizzontale', () => { const p = at(-200), y0 = p.y; rise(p, 2, 1, [0, 1]); expect(p.y - y0).toBeGreaterThan(2); expect(-200 - p.z).toBeGreaterThan(2); });
  test('un tocco breve sul fondo è solo un saltello: ci si riposa a terra', () => { const p = at(-200); rise(p, 0.1, 1); rise(p, 4, 0); expect(p.y).toBeCloseTo(floor(p), 2); });
  test('nuotando verso riva si torna a camminare', () => { const p = at(-60); rise(p, 6, 1); p.yaw = Math.PI; for (let i = 0; i < 120 && p.z < 20; i++) rise(p, 1, 0, [0, 1]); expect(p.z).toBeGreaterThan(19); expect(p.y).toBeCloseTo(floor(p), 1); expect(p.diving).toBe(false); });
  test('sopra una roccia si passa, contro no', () => {
    const rock = { x: 0, z: -206, r: 1.5, top: site('cambriano', 0, -206).h + 1.6 }, low = at(-200, [rock]), high = at(-200, [rock]);
    walk(low, 6); expect(Math.hypot(low.x - rock.x, low.z - rock.z)).toBeGreaterThan(1.8);
    rise(high, 2, 1); let near = 1e9; for (let i = 0; i < 80; i++) { rise(high, 0.1, 0, [0, 1]); near = Math.min(near, Math.hypot(high.x - rock.x, high.z - rock.z)); } expect(near).toBeLessThan(0.5);
  });
  test('sulla terraferma gli stessi tasti non fanno volare', () => { const p = at(40), y0 = p.y; rise(p, 3, 1); expect(p.y).toBeCloseTo(y0, 1); expect(p.diving).toBe(false); });
  test('il nuoto non dipende dalla frequenza dei fotogrammi', () => { const a = at(-200), b = at(-200); walk(a, 1.5, { move: still, rise: 1 }, 1 / 144); walk(b, 1.5, { move: still, rise: 1 }, 1 / 30); expect(Math.abs(a.y - b.y)).toBeLessThan(0.25); });
});

describe('chinarsi', () => {
  const EYE = 1.7, still: [number, number] = [0, 0];
  const camera = () => ({ position: { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } }, rotation: { set() {} }, fov: 0 });
  const eye = (p: Player) => { const c = camera(); p.apply(c as never, sanitize({ bob: false })); return c.position.y; };
  const down = (p: Player, sec: number, rise = -1, move = still) => walk(p, sec, { rise, move });
  test('tenendo premuto l’occhio scende, lasciando torna su, e i piedi non si muovono', () => {
    const p = new Player(world('proterozoico')), y0 = p.y; walk(p, 0.5, { move: still }); expect(eye(p)).toBeCloseTo(p.y + EYE, 1);
    down(p, 1.2); expect(eye(p) - p.y).toBeLessThan(0.65); expect(eye(p) - p.y).toBeGreaterThan(0.4); expect(p.y).toBeCloseTo(y0, 1);
    down(p, 1.2, 0); expect(eye(p) - p.y).toBeCloseTo(EYE, 1);
  });
  test('chini si va piano', () => { const a = new Player(world('proterozoico')), b = new Player(world('proterozoico')); walk(a, 3); down(b, 3, -1, [0, 1]); expect(b.speed).toBeLessThan(a.speed * 0.6); expect(b.speed).toBeGreaterThan(0.3); });
  test('saltando ci si rialza', () => { const p = new Player(world('proterozoico')); down(p, 1); let jump = true; p.update(1 / 60, { move: still, look: [0, 0], run: false, zoom: 0, rise: -1, takeJump: () => { const j = jump; jump = false; return j; } }, sanitize(null)); walk(p, 0.4, { move: still, rise: -1 }); expect(eye(p) - p.y).toBeGreaterThan(1); });
  test('nell’acqua bassa ci si china con la testa sotto, senza mettersi a nuotare', () => {
    const p = new Player(world('cambriano')); p.x = 0; for (let z = 30; z > -120; z -= 0.5) if (site('cambriano', 0, z).h < -1) { p.z = z; break; }
    p.y = site('cambriano', 0, p.z).h; expect(p.diving).toBe(false); down(p, 1.2); expect(eye(p)).toBeLessThan(-0.2); expect(p.diving).toBe(false); expect(p.y).toBeCloseTo(site('cambriano', p.x, p.z).h, 1);
    down(p, 1.2, 0); expect(eye(p)).toBeGreaterThan(0);
  });
  test('sul fondo, chi continua a scendere avvicina l’occhio al suolo e poi può risalire a nuoto', () => {
    const p = new Player(world('cambriano')); p.x = 0; p.z = -200; p.y = site('cambriano', 0, -200).h; down(p, 1.2); expect(eye(p) - p.y).toBeLessThan(0.65); expect(p.diving).toBe(true);
    down(p, 2, 1); expect(eye(p) - site('cambriano', p.x, p.z).h).toBeGreaterThan(2.5); expect(eye(p) - p.y).toBeCloseTo(EYE, 1);
  });
});

describe('una costa composta', () => {
  const { life, content, stromatolites } = ERAS.siluriano;
  /** Tutti i punti in cui una specie fissa o che striscia può stare. */
  const where = (species: string) => { const out: ReturnType<typeof site>[] = []; for (const p of life!) if (p.species === species && 'chance' in p) for (let x = -150; x <= 150; x += 3) for (let z = -330; z <= 200; z += 3) { const s = site('siluriano', x, z); if (p.chance(s) > 0) out.push(s); } return out; };
  test.each(['cooksonia', 'epatica', 'centopiede', 'kampecaride'])('%s sta solo all’asciutto', (id) => { const at = where(id); expect(at.length).toBeGreaterThan(200); for (const s of at) expect(s.h).toBeGreaterThan(0.2); });
  test.each(['eurypterus', 'alga'])('%s sta solo in laguna', (id) => { const at = where(id); expect(at.length).toBeGreaterThan(200); for (const s of at) { expect(s.h).toBeLessThan(-0.2); expect(s.h).toBeGreaterThan(-2.6); expect(s.field.maskAt(s.x, s.z, 0)).toBeLessThan(0.05); } });
  test.each(['favo', 'corno', 'brachiopode'])('%s sta solo oltre la barra', (id) => { const at = where(id); expect(at.length).toBeGreaterThan(200); for (const s of at) { expect(s.h).toBeLessThan(-2.4); expect(s.field.maskAt(s.x, s.z, 0)).toBeGreaterThan(0.05); } });
  test('le stromatoliti crescono solo sulla barra, sommerse o quasi', () => { let n = 0; for (let x = -130; x <= 130; x += 2) for (let z = -260; z <= 260; z += 2) { const s = site('siluriano', x, z); if (stromatolites!.chance(s) > 0) { n++; expect(s.h).toBeLessThan(0.15); expect(s.h).toBeGreaterThan(-1); expect(s.z).toBeLessThan(-70); } } expect(n).toBeGreaterThan(300); });
  test('chi nuota ha acqua a sufficienza attorno a casa', () => {
    for (const p of life!) if (p.habit === 'nuota') for (const { x, z } of p.homes) { const deep = -site('siluriano', x, z).h; if (deep < p.height[0] + 0.35 + p.size[1] * 0.5) throw new Error(`${p.species} a ${x},${z}: solo ${deep.toFixed(2)} m`); }
  });
  test('ogni animale dei tre luoghi dice dove è stato trovato', () => {
    for (const id of ['cooksonia', 'centopiede', 'kampecaride', 'eurypterus', 'nerepisacanthus', 'acutiramus', 'guiyu', 'megamastax', 'entelognathus']) { const card = content.observations.find((o) => 'thing' in o.place && o.place.thing === id); expect(card?.data?.some((d) => d.label === 'trovato in')).toBe(true); }
    expect(content.licence).toContain('inventato'); expect(content.intro).toContain('mai esistito');
  });
});

describe('il Devoniano, tre luoghi e due età', () => {
  const { life, stands, content, crossings } = ERAS.devoniano, all = [...life!, ...stands!];
  const where = (species: string) => { const out: Site[] = []; for (const p of all) if (p.species === species && 'chance' in p) for (let x = -200; x <= 200; x += 3) for (let z = -330; z <= 250; z += 3) { const s = site('devoniano', x, z); if (p.chance(s) > 0) out.push(s); } return out; };
  test.each(['archaeopteris', 'rhacophyton', 'bruciato', 'fronda', 'epatica'])('%s sta solo all’asciutto', (id) => { const at = where(id); expect(at.length).toBeGreaterThan(id === 'bruciato' ? 100 : 200); for (const s of at) expect(s.h).toBeGreaterThan(0.2); });
  test.each(['rhacophyton', 'bruciato'])('%s, di 365 milioni di anni fa, non passa la soglia', (id) => { for (const s of where(id)) expect(s.z).toBeGreaterThan(MOUTH); });
  test.each(['stromatoporoide', 'favo', 'corno', 'brachiopode', 'crinoide'])('%s sta solo sulla scogliera', (id) => { const at = where(id); expect(at.length).toBeGreaterThan(200); for (const s of at) { expect(s.h).toBeLessThan(-3.5); expect(s.z).toBeLessThan(-110); } });
  test('Hynerpeton sta nell’acqua bassa del fiume e degli stagni', () => { const at = where('hynerpeton'); expect(at.length).toBeGreaterThan(200); for (const s of at) { expect(s.h).toBeLessThan(0); expect(s.h).toBeGreaterThan(-0.4); expect(s.z).toBeGreaterThan(MOUTH); } });
  test('chi nuota ha acqua a sufficienza attorno a casa', () => {
    for (const p of life!) if (p.habit === 'nuota') for (const { x, z } of p.homes) { const deep = -site('devoniano', x, z).h; if (deep < p.height[0] + 0.35 + p.size[1] * 0.5) throw new Error(`${p.species} a ${x.toFixed(0)},${z}: solo ${deep.toFixed(2)} m`); }
  });
  test('ogni specie dei tre luoghi dice dove è stata trovata e quanti anni ha, e l’età è quella del suo lato', () => {
    const sides: [string, string][] = [...['archaeopteris', 'rhacophyton', 'bruciato', 'hynerpeton', 'hyneria', 'turrisaspis'].map((s): [string, string] => [s, '365']), ...['elpistostege', 'bothriolepis', 'eusthenopteron', 'scaumenacia', 'materpiscis', 'parto', 'eastmanosteus', 'gogonasus', 'tornoceras', 'stromatoporoide'].map((s): [string, string] => [s, '380'])];
    for (const [id, age] of sides) { const card = content.observations.find((o) => 'thing' in o.place && o.place.thing === id), value = (l: string) => card?.data?.find((d) => d.label === l)?.value ?? ''; expect(`${id}: ${value('trovato in').length > 3} ${value('età').includes(age)}`).toBe(`${id}: true true`); }
    expect(crossings!.map((c) => c.ages)).toEqual([[365, 380]]); expect(content.licence).toContain('inventato'); expect(content.intro).toContain('mai esistito');
  });
  test('fra i tronchi veri si arriva a piedi dalla partenza al fiume, alla foce e alla scogliera', () => {
    const near = (x: number, z: number) => site('devoniano', x, z), home = SPAWN.devoniano, grid = new Map<string, { x: number; z: number; r: number; top: number }[]>(), key = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
    let n = 0;
    for (const p of stands!) if (p.solid) for (const c of sow(p, home, fields.devoniano, near, mulberry(p.species.length * 7919 + p.count)).solid) { n++; expect(Math.hypot(c.x - home.x, c.z - home.z) - c.r).toBeGreaterThan(3); const k = key(c.x, c.z); grid.set(k, [...(grid.get(k) ?? []), c]); }
    expect(n).toBeGreaterThan(3000);
    const collidersAt = (x: number, z: number) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => grid.get(key(x + i * 4, z + j * 4)) ?? [])), paths = new Paths({ era: ERAS.devoniano, site: near, collidersAt });
    for (const to of [{ x: riverX(60), z: 60 }, { x: riverX(MOUTH), z: MOUTH }, { x: DEVON_REEFS[0]!.x, z: DEVON_REEFS[0]!.z }]) {
      const r = paths.find({ x: home.x, z: home.z }, to), end = r!.at(r!.length); expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(6);
      for (let d = 0; d < r!.length; d += 0.5) { const q = r!.at(d); for (const c of collidersAt(q.x, q.z)) if (c.top > near(q.x, q.z).h + 0.5) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(c.r * 0.6); }
    }
  });
});

describe('il Carbonifero, dal bosco alla baia', () => {
  const at = (x: number, z: number) => site('carbonifero', x, z), mask = (x: number, z: number, c: 0 | 1 | 2 | 3) => fields.carbonifero.maskAt(x, z, c), home = SPAWN.carbonifero;
  /** Media di una proprietà su una striscia larga 60 metri. */
  const belt = (from: number, to: number, f: (x: number, z: number) => number) => { let s = 0, n = 0; for (let z = to; z < from; z += 3) for (let x = -30; x <= 30; x += 3) { s += f(x, z); n++; } return s / n; };
  test('si attraversano in ordine il bosco, la radura, la riva, il bosco annegato e la baia aperta', () => {
    const wood = (x: number, z: number) => mask(x, z, 1), high = (x: number, z: number) => at(x, z).h;
    expect(belt(170, 115, wood)).toBeGreaterThan(0.5); expect(belt(GLADE.z + 15, GLADE.z - 15, wood)).toBeLessThan(0.15); expect(belt(170, 20, high)).toBeGreaterThan(0.3);
    expect(belt(STRAND - 20, STRAND - 60, wood)).toBeGreaterThan(0.3); expect(belt(STRAND - 20, STRAND - 60, high)).toBeLessThan(-0.4); expect(belt(-85, -110, high)).toBeLessThan(-1.8); expect(belt(-85, -110, wood)).toBeLessThan(0.1);
  });
  test('circa due terzi del cammino sono a terra', () => { let dry = 0, n = 0; for (let z = home.z; z > -95; z -= 1) { n++; if (at(home.x, z).h > -0.35) dry++; } expect(dry / n).toBeGreaterThan(0.58); expect(dry / n).toBeLessThan(0.75); });
  test('nel bosco c’è acqua ferma e nella radura un lago', () => {
    let wet = 0, n = 0; for (let z = 112; z < 200; z += 2) for (let x = -80; x <= 80; x += 2) { n++; if (at(x, z).h < -0.03) wet++; } expect(wet / n).toBeGreaterThan(0.02); expect(wet / n).toBeLessThan(0.4);
    expect(at(MERE.x, MERE.z).h).toBeLessThan(-0.8); expect(Math.hypot(MERE.x - GLADE.x, MERE.z - GLADE.z)).toBeLessThan(GLADE.r);
  });
  test('ogni ceppo cavo sta all’asciutto, nel bosco', () => { for (const s of STUMPS) { expect(at(s.x, s.z).h).toBeGreaterThan(0.25); expect(at(s.x, s.z).slope).toBeLessThan(0.5); expect(s.z).toBeGreaterThan(GLADE.z + GLADE.r); } });
  const { life, stands, content } = ERAS.carbonifero, all = [...life!, ...stands!];
  const where = (species: string) => { const out: Site[] = []; for (const p of all) if (p.species === species && 'chance' in p) for (let x = -160; x <= 160; x += 3) for (let z = -260; z <= 240; z += 3) { const s = at(x, z); if (p.chance(s) > 0) out.push(s); } return out; };
  test.each(['lepidodendro', 'sigillaria', 'palo', 'psaronius', 'medullosa', 'felce', 'paglia', 'epatica', 'necymylacris'])('%s sta solo all’asciutto', (id) => { const on = where(id); expect(on.length).toBeGreaterThan(300); for (const s of on) expect(s.h).toBeGreaterThan(0.15); });
  test('le calamiti stanno con i piedi quasi in acqua', () => { const on = where('calamite'); expect(on.length).toBeGreaterThan(200); for (const s of on) expect(Math.abs(s.h)).toBeLessThan(0.5); });
  test('i tronchi annegati sono in mare, dove si cammina fra loro', () => { const on = where('affogato'); expect(on.length).toBeGreaterThan(300); for (const s of on) { expect(s.h).toBeLessThan(-0.1); expect(s.h).toBeGreaterThan(-3); expect(s.z).toBeLessThan(STRAND + 6); } });
  test.each(['euproops', 'essexella'])('%s sta solo nella baia, mai nel lago dolce', (id) => { const on = where(id); expect(on.length).toBeGreaterThan(80); for (const s of on) { expect(s.h).toBeLessThan(0); expect(s.z).toBeLessThan(STRAND + 14); } });
  test('chi nuota ha acqua a sufficienza, chi cammina ha terra asciutta, attorno a casa', () => {
    for (const p of life!) if ('homes' in p) for (const { x, z } of p.homes) {
      const { h, slope } = at(x, z);
      if (p.habit === 'nuota' && -h < p.height[0] + 0.35 + p.size[1] * 0.5) throw new Error(`${p.species} a ${x},${z}: solo ${(-h).toFixed(2)} m`);
      if (p.habit === 'cammina' && (h < 0.15 || slope > 0.5)) throw new Error(`${p.species} a ${x.toFixed(1)},${z.toFixed(1)}: quota ${h.toFixed(2)}, pendenza ${slope.toFixed(2)}`);
    }
  });
  test('Hylonomus abita accanto a un ceppo cavo; Arthropleura il bosco rado, non la palude fitta', () => {
    const homes = (id: string) => life!.flatMap((p) => (p.species === id && 'homes' in p ? [...p.homes] : []));
    expect(homes('hylonomus').length).toBeGreaterThanOrEqual(STUMPS.length); for (const h of homes('hylonomus')) expect(Math.min(...STUMPS.map((s) => Math.hypot(s.x - h.x, s.z - h.z)))).toBeLessThan(1.6);
    expect(homes('arthropleura').length).toBeGreaterThan(2); for (const h of homes('arthropleura')) expect(mask(h.x, h.z, 1)).toBeLessThan(0.75);
  });
  test('ogni animale dice dove è stato trovato il fossile e quanti anni ha', () => {
    const card = (id: string) => { const o = content.observations.find((c) => 'thing' in c.place && c.place.thing === id), v = (l: string) => o?.data?.find((d) => d.label === l)?.value ?? ''; return { place: v('trovato in'), age: v('età') }; };
    for (const [id, place, age] of [['hylonomus', 'Joggins', '315'], ['ceppo', 'Joggins', '315'], ['arthropleura', 'Joggins', '326'], ['meganeura', 'Commentry', '300'], ['stenodictya', 'Commentry', '300'], ['necymylacris', 'Commentry', '300'], ['euproops', 'Mazon Creek', '309'], ['tullimonstrum', 'Mazon Creek', '309'], ['essexella', 'Mazon Creek', '309'], ['bandringa', 'Mazon Creek', '309']] as const) { const c = card(id); expect(`${id}: ${c.place.includes(place)} ${c.age.includes(age)}`).toBe(`${id}: true true`); }
    expect(content.licence).toContain('inventato'); expect(content.intro).toContain('mai esistito'); expect(content.licence).toContain('ricostruzione');
  });
  /** I tronchi veri, piantati come nel gioco; ognuno sta anche nelle caselle vicine. */
  const grid = new Map<string, { x: number; z: number; r: number; top: number }[]>(), collidersAt = (x: number, z: number) => grid.get(`${Math.floor(x / 3)},${Math.floor(z / 3)}`) ?? [];
  let planted = 0;
  beforeAll(() => { for (const p of stands!) if (p.solid) for (const c of sow(p, home, fields.carbonifero, at, mulberry(p.species.length * 7919 + p.count)).solid) { planted++; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = `${Math.floor(c.x / 3) + i},${Math.floor(c.z / 3) + j}`; grid.set(k, [...(grid.get(k) ?? []), c]); } } });
  test('chi cammina e chi vola non finisce mai in un tronco vero, né in acqua, né lontano da casa', () => {
    const land = { floor: (x: number, z: number) => fields.carbonifero.height(x, z), level: 0, trunks: collidersAt }, far = { x: 1e4, y: 0, z: 1e4 };
    for (const p of life!) if ('homes' in p && p.habit !== 'nuota') for (const [i, h] of p.homes.entries()) {
      const b = body(h.x, 0, h.z, p.size[1], (i * 0.37 + 0.11) % 1); b.y = land.floor(h.x, h.z) + p.height[0] + (p.height[1] - p.height[0]) / 2;
      for (let t = 0; t < 60; t += 1 / 30) {
        (p.habit === 'cammina' ? stroll : fly)(b, 1 / 30, t, far, land, p);
        const over = p.habit === 'vola' ? b.y - Math.max(0, land.floor(b.x, b.z)) : land.floor(b.x, b.z);
        if (over < (p.habit === 'vola' ? 0.25 : 0)) throw new Error(`${p.species} ${i}: quota ${over.toFixed(2)} dopo ${t.toFixed(0)} s`);
        for (const c of collidersAt(b.x, b.z)) if (c.top > b.y && Math.hypot(c.x - b.x, c.z - b.z) < c.r) throw new Error(`${p.species} ${i}: in un tronco dopo ${t.toFixed(0)} s`);
        expect(Math.hypot(b.x - h.x, b.z - h.z)).toBeLessThan(p.range + 6);
      }
    }
  });
  test('fra i tronchi veri si arriva a piedi alla radura, alla riva e alla baia, e la partenza è libera', () => {
    expect(planted).toBeGreaterThan(4000); for (const c of collidersAt(home.x, home.z)) expect(Math.hypot(c.x - home.x, c.z - home.z) - c.r).toBeGreaterThan(3);
    const paths = new Paths({ era: ERAS.carbonifero, site: at, collidersAt });
    for (const to of [{ x: GLADE.x, z: GLADE.z }, { x: 6, z: STRAND + 6 }, { x: 4, z: -92 }]) {
      const r = paths.find({ x: home.x, z: home.z }, to), end = r!.at(r!.length); expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(6);
      for (let d = 0; d < r!.length; d += 0.5) { const q = r!.at(d); for (const c of collidersAt(q.x, q.z)) if (c.top > at(q.x, q.z).h + 0.5) expect(Math.hypot(c.x - q.x, c.z - q.z)).toBeGreaterThan(c.r * 0.6); }
    }
  });
  test('ogni ceppo è al suo posto, uno per uno', () => { const p = stands!.find((s) => s.species === 'ceppo')!, { solid } = sow(p, home, fields.carbonifero, at, mulberry(1)); expect(solid.length).toBe(STUMPS.length); for (const s of STUMPS) expect(solid.some((c) => Math.hypot(c.x - s.x, c.z - s.z) < 0.01)).toBe(true); });
});

describe('il Permiano, dalla pianura rossa a dopo l’estinzione', () => {
  const at = (x: number, z: number) => site('permiano', x, z), home = SPAWN.permiano, { life, stands, content } = ERAS.permiano, all = [...life!, ...stands!];
  const where = (species: string) => { const out: Site[] = []; for (const p of all) if (p.species === species && 'chance' in p) for (let x = -160; x <= 160; x += 3) for (let z = -260; z <= 240; z += 3) { const s = at(x, z); if (p.chance(s) > 0) out.push(s); } return out; };
  /** I tronchi veri, piantati come nel gioco; ognuno sta anche nelle caselle vicine. */
  const grid = new Map<string, { x: number; z: number; r: number; top: number }[]>(), collidersAt = (x: number, z: number) => grid.get(`${Math.floor(x / 3)},${Math.floor(z / 3)}`) ?? [];
  beforeAll(() => { for (const p of stands!) if (p.solid) for (const c of sow(p, home, fields.permiano, at, mulberry(p.species.length * 7919 + p.count)).solid) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = `${Math.floor(c.x / 3) + i},${Math.floor(c.z / 3) + j}`; grid.set(k, [...(grid.get(k) ?? []), c]); } });

  test('si parte all’asciutto, con le pozze rosse davanti, piene ma basse', () => {
    expect(at(home.x, home.z).h).toBeGreaterThan(0.3);
    for (const p of RED_PONDS) { expect(p.z).toBeLessThan(home.z); expect(at(p.x, p.z).h).toBeLessThan(-0.5); expect(at(p.x, p.z).h).toBeGreaterThan(-1.5); }
  });
  test('il fiume è bagnato per tutto il suo corso e si guada ovunque; di là lo stesso letto è asciutto', () => {
    for (let x = -120; x <= 120; x += 4) {
      const wet = at(x, fordZ(x)).h, dry = at(x, fordZ(x) - DRIED).h; expect(wet).toBeLessThan(-0.15); expect(wet).toBeGreaterThan(-1.3);
      if (Math.hypot(x - LAST_POOL.x, fordZ(x) - DRIED - LAST_POOL.z) > LAST_POOL.r * 2) { expect(dry).toBeGreaterThan(0); expect(Math.min(at(x, fordZ(x) - DRIED - 16).h, at(x, fordZ(x) - DRIED + 16).h)).toBeGreaterThan(dry + 0.4); }
    }
    expect(at(LAST_POOL.x, LAST_POOL.z).h).toBeLessThan(-0.15);
  });
  test('il bosco vivo finisce alla soglia, e di là restano i tronchi morti', () => {
    for (const id of ['glossopteris', 'walchia', 'fogliame', 'felce']) { const on = where(id); expect(on.length).toBeGreaterThan(200); for (const s of on) { expect(s.h).toBeGreaterThan(0); expect(s.z).toBeGreaterThan(LAST_WOOD - 8); } }
    for (const id of ['secco', 'schianto']) { const on = where(id); expect(on.length).toBeGreaterThan(200); for (const s of on) expect(s.z).toBeLessThan(LAST_WOOD); }
  });
  test('il fiume divide i due luoghi anche nelle anse: di qua solo piante del Texas, di là solo del Karoo', () => {
    for (const [id, sign] of [['walchia', 1], ['ramo', 1], ['glossopteris', -1], ['fogliame', -1]] as const) { const on = where(id); expect(on.length).toBeGreaterThan(200); for (const s of on) if (Math.sign(s.z - fordZ(s.x)) !== sign) throw new Error(`${id} dalla parte sbagliata a ${s.x},${s.z}: il fiume è a ${fordZ(s.x).toFixed(0)}`); }
    // E ci arriva fino alla riva: nell'ansa più profonda il bosco comincia appena usciti dall'acqua, non prima.
    const near = (id: string, x: number) => Math.min(...where(id).filter((s) => Math.abs(s.x - x) < 14).map((s) => Math.abs(s.z - fordZ(s.x)))); for (const x of [-50, 0, 60, 120]) expect(near('fogliame', x)).toBeLessThan(14);
  });
  test('ogni animale abita il suo tempo, alle quote in cui vive', () => {
    const side = (z: number) => (z > fordZ(0) + 14 ? 'Texas' : z > LAST_WOOD ? 'Karoo' : 'dopo'), lives = { dimetrodon: 'Texas', eryops: 'Texas', diplocaulus: 'Texas', pareiasaurus: 'Karoo', daptocephalus: 'Karoo', diictodon: 'Karoo', inostrancevia: 'Karoo', lystrosaurus: 'dopo' } as Record<string, string>; let n = 0;
    for (const p of life!) if ('homes' in p) for (const h of p.homes) { n++; const [low, high] = p.depth ?? [0.05, 1e3], { h: y, slope } = at(h.x, h.z); expect(`${p.species} ${side(h.z)}`).toBe(`${p.species} ${lives[p.species]}`); if (y < low || y > high || slope > 0.6) throw new Error(`${p.species} a ${h.x},${h.z}: quota ${y.toFixed(2)}, pendenza ${slope.toFixed(2)}`); }
    expect(n).toBeGreaterThan(25);
  });
  test('ogni animale dice dove è stato trovato il fossile e quanti anni ha', () => {
    const card = (id: string) => { const o = content.observations.find((c) => 'thing' in c.place && c.place.thing === id), v = (l: string) => o?.data?.find((d) => d.label === l)?.value ?? ''; return { place: v('trovato in'), age: v('età') }; };
    for (const [id, place, age] of [['dimetrodon', 'Texas', '275'], ['eryops', 'Texas', '275'], ['diplocaulus', 'Texas', '275'], ['inostrancevia', 'Karoo', '253'], ['daptocephalus', 'Karoo', '253'], ['diictodon', 'Karoo', '253'], ['pareiasaurus', 'Karoo', '253'], ['lystrosaurus', 'Karoo', '252']] as const) { const c = card(id); expect(`${id}: ${c.place.includes(place)} ${c.age.includes(age)}`).toBe(`${id}: true true`); }
    expect(content.licence).toContain('inventato'); expect(content.intro).toContain('mai esistito');
  });
  test('fra i tronchi veri si arriva a piedi alle pozze, alla radura, oltre la soglia e fino all’ultima pozza', () => {
    for (const c of collidersAt(home.x, home.z)) expect(Math.hypot(c.x - home.x, c.z - home.z) - c.r).toBeGreaterThan(3);
    const paths = new Paths({ era: ERAS.permiano, site: at, collidersAt });
    for (const to of [{ x: 21, z: 126 }, MEADOW, { x: 3, z: LAST_WOOD - 8 }, { x: LAST_POOL.x - 9, z: LAST_POOL.z + 6 }]) { const r = paths.find({ x: home.x, z: home.z }, to), end = r!.at(r!.length); expect(Math.hypot(end.x - to.x, end.z - to.z)).toBeLessThan(6); }
  });
  test.each([['alle pozze', 2, 122], ['alla radura', -5, 10], ['nel bosco', 2, -24], ['dopo', 6, -116]] as const)('%s chi cammina non entra in tronchi, acqua o altri animali, non scatta e non si perde', (_, x, z) => {
    const walkers = life!.filter((p) => 'homes' in p), sets: { set(l: number[]): void; now: number[] }[] = [];
    const fauna = new Fauna(walkers, fields.permiano, 0, collidersAt, () => { const s = { now: [] as number[], set(l: number[]) { s.now = [...l]; } }; sets.push(s); return s as never; });
    const cam = new THREE.Vector3(x, 2, z), was = new Map<string, number[]>(); let seen = 0, gone = 0;
    for (let f = 0; f < 1500; f++) {
      fauna.update(cam, 1 / 30, f / 30);
      if (f % 3) continue;
      walkers.forEach((p, k) => {
        if (!('homes' in p)) return; const l = sets[k]!.now, [low, high] = p.depth ?? [0.05, 1e3];
        for (let i = 0; i < l.length; i += 12) {
          const bx = l[i]!, bz = l[i + 2]!, id = `${k},${l[i + 9]}`, old = was.get(id), h = fields.permiano.height(bx, bz), who = `${p.species} ${i / 12} dopo ${(f / 30).toFixed(0)} s`; seen++;
          if (old && f > 30) { const step = Math.hypot(bx - old[0]!, bz - old[1]!); gone += step; if (step > 0.3) throw new Error(`${who}: uno scatto di ${step.toFixed(2)} m`); }
          was.set(id, [bx, bz]);
          if (f > 30 && (h < low - 0.15 || h > high + 0.15)) throw new Error(`${who}: quota ${h.toFixed(2)}`);
          for (const c of collidersAt(bx, bz)) if (f > 30 && Math.hypot(c.x - bx, c.z - bz) < c.r) throw new Error(`${who}: in un tronco`);
          const near = Math.min(...p.homes.map((o) => Math.hypot(o.x - bx, o.z - bz))); if (near > p.range + p.spread[0] * 1.5 + 8) throw new Error(`${who}: a ${near.toFixed(0)} m da casa`);
        }
      });
      // I corpi sono tre cerchi in fila: i centri non stanno mai uno nell'altro.
      if (f > 150) for (const a of fauna.bulks) for (const b of fauna.bulks) if (a.who !== b.who && Math.hypot(a.x - b.x, a.z - b.z) < Math.max(a.r, b.r)) throw new Error(`due animali uno nell'altro dopo ${(f / 30).toFixed(0)} s, a ${a.x.toFixed(1)},${a.z.toFixed(1)}`);
    }
    expect(seen).toBeGreaterThan(1000); expect(gone).toBeGreaterThan(5);
  });
  test('un animale grosso ferma il passo', () => {
    const c = { x: home.x, z: home.z - 5, r: 0.5, top: 1e3 }, p = new Player({ ...world('permiano'), bodiesAt: () => [c] }); p.yaw = 0; walk(p, 5); expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r); expect(p.z).toBeLessThan(home.z - 1);
  });
});
