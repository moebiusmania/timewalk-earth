/**
 * Genera i rilievi di ogni era in public/assets/terrain:
 *   <era>_near.bin  uint16, 2048² a 1 m    <era>_far.bin  uint16, 1024² a 16 m
 *   <era>_mask.bin  rgba8, 1024² a 2 m     <era>_fmask.bin r8, 1024² a 16 m
 *   heights.json    intervalli di quota per decodificare gli uint16
 * Le passate sono divise in fasce di righe fra tutti i core (due restano liberi).
 */
import { mkdir } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { BAR, BURN, CORAL_KNOLLS, DEVON_REEFS, DRIED, ERA_IDS, FAR_RES, FAR_SIZE, FRESH_CRATER, fromFord, GLADE, HOT_SPRINGS, IRON_SCARP, KNOLLS, LAST_POOL, LAST_WOOD, LAVA_LAKE, LAVA_RIVER, MASK_RES, MEADOW, MELT_PONDS, MERE, MOUTH, NEAR_RES, NEAR_SIZE, RED_PONDS, REEFS, riverX, SPAWN, STRAND, STUMPS, type EraId, type Pool } from '../src/eras/layout';
import { blur, erode, thermal } from './erosion';
import { clamp, makeNoise, mix, smax, smooth } from './noise';

const OUT = new URL('../public/assets/terrain/', import.meta.url).pathname;

/** Una definizione d'era: macroforme valide ovunque + dettagli del campo vicino. */
type Def = {
  seed: number;
  macro(x: number, z: number): number;
  detail(x: number, z: number, h: number): number;
  erosion: { near: number; far: number; strength: number; talus: number };
  /** Dopo l'erosione: forme che devono restare nette (laghi, crepacci, pozze). */
  finish(x: number, z: number, h: number): number;
  mask(x: number, z: number, h: number, sediment: number, flow: number): [number, number, number, number];
  farMask(x: number, z: number, h: number): number;
};

const crater = (x: number, z: number, cx: number, cz: number, R: number, depth: number, rim: number) => {
  const r = Math.hypot(x - cx, z - cz) / R;
  if (r > 3.2) return 0;
  const bowl = (r * r - 1) * depth, wall = rim * Math.exp(-Math.pow((r - 1) / (r < 1 ? 0.18 : 0.42), 2));
  return (r < 1 ? Math.max(bowl, -depth * 0.82) : 0) + wall;
};

function riverAt(x: number, z: number) {
  let best = 1e9, level = 0, dx = 0, dz = 0, along = 0;
  for (let i = 0; i < LAVA_RIVER.length - 1; i++) {
    const [ax, az, al] = LAVA_RIVER[i]!, [bx, bz, bl] = LAVA_RIVER[i + 1]!;
    const vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz));
    const d = Math.hypot(x - ax - vx * t, z - az - vz * t);
    if (d < best) { best = d; level = mix(al, bl, t); const l = Math.hypot(vx, vz); dx = vx / l; dz = vz / l; along = i + t; }
  }
  return { d: best, level, dx, dz, along };
}

/** Dentro il lago il fiume può solo scavare: valle e argini non devono riempirne il fondo. */
function besideLake(x: number, z: number, h: number, shaped: number) {
  const ld = Math.hypot(x - LAVA_LAKE.x, z - LAVA_LAKE.z) / LAVA_LAKE.r;
  return mix(Math.min(h, shaped), shaped, smooth(0.86, 1, ld));
}

function adeano(): Def {
  const N = makeNoise(4470), craters: [number, number, number, number, number][] = [[FRESH_CRATER.x, FRESH_CRATER.z, FRESH_CRATER.r, 8.5, 3]];
  for (let i = 0; i < 150; i++) {
    const R = 7 * Math.pow(N.rnd() + 0.004, -0.62), a = N.rnd() * 6.283, d = 60 + Math.sqrt(N.rnd()) * 1000;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (R > 95 || Math.hypot(x - LAVA_LAKE.x, z - LAVA_LAKE.z) < LAVA_LAKE.r * 1.5 + R || Math.hypot(x - 58, z + 44) < R * 1.7) continue;
    craters.push([x, z, R, R * 0.2, R * 0.07]);
  }
  const big: [number, number, number, number, number][] = [
    [LAVA_LAKE.x, LAVA_LAKE.z, LAVA_LAKE.r, 44, 13], [2300, -2900, 1300, 260, 330], [-3900, 900, 2100, 380, 470], [2600, 3200, 1700, 320, 390], [-900, 5200, 2300, 350, 480], [5600, -700, 1500, 300, 420],
  ];
  const plates = (x: number, z: number) => {
    const wx = x + 9 * N.noise(x / 31, z / 31), wz = z + 9 * N.noise(x / 31 + 40, z / 31);
    const c = N.voronoi(wx / 34, wz / 34), t = (c.id - 0.5) * 2;
    const tilt = ((wx / 34 - c.cx) * Math.cos(c.id * 40) + (wz / 34 - c.cy) * Math.sin(c.id * 40)) * 2.6;
    return tilt + t * 0.5 - 1.3 * Math.exp(-Math.pow(c.edge / 0.05, 2));
  };
  return {
    seed: 4470,
    macro(x, z) {
      const wx = x + 260 * N.fbm(x / 1500, z / 1500, 3), wz = z + 260 * N.fbm(x / 1500 + 9, z / 1500, 3);
      let h = 24 * N.fbm(wx / 620, wz / 620, 5) + 60 * smooth(900, 5200, Math.hypot(x, z)) * N.ridged(wx / 1900, wz / 1900, 5);
      for (const [cx, cz, R, d, r] of big) if (Math.abs(x - cx) < R * 3.4 && Math.abs(z - cz) < R * 3.4) h += crater(x + 0.2 * R * N.fbm(x / R * 2.6, z / R * 2.6, 4), z + 0.2 * R * N.fbm(x / R * 2.6 + 7, z / R * 2.6, 4), cx, cz, R, d, r);
      // Vulcano a scudo che alimenta il fiume di lava.
      const vd = Math.hypot(x + 2700, z + 3900);
      h += 1050 * Math.pow(clamp(1 - vd / 3300), 1.7) * (1 + 0.12 * N.fbm(x / 400, z / 400, 4)) - 160 * smooth(330, 160, vd);
      const rv = riverAt(x, z);
      return besideLake(x, z, h, mix(rv.level + 1.5, h, smooth(14, 150, rv.d) * 0.85 + 0.15 * smooth(60, 300, rv.d)));
    },
    detail(x, z, h) {
      for (const [cx, cz, R, d, r] of craters) if (Math.abs(x - cx) < R * 3.4 && Math.abs(z - cz) < R * 3.4) h += crater(x + 0.1 * R * N.noise(x / R * 2, z / R * 2), z, cx, cz, R, d, r);
      // Tumuli: dossi di crosta sollevati dalla lava che ancora scorre sotto.
      const tum = N.ridged(x / 27 + 5, z / 27, 3), lump = Math.max(0, N.noise(x / 13, z / 13 + 3));
      return h + plates(x, z) * (0.95 + 0.6 * N.fbm(x / 210, z / 210, 2)) + 1.9 * N.fbm(x / 24, z / 24, 4) + 1.5 * tum * tum * lump;
    },
    erosion: { near: 90_000, far: 90_000, strength: 0.5, talus: 0.95 },
    finish(x, z, h) {
      const rv = riverAt(x, z), w = 6.5 + 2.6 * N.noise(x / 37, z / 37), wob = 2.2 * N.noise(x / 11, z / 11);
      const levee = rv.level + 1.7 * Math.exp(-Math.pow((rv.d - w - 3) / 3.4, 2)) + Math.max(0, rv.d - w - 3) * 0.12;
      h = besideLake(x, z, h, mix(levee, h, smooth(w + 2, w + 16, rv.d + wob)));
      if (rv.d + wob * 0.6 < w) h = rv.level - 0.15;
      const ld = Math.hypot(x - LAVA_LAKE.x, z - LAVA_LAKE.z);
      if (ld < LAVA_LAKE.r * 1.05 && h < LAVA_LAKE.level) h = LAVA_LAKE.level;
      return h;
    },
    mask(x, z, h, sed) {
      const rv = riverAt(x, z), w = 6.5 + 2.6 * N.noise(x / 37, z / 37), wob = 2.2 * N.noise(x / 11, z / 11);
      const ld = Math.hypot(x - LAVA_LAKE.x, z - LAVA_LAKE.z), inLake = ld < LAVA_LAKE.r * 1.05 && h <= LAVA_LAKE.level + 0.02;
      const river = 1 - smooth(w - 1.6, w + 0.6, rv.d + wob * 0.6), e = 6;
      const cu = (a: number, b: number) => N.noise(a / 60, b / 60);
      let fx = (cu(x, z + e) - cu(x, z - e)) * 5, fz = -(cu(x + e, z) - cu(x - e, z)) * 5;
      if (river > 0) { fx = mix(fx * 0.3, rv.dx, river); fz = mix(fz * 0.3, rv.dz, river); }
      return [clamp(fx * 0.5 + 0.5), clamp(fz * 0.5 + 0.5), Math.max(river, inLake ? 1 : 0), clamp(sed * 1.4)];
    },
    farMask(x, z) {
      const vd = Math.hypot(x + 2700, z + 3900), a = Math.atan2(z + 3900, x + 2700);
      const vein = N.ridged(a * 2.6 + 0.0004 * vd, vd / 2600, 3);
      return clamp(smooth(0.72, 0.9, vein) * smooth(2500, 500, vd) * smooth(120, 330, vd) + smooth(300, 180, vd));
    },
  };
}

function archeano(): Def {
  const N = makeNoise(3430);
  // Distanza con segno dalla linea di costa: positiva verso l'entroterra.
  const shore = (x: number, z: number) => (x * 0.94 + z * 0.34) - 8 - 34 * Math.sin(z / 150 + 0.6) - 46 * N.fbm(x / 420, z / 420, 3) - 9 * N.fbm(x / 46, z / 46, 3);
  const isles: [number, number, number, number][] = [[-3300, -5200, 2300, 1250], [-5900, -2700, 1500, 640], [-1050, -3050, 520, 150], [-2100, -1500, 330, 74], [5200, -5600, 2600, 900]];
  return {
    seed: 3430,
    macro(x, z) {
      const s = shore(x, z);
      let h = s < 0 ? -1.1 * (1 - Math.exp(s / 34)) + s * 0.028 : 1.15 * smooth(0, 74, s) + 2.6 * smooth(70, 120, s);
      const hill = N.ridged((x + 70 * N.noise(x / 300, z / 300)) / 520, z / 520, 6), inland = smooth(105, 560, s);
      h += inland * (150 * hill * hill * (0.65 + 0.7 * N.fbm(x / 1300, z / 1300 + 5, 2)) + 16 * N.fbm(x / 130, z / 130, 4)) + smooth(900, 4600, s) * 260 * N.ridged(x / 2300, z / 2300, 5);
      h = Math.max(h, -46);
      // Isole vulcaniche: il profilo si incava verso la cima, come nei coni reali.
      for (const [cx, cz, R, H] of isles) {
        const a = Math.atan2(z - cz, x - cx), d = Math.hypot(x - cx, z - cz) / R * (1 + 0.14 * N.noise(Math.cos(a) * 2 + cx, Math.sin(a) * 2));
        if (d < 1.1) { const c = H * Math.pow(clamp(1 - d), 1.9) * (1 + 0.16 * N.ridged(a * 3, d * 2, 3)) - H * 0.1 * smooth(0.09, 0.04, d) - 24 * smooth(0.6, 1.1, d); h = smax(h, c, 14); }
      }
      return h;
    },
    detail(x, z, h) {
      const s = shore(x, z);
      // Scogli di lave a cuscino e canali di marea sulla piana.
      const reef = N.ridged(x / 44 + 3, z / 44, 4), rz = smooth(-130, -45, s) * smooth(34, -16, s);
      h += rz * 4.2 * smooth(0.62, 0.95, reef) * smooth(0.0, 0.5, N.noise(x / 120 + 5, z / 120) + 0.25);
      const flat = smooth(-26, 4, s) * smooth(96, 58, s);
      h -= flat * 0.62 * smooth(0.55, 0.85, N.ridged(x / 38, z / 38 + 11, 3));
      h += flat * 0.2 * N.fbm(x / 13, z / 13, 3) + (1 - flat) * smooth(20, 200, s) * 1.6 * N.fbm(x / 19, z / 19, 4);
      return h;
    },
    erosion: { near: 420_000, far: 260_000, strength: 1, talus: 0.9 },
    finish(x, z, h) {
      // Cuesta: il fronte sale a gradoni, uno per banco di selce, e scende dolce dall'altra parte.
      const S = IRON_SCARP, c = Math.cos(S.angle), n = Math.sin(S.angle), u = (x - S.x) * n + (z - S.z) * c, v = (x - S.x) * c - (z - S.z) * n + 5 * N.fbm(u / 23, 4, 3) + 1.2 * N.noise(x / 3.1, z / 3.1);
      const along = smooth(S.length, S.length * 0.45, Math.abs(u) + 9 * N.noise(u / 17, 9));
      if (along > 0 && v > -8 && v < 90) {
        const up = clamp((v + 3) / 7) * 6, step = (Math.floor(up) + smooth(0.62, 0.98, up - Math.floor(up))) / 6;
        h += S.height * along * step * smooth(80, 6, v) * (0.8 + 0.3 * N.fbm(u / 31, 2, 3));
      }
      // Terrazze di geyserite: ogni pozza poggia su un cono con orlo rialzato.
      const ring = (p: Pool) => { const a = Math.atan2(z - p.z, x - p.x); return Math.hypot(x - p.x, z - p.z) * (1 + 0.16 * N.noise(Math.cos(a) * 1.6 + p.x, Math.sin(a) * 1.6)); };
      const bowl = (p: Pool, d: number) => p.level + 0.12 - 2.6 * smooth(p.r, p.r * 0.25, d);
      for (const p of HOT_SPRINGS) {
        const d = ring(p);
        if (d > p.r * 5) continue;
        // L'orlo resta sopra il pelo dell'acqua fin oltre il taglio della superficie (uCut in water.ts).
        const t = (d - p.r * 1.5) / 1.5, step = (Math.floor(t) + smooth(0.55, 1, t - Math.floor(t))) * 1.5;
        const cone = p.level + 0.16 - Math.max(0, step) * 0.22;
        h = mix(cone, h, smooth(p.r * 2.4, p.r * 4.6, d));
      }
      // Seconda passata: il cono di una vicina non deve tagliare l'orlo di nessuna pozza.
      for (const p of HOT_SPRINGS) { const d = ring(p); if (d < p.r * 2) h = d < p.r ? bowl(p, d) : mix(p.level + 0.16, h, smooth(p.r * 1.5, p.r * 2, d)); }
      return h;
    },
    mask(x, z, h, sed, flow) {
      const s = shore(x, z);
      let spring = 0;
      for (const p of HOT_SPRINGS) spring = Math.max(spring, smooth(p.r * 4.2, p.r * 1.0, Math.hypot(x - p.x, z - p.z) * (1 + 0.25 * N.noise(x / 7, z / 7))));
      const mat = smooth(-0.9, -0.1, h) * smooth(1.35, 0.7, h) * smooth(-0.25, 0.3, N.fbm(x / 26, z / 26, 4) + 0.15) * smooth(120, 80, s);
      return [clamp(-s / 160), clamp(spring), clamp(mat), clamp(sed * 0.9 + flow * 0.004)];
    },
    farMask: () => 0,
  };
}

function proterozoico(): Def {
  const N = makeNoise(650);
  // Banchi duri e teneri alternati: le pareti cedono a gradoni.
  const strata = (h: number, x: number, z: number) => {
    const u = (h + 5 * N.noise(x / 260, z / 260)) / 19, i = Math.floor(u), f = u - i;
    return (i + smooth(0.32, 0.86, f)) * 19;
  };
  const valley = (z: number) => 34 * Math.sin(z / 240);
  const mesa = (x: number, z: number) => {
    const wx = x + 60 * N.fbm(x / 230, z / 230, 4), wz = z + 60 * N.fbm(x / 230 + 4, z / 230, 4);
    const v = Math.abs(wx - valley(z)) - mix(250, 118, smooth(150, -520, z));
    return smooth(0, 150, v + 70 * N.fbm(wx / 170, wz / 170, 3)) * (0.75 + 0.5 * N.fbm(wx / 520 + 3, wz / 520, 3));
  };
  const crev = (x: number, z: number) => {
    // Crepacci arcuati, trasversali al flusso del ghiacciaio.
    const g = smooth(-300, -350, z) * smooth(-900, -700, z) * smooth(105, 70, Math.abs(x - valley(z)));
    const w = z + 0.0028 * (x - valley(z)) ** 2 + 11 * N.fbm(x / 60, z / 60, 3), c = Math.abs(((w / 27) % 1 + 1) % 1 - 0.5) * 27;
    return g * smooth(1.7, 0.7, c + 1.4 * N.noise(x / 24, z / 24)) * smooth(-0.1, 0.25, N.noise(x / 70 + 8, z / 70));
  };
  /** Quota della roccia e del ghiaccio, separate: la superficie è la più alta delle due. */
  const parts = (x: number, z: number) => {
    const r = Math.hypot(x, z), m = mesa(x, z);
    let rock = 175 * m + 26 * m * N.ridged(x / 240, z / 240, 5);
    rock = mix(rock, strata(rock, x, z), 0.82);
    rock += smooth(1100, 4200, r + 900 * N.noise(x / 1900, z / 1900)) * (720 * Math.pow(N.ridged(x / 2700 + 1, z / 2700, 6), 1.7) - 60);
    // Lingua glaciale con fronte a falesia verso il mare gelato.
    const ax = Math.min(Math.abs(x - valley(z)), 170), front = -296 + 26 * N.fbm(x / 60, 3, 3) + 0.0016 * ax * ax;
    const gl = smooth(front + 5, front - 7, z) * (33 + 0.05 * clamp(front - z, 0, 2600)) * (1 - 0.35 * smooth(40, 150, ax)) * smooth(1500, 420, Math.abs(x - valley(z)));
    return { rock: rock - 14, ice: 2.6 + 1.5 * N.fbm(x / 190, z / 190, 3) + gl };
  };
  const rockness = (x: number, z: number) => { const { rock, ice } = parts(x, z); return smooth(-4, 3, rock - ice); };
  return {
    seed: 650,
    macro(x, z) { const { rock, ice } = parts(x, z); return smax(rock, ice, 7); },
    detail(x, z, h) {
      const flat = smooth(16, 6, h);
      // Sastrugi: creste di neve scolpite dal vento lungo un'unica direzione.
      const a = x * 0.86 + z * 0.51, b = -x * 0.51 + z * 0.86;
      h += (0.34 * N.ridged(a / 21, b / 5.2, 3) + 0.1 * N.ridged(a / 6, b / 1.7, 2)) * mix(0.55, 1, flat);
      const ridge = N.ridged(x / 150 + 2, z / 150, 3);
      return h + flat * 0.75 * smooth(0.8, 0.97, ridge) * (0.35 + N.voronoi(x / 2.6, z / 2.6).id);
    },
    erosion: { near: 120_000, far: 260_000, strength: 0.55, talus: 1.5 },
    finish(x, z, h) {
      h -= 13 * crev(x, z);
      for (const p of MELT_PONDS) {
        const a = Math.atan2(z - p.z, x - p.x), d = Math.hypot(x - p.x, z - p.z) * (1 + 0.3 * N.noise(Math.cos(a) * 1.5 + p.x, Math.sin(a) * 1.5) + 0.06 * N.noise(x / 2.4, z / 2.4));
        if (d > p.r * 3) continue;
        const lip = p.level + 0.24 + 0.05 * (d - p.r);
        h = d < p.r ? p.level + 0.24 - 1.5 * smooth(p.r, p.r * 0.55, d) - 0.3 * smooth(p.r, p.r * 0.9, d) : Math.max(mix(lip, h, smooth(p.r, p.r * 2.8, d)), p.level + 0.12 - 2 * smooth(p.r * 2.4, p.r * 3, d));
      }
      return h;
    },
    mask(x, z) {
      const a = x * 0.86 + z * 0.51, b = -x * 0.51 + z * 0.86;
      let pond = 0;
      for (const p of MELT_PONDS) pond = Math.max(pond, smooth(p.r * 2.1, p.r * 0.9, Math.hypot(x - p.x, z - p.z) * (1 + 0.3 * N.noise(x / 6, z / 6))));
      const scour = smooth(0.02, 0.34, N.fbm(a / 78, b / 30, 4)), m = mesa(x, z);
      return [clamp(pond), clamp(crev(x, z)), clamp(Math.max(scour * smooth(0.35, 0.1, m), pond, crev(x, z))), rockness(x, z)];
    },
    farMask: rockness,
  };
}

function cambriano(): Def {
  const N = makeNoise(518);
  // Distanza con segno dalla riva: positiva verso l'entroterra, il mare è davanti (-z).
  const shore = (x: number, z: number) => z - 4 - 26 * Math.sin(x / 165 + 0.5) - 46 * N.fbm(x / 330, z / 330, 3) - 13 * N.fbm(x / 58, z / 58, 3);
  /** Pianura deltizia a destra: senza piante a trattenere le sponde, i fiumi si dividono in tanti rami bassi. */
  const delta = (x: number) => smooth(70, 300, x + 40 * N.noise(x / 210, 3));
  const strata = (h: number, x: number, z: number, step: number) => { const u = (h + 0.05 * x + 1.4 * N.noise(x / 90, z / 90)) / step, i = Math.floor(u); return (i + smooth(0.45, 0.95, u - i)) * step - 0.05 * x - 1.4 * N.noise(x / 90, z / 90); };
  /** Promontorio di dolomia a sinistra: esce dalle colline e si immerge nel mare. */
  const cape = (x: number, z: number) => {
    const wx = x + 74 * N.fbm(x / 150, z / 150, 4), wz = z + 60 * N.fbm(x / 120 + 6, z / 120, 4), axis = -215 - 0.3 * wz + 34 * Math.sin(wz / 90), across = Math.abs(wx - axis);
    const cut = smooth(0.12, 0.42, N.noise(x / 62 + 3, z / 62)) * smooth(60, -60, wz);
    return smooth(92, 22, across + 30 * smooth(0, -240, wz) + 44 * cut) * smooth(-265, 60, wz);
  };
  const knoll = (x: number, z: number) => {
    let h = 0;
    for (const k of KNOLLS) {
      const a = Math.atan2(z - k.z, x - k.x), d = Math.hypot(x - k.x, z - k.z) / k.r * (1 + 0.5 * N.noise(Math.cos(a) * 1.3 + k.x, Math.sin(a) * 1.3) + 0.3 * N.fbm(x / 11, z / 11, 3)) * (1 + 0.28 * Math.cos(2 * a + k.x));
      if (d < 1.25) h = Math.max(h, k.h * (0.5 * smooth(1.02, 0.84, d) + 0.5 * smooth(0.7, 0.4, d)) * (0.86 + 0.28 * N.fbm(x / 8, z / 8, 3)));
    }
    return h;
  };
  const sea = (d: number) => -(1.5 * (1 - Math.exp(-d / 22)) + 5.6 * smooth(24, 118, d) + 3.4 * smooth(110, 330, d) + 4 * smooth(330, 900, d) + 24 * smooth(1200, 4200, d));
  return {
    seed: 518,
    macro(x, z) {
      const s = shore(x, z), D = delta(x);
      if (s < 0) return Math.max(sea(-s), sea(-s) + 34 * cape(x, z) - 1.5 * smooth(0, 0.1, cape(x, z)));
      const wx = x + 80 * N.noise(x / 310, z / 310), hill = N.ridged(wx / 560 + 2, z / 560, 6), inland = smooth(120 + 420 * D, 620 + 900 * D, s);
      let h = mix(1.35 * smooth(0, 16, s) + 1.5 * smooth(16, 110, s), 0.55 * smooth(0, 30, s) + 0.5 * smooth(30, 700, s), D);
      h += inland * (125 * hill * hill * (0.6 + 0.8 * N.fbm(x / 1200, z / 1200 + 5, 2)) + 12 * N.fbm(x / 140, z / 140, 4)) + smooth(1100, 5200, s) * 640 * Math.pow(N.ridged(x / 2500 + 4, z / 2500, 6), 1.5);
      const c = cape(x, z);
      return Math.max(h, h + 34 * c - 1.5 * smooth(0, 0.1, c));
    },
    detail(x, z, h) {
      const s = shore(x, z), under = smooth(-14, -50, s), c = cape(x, z);
      if (c > 0.02) h = mix(h, strata(h, x, z, 2.6), 0.8 * smooth(0.02, 0.2, c)) + c * 1.2 * N.fbm(x / 9, z / 9, 4);
      // Dune di sabbia sommerse, con la cresta di traverso al moto delle onde.
      h += under * (1 - smooth(0.02, 0.15, c)) * (0.17 * N.ridged(x / 38 + 0.6 * N.noise(x / 30, z / 30), z / 8.5, 2) + 0.35 * N.fbm(x / 31, z / 31, 4));
      const flat = smooth(0, 9, s) * smooth(260, 60, s) * (1 - smooth(0.02, 0.15, c));
      return h + flat * 0.22 * N.fbm(x / 17, z / 17, 4) + smooth(180, 500, s) * 1.5 * N.fbm(x / 21, z / 21, 4);
    },
    erosion: { near: 260_000, far: 300_000, strength: 0.9, talus: 0.95 },
    finish(x, z, h) {
      const s = shore(x, z), D = delta(x);
      // Rami del delta: scavati sotto il livello del mare, che li riempie.
      if (D > 0 && s > -40 && s < 760) {
        const w = x + 44 * N.fbm(x / 170, z / 170, 3), a = N.ridged(w / 74, z / 420, 2), b = N.ridged(w / 33 + 9, z / 210, 2);
        const arm = Math.max(smooth(0.7, 0.88, a), 0.72 * smooth(0.74, 0.9, b));
        h = mix(h, Math.min(h, -0.42 + 0.0006 * s), D * arm * smooth(760, 560, s) * smooth(-40, 0, s));
      }
      const k = knoll(x, z);
      return k > 0 ? h + mix(k, strata(k + 40, x, z, 0.62) - 40, 0.6) : h;
    },
    mask(x, z, h, sed, flow) {
      const s = shore(x, z), k = knoll(x, z), c = cape(x, z), near = KNOLLS.reduce((m, q) => Math.max(m, smooth(q.r * 2.1, q.r * 0.8, Math.hypot(x - q.x, z - q.z))), 0);
      const garden = Math.max(near * smooth(-0.35, 0.25, N.fbm(x / 9, z / 9, 3) + 0.12), 0.32 * smooth(0.12, 0.4, N.fbm(x / 34 + 4, z / 34, 3)), 0.7 * smooth(0.1, 0.4, c)) * smooth(-1.7, -3.2, h);
      const mat = Math.max(smooth(0.02, 0.32, N.fbm(x / 23, z / 23, 4)) * smooth(-2.4, -4.5, h), 0.75 * smooth(0.04, 0.3, N.fbm(x / 19 + 8, z / 19, 4)) * delta(x) * smooth(0.55, 0.15, Math.abs(h - 0.25)));
      return [clamp(-s / 160), clamp(garden), clamp(mat), clamp(Math.max(smooth(0.25, 0.9, k), smooth(0.04, 0.16, c), sed * 0.3 + flow * 0.002))];
    },
    farMask: () => 0,
  };
}

function ordoviciano(): Def {
  const N = makeNoise(450);
  // Distanza con segno dalla riva: positiva verso l'entroterra, il mare è davanti (-z).
  const shore = (x: number, z: number) => z - 2 + 22 * Math.sin(x / 190 - 0.4) - 40 * N.fbm(x / 300, z / 300, 3) - 15 * N.fbm(x / 52, z / 52, 3);
  /** Banchi di calcare sottili e piatti, separati da livelli di marna più teneri: tanti gradini bassi. */
  const beds = (h: number, x: number, z: number, step: number) => { const w = 0.012 * x + 0.5 * N.noise(x / 80, z / 80), u = (h + w) / step, i = Math.floor(u); return (i + smooth(0.55, 0.93, u - i)) * step - w; };
  /** Dove il calcare affiora: lastroni sulla riva e una falesia bassa a sinistra che finisce in acqua. */
  const ledge = (x: number, z: number) => smooth(0.02, 0.3, N.fbm(x / 95 + 3, z / 95, 4) + 0.5 * smooth(-40, -190, x) - 0.35 * smooth(20, 120, x));
  const reef = (x: number, z: number) => {
    let h = 0;
    for (const k of REEFS) {
      const a = Math.atan2(z - k.z, x - k.x), d = Math.hypot(x - k.x, z - k.z) / k.r * (1 + 0.42 * N.noise(Math.cos(a) * 1.5 + k.x, Math.sin(a) * 1.5) + 0.34 * N.fbm(x / 9, z / 9, 3)) * (1 + 0.24 * Math.cos(2 * a + k.z));
      if (d < 1.2) h = Math.max(h, k.h * smooth(1.08, 0.35, d) * (0.8 + 0.5 * N.fbm(x / 6, z / 6, 3)));
    }
    return h;
  };
  // Il fondale vero scendeva di pochi decimetri al chilometro: qui la rampa è accorciata per poterla percorrere a piedi.
  const sea = (d: number) => -(1.3 * (1 - Math.exp(-d / 18)) + 5.4 * smooth(16, 92, d) + 4.4 * smooth(84, 210, d) + 3 * smooth(230, 620, d) + 20 * smooth(1400, 5200, d));
  return {
    seed: 450,
    macro(x, z) {
      const s = shore(x, z);
      if (s < 0) return sea(-s) + 0.9 * smooth(0.5, 1, ledge(x, z)) * smooth(-60, -6, s);
      // Tavolato basso e carsico, poi, lontanissime, le montagne taconiche che si stanno alzando.
      const L = ledge(x, z), low = 1.1 * smooth(0, 14, s) + 1.6 * smooth(14, 120, s) + L * (2.6 * smooth(3, 22, s) + 3.4 * smooth(40, 150, s)), inland = smooth(140, 900, s);
      return low + inland * (26 * N.fbm(x / 420 + 7, z / 420, 5) + 22) + smooth(2400, 6400, s) * (820 * N.ridged((x + 700 * N.fbm(x / 1800, z / 1800, 3)) / 3400 + 2, z / 3400, 6) + 520 * (0.5 + N.fbm(x / 1500 + 3, z / 1500, 5)));
    },
    detail(x, z, h) {
      const s = shore(x, z), under = smooth(-12, -46, s), L = ledge(x, z), land = smooth(-10, 4, s);
      h = mix(h, beds(h, x, z, 0.62), Math.max(land * L, 0.5 * land * smooth(160, 420, s)) * 0.92);
      // Solchi di dissoluzione nel calcare e pozze fra i lastroni.
      h -= land * L * smooth(230, 60, s) * (0.3 * smooth(0.72, 0.95, N.ridged(x / 8.5, z / 8.5 + 4, 3)) + 0.45 * smooth(0.12, 0.4, N.noise(x / 13 + 9, z / 13)) * smooth(16, 4, s));
      h += under * (0.14 * N.ridged(x / 33 + 0.6 * N.noise(x / 30, z / 30), z / 7.5, 2) + 0.5 * N.fbm(x / 27, z / 27, 4));
      return h + (1 - land * L) * smooth(0, 10, s) * 0.26 * N.fbm(x / 15, z / 15, 4) + smooth(200, 520, s) * 1.2 * N.fbm(x / 23, z / 23, 4);
    },
    erosion: { near: 150_000, far: 420_000, strength: 0.9, talus: 0.9 },
    finish(x, z, h) { return h + reef(x, z); },
    mask(x, z, h, sed, flow) {
      const s = shore(x, z), k = reef(x, z), L = ledge(x, z), wetland = clamp(flow * 0.006) + 0.95 * smooth(-0.12, 0.42, N.fbm(x / 21 + 5, z / 21, 5)), deep = smooth(-1.5, -3, h);
      const near = REEFS.reduce((m, q) => Math.max(m, smooth(q.r * 2.4, q.r * 0.7, Math.hypot(x - q.x, z - q.z))), 0);
      // Sotto: il prato di gigli di mare. Sopra: dove l'acqua dolce ristagna e il verde attecchisce.
      const garden = h < 0 ? Math.max(near * smooth(-0.45, 0.15, N.fbm(x / 10, z / 10, 3) + 0.1), 0.75 * smooth(-0.02, 0.3, N.fbm(x / 38 + 4, z / 38, 3))) * deep : wetland * smooth(0.45, 1.1, h) * smooth(400, 160, s);
      const mat = h < 0 ? smooth(0.05, 0.34, N.fbm(x / 21, z / 21, 4)) * smooth(-2, -4, h) : garden;
      return [clamp(-s / 160), clamp(garden), clamp(mat), clamp(Math.max(smooth(0.15, 0.7, k), L * smooth(-34, -4, s) * smooth(420, 200, s), 0.7 * smooth(180, 420, s) * smooth(-0.1, 0.25, N.fbm(x / 60, z / 60, 3)), sed * 0.2))];
    },
    farMask: () => 0,
  };
}

/** Una costa composta: valle verde con un canale di marea, laguna, barra di stromatoliti, pendio verso il mare aperto. */
function siluriano(): Def {
  const N = makeNoise(422);
  /** Due promontori chiudono la baia ai lati; più lontano la costa avanza ancora e fa da quinta all'orizzonte. */
  const capes = (x: number) => 205 * smooth(84, 235, -x) + 150 * smooth(128, 300, x) + 1900 * smooth(620, 3200, -x) + 700 * smooth(1500, 4200, x);
  const shore = (x: number, z: number) => z - 6 + capes(x) + 13 * Math.sin(x / 150 + 0.9) - 30 * N.fbm(x / 280, z / 280, 3) - 9 * N.fbm(x / 46, z / 46, 3);
  const axis = (z: number) => 14 * Math.sin(z / 85 + 0.4);
  /** Quanto si è fuori dal fondovalle, in metri: negativo sul piano. */
  const flank = (x: number, z: number, s: number) => Math.abs(x - axis(z)) - mix(66, 38, smooth(20, 220, s)) - 30 * smooth(46, -10, s) - 22 * N.fbm(x / 70 + 5, z / 70, 3);
  /** Canale di marea: il letto sta sotto il livello del mare, che lo riempie da solo. */
  const creek = (x: number, z: number, s: number) => {
    const w = 1.5 + 0.7 * N.fbm(z / 14, 3.3, 2) + 3 * smooth(30, -8, s), d = Math.abs(x - axis(z) - 9 * Math.sin(z / 19) - 3.5 * Math.sin(z / 8.3 + 1.3));
    return { d: Math.max(0, d - w), k: smooth(w + 2.4, w - 0.4, d) * smooth(-16, -2, s) * smooth(330, 200, s) };
  };
  const lagoon = (d: number) => -(0.45 * (1 - Math.exp(-d / 9)) + 1.5 * smooth(16, 50, d) * smooth(BAR.at - BAR.half + 3, 66, d) - 0.34 * Math.exp(-(((d - BAR.at) / 10) ** 2)));
  const outer = (d: number) => -(1.1 * smooth(116, 131, d) + 5.2 * smooth(122, 184, d) + 2.6 * smooth(170, 262, d) + 3.2 * smooth(262, 700, d) + 20 * smooth(1400, 5200, d));
  const onBar = (d: number) => smooth(BAR.at - BAR.half - 5, BAR.at - BAR.half + 5, d) * smooth(BAR.at + BAR.half + 5, BAR.at + BAR.half - 5, d);
  const pass = (x: number, z: number) => BAR.passes.reduce((m, p) => Math.max(m, smooth(9.5, 2.5, Math.abs(x - p - 5 * Math.sin(z / 11 + p)) + 7 * N.fbm(x / 9, z / 9 + p, 3))), 0);
  const knoll = (x: number, z: number) => {
    let h = 0;
    for (const k of CORAL_KNOLLS) {
      const a = Math.atan2(z - k.z, x - k.x), d = Math.hypot(x - k.x, z - k.z) / k.r * (1 + 0.4 * N.noise(Math.cos(a) * 1.5 + k.x, Math.sin(a) * 1.5) + 0.34 * N.fbm(x / 8, z / 8, 3));
      if (d < 1.2) h = Math.max(h, k.h * smooth(1.08, 0.35, d) * (0.8 + 0.5 * N.fbm(x / 6, z / 6, 3)));
    }
    return h;
  };
  return {
    seed: 422,
    macro(x, z) {
      const s = shore(x, z);
      if (s < 0) return lagoon(-s) + outer(-s);
      const q = flank(x, z, s), hill = smooth(0, 170, q) * (24 + 46 * (0.5 + N.fbm(x / 240 + 3, z / 240, 4))) + smooth(120, 700, q) * 60 * (0.4 + N.fbm(x / 520, z / 520 + 6, 4));
      const inland = smooth(260, 1500, s) * (70 + 150 * (0.45 + N.fbm(x / 900, z / 900 + 2, 4))) + smooth(2600, 6800, s) * (760 * N.ridged((x + 600 * N.fbm(x / 1700, z / 1700, 3)) / 3100 + 5, z / 3100, 6) + 260);
      return 0.42 * smooth(0, 9, s) + 0.0035 * s + 0.045 * Math.max(0, s - 170) * smooth(170, 260, s) + hill * smooth(2, 80, s) + inland;
    },
    detail(x, z, h) {
      const s = shore(x, z), d = -s, dry = smooth(0, 10, s), q = flank(x, z, s);
      h += dry * (0.13 * N.fbm(x / 9, z / 9, 4) + 0.05 * N.fbm(x / 2.6, z / 2.6, 2)) + dry * smooth(0, 60, q) * (3.2 * N.fbm(x / 36, z / 36, 5) + 1.4 * N.ridged(x / 60 + 2, z / 60, 4));
      h += smooth(4, 14, d) * (0.1 * N.fbm(x / 13, z / 13, 3) + 0.24 * onBar(d) * N.fbm(x / 7.5, z / 7.5, 3) + smooth(125, 175, d) * 0.5 * N.fbm(x / 25, z / 25, 4));
      return h;
    },
    erosion: { near: 130_000, far: 420_000, strength: 0.85, talus: 0.75 },
    finish(x, z, h) {
      const s = shore(x, z), d = -s;
      if (d > 0) return mix(h, Math.min(h, -1.3 - 0.25 * N.fbm(x / 6, z / 6, 2)), pass(x, z) * smooth(BAR.at - BAR.half - 16, BAR.at - BAR.half + 6, d) * smooth(BAR.at + BAR.half + 12, BAR.at + BAR.half - 6, d)) + knoll(x, z);
      const c = creek(x, z, s), floor = 0.2 + 0.07 * N.fbm(x / 5, z / 5, 2);
      if (s > 5) h = Math.max(h, floor);
      return mix(h, mix(Math.min(h, -0.42 + 0.12 * N.fbm(x / 3, z / 3, 2)), h - 0.4, smooth(130, 190, s)), c.k);
    },
    mask(x, z, h, sed, flow) {
      const s = shore(x, z), d = -s, k = knoll(x, z), q = flank(x, z, s), patch = N.fbm(x / 11, z / 11, 3), wide = N.fbm(x / 34 + 4, z / 34, 3);
      const near = CORAL_KNOLLS.reduce((m, p) => Math.max(m, smooth(p.r * 2.2, p.r * 0.7, Math.hypot(x - p.x, z - p.z))), 0);
      // Sopra: dove l'acqua ristagna il verde è fitto, poi si dirada salendo. Sotto: il fondo duro della barra e dei coralli.
      const wet = Math.max(smooth(15, 1, creek(x, z, s).d) * smooth(-0.55, 0, patch), smooth(-0.1, 0.22, wide + 0.5 * patch), flow * 0.006), up = smooth(26, 2, h) * smooth(70, -5, q);
      const green = wet * Math.max(up, 0.3 * smooth(90, 20, h)) * smooth(0.12, 0.3, h) * smooth(3, 12, s) * smooth(520, 260, s);
      const hard = d < 135 ? onBar(d) * (1 - pass(x, z)) * smooth(-0.12, 0.16, patch + 0.35 * wide) : Math.max(near * smooth(-0.45, 0.15, patch + 0.1), 0.55 * smooth(0.02, 0.3, wide)) * smooth(-2.2, -3.4, h);
      const mat = d > 0 ? (d < 135 ? Math.max(onBar(d) * smooth(-0.3, 0.1, patch), smooth(0.02, 0.3, wide) * smooth(2, 10, d) * 0.9) : 0.6 * smooth(0.1, 0.35, patch) * smooth(-2.4, -4, h)) : Math.max(green, smooth(-0.35, 0.2, patch) * up * smooth(3, 14, s) * 0.8);
      return [clamp((d - BAR.at + 5) / 160), clamp(d > 0 ? hard : green), clamp(mat), clamp(Math.max(smooth(0.12, 0.6, k), 0.55 * onBar(d) * (1 - pass(x, z)), smooth(20, 90, q) * smooth(20, 60, s) * smooth(-0.05, 0.3, N.fbm(x / 48, z / 48, 4)), sed * 0.12))];
    },
    farMask: () => 0,
  };
}

/** Una costa composta: pianura alluvionale rossa con un fiume, estuario fangoso chiuso da rive boscose, scogliere sul pendio. */
function devoniano(): Def {
  const N = makeNoise(372);
  const capes = (x: number) => 165 * smooth(92, 250, -x) + 140 * smooth(104, 280, x) + 1700 * smooth(700, 3200, -x) + 900 * smooth(1300, 4200, x);
  const shore = (x: number, z: number) => z - MOUTH + capes(x) + 8 * Math.sin(x / 90 + 0.5) - 20 * N.fbm(x / 230, z / 230, 3) - 8 * N.fbm(x / 42, z / 42, 3);
  /** Distanza dal letto del fiume, in metri: negativa dentro. Verso la foce si allarga a imbuto. */
  const bank = (x: number, z: number, s: number) => Math.abs(x - riverX(z)) - 12 - 2.2 * N.fbm(x / 17, z / 17, 3) - 15 * smooth(52, -12, s);
  const bay = (d: number) => -(0.4 * (1 - Math.exp(-d / 5)) + 1.25 * smooth(4, 44, d) + 0.55 * smooth(40, 95, d));
  const outer = (d: number) => -(2.9 * smooth(96, 150, d) + 3.9 * smooth(138, 232, d) + 3.2 * smooth(232, 430, d) + 24 * smooth(1400, 5200, d));
  /** Conche in cui l'acqua ristagna fra gli alberi. */
  const pond = (x: number, z: number, s: number) => smooth(0.17, 0.34, N.fbm(x / 41 + 3, z / 41, 3)) * smooth(26, 54, s) * smooth(330, 240, s) * smooth(5, 13, Math.hypot(x - 9, z - 128) / 1.6);
  const burnt = (x: number, z: number) => smooth(1.12, 0.62, Math.hypot(x - BURN.x, z - BURN.z) / BURN.r + 0.6 * N.fbm(x / 24, z / 24, 3));
  const reef = (x: number, z: number) => {
    let h = 0;
    for (const k of DEVON_REEFS) {
      const a = Math.atan2(z - k.z, x - k.x), d = Math.hypot(x - k.x, z - k.z) / k.r * (1 + 0.42 * N.noise(Math.cos(a) * 1.5 + k.x, Math.sin(a) * 1.5) + 0.36 * N.fbm(x / 10, z / 10, 3));
      if (d < 1.2) h = Math.max(h, k.h * (0.62 * smooth(1.08, 0.7, d) + 0.38 * smooth(0.75, 0.3, d)) * (0.78 + 0.55 * N.fbm(x / 6.5, z / 6.5, 3)));
    }
    return h;
  };
  return {
    seed: 372,
    macro(x, z) {
      const s = shore(x, z);
      if (s < 0) return bay(-s) + outer(-s);
      // Pianura bassa per centinaia di metri; molto più in là le montagne da cui scende il fango rosso.
      const plain = 0.75 * smooth(0, 11, s) + 0.35 * smooth(20, 120, s) + 0.02 * Math.max(0, s - 420), roll = smooth(380, 1300, s) * (18 + 60 * (0.45 + N.fbm(x / 620, z / 620 + 4, 4)));
      return plain + roll + smooth(2300, 6600, s) * (900 * N.ridged((x + 600 * N.fbm(x / 1700, z / 1700, 3)) / 3300 + 1, z / 3300, 6) + 240);
    },
    detail(x, z, h) {
      const s = shore(x, z), d = -s, dry = smooth(0, 12, s);
      h += dry * (0.24 * N.fbm(x / 13, z / 13, 4) + 0.06 * N.fbm(x / 3, z / 3, 2)) + smooth(420, 900, s) * 3.5 * N.fbm(x / 60, z / 60, 5);
      h += smooth(4, 16, d) * (0.16 * N.fbm(x / 15, z / 15, 3) + 0.3 * smooth(12, 60, d) * N.fbm(x / 38 + 2, z / 38, 3) + smooth(110, 170, d) * 0.6 * N.fbm(x / 24, z / 24, 4));
      return h;
    },
    erosion: { near: 60_000, far: 420_000, strength: 0.6, talus: 0.75 },
    finish(x, z, h) {
      const s = shore(x, z), d = -s, q = bank(x, z, s);
      if (d > 0) h += reef(x, z);
      // Argini appena più alti del bosco, come lungo ogni fiume che esonda.
      if (s > 0) h = Math.max(h, 0.3) + 0.4 * smooth(16, 5, q) * smooth(-2, 4, q) * smooth(6, 30, s);
      if (s > 0) h = mix(h, Math.min(h, -0.28 + 0.1 * N.fbm(x / 6, z / 6, 2)), pond(x, z, s) * smooth(4, 14, q));
      const bed = mix(-4.35, -2.7, smooth(24, -34, s)) + 0.35 * N.fbm(x / 9, z / 9, 3) + 5.4 * smooth(215, 380, s);
      return mix(h, Math.min(h, bed), smooth(3.5, -7.5, q) * smooth(104, 62, d) * smooth(400, 330, s));
    },
    mask(x, z, h, sed) {
      const s = shore(x, z), d = -s, q = bank(x, z, s), k = reef(x, z), patch = N.fbm(x / 11, z / 11, 3), wide = N.fbm(x / 36 + 4, z / 36, 3), fire = burnt(x, z);
      if (s > 0) {
        // Bosco con radure, fitto lontano dalla riva; cespugli dove il suolo è basso e bagnato.
        const wood = smooth(-0.34, 0.1, wide + 0.25 * patch) * smooth(6, 26, s) * smooth(1, 9, q) * (1 - 0.92 * fire), low = smooth(1.15, 0.45, h) * smooth(0.04, 0.2, h);
        const wet = Math.max(low, 0.75 * smooth(13, 2, q)) * smooth(-0.3, 0.12, patch + 0.4 * wide) * smooth(2, 12, s) * smooth(0.05, 0.2, h) * (1 - fire);
        return [0, clamp(wood), clamp(wet), clamp(fire)];
      }
      const near = DEVON_REEFS.reduce((m, p) => Math.max(m, smooth(p.r * 2, p.r * 0.7, Math.hypot(x - p.x, z - p.z))), 0);
      const hard = Math.max(near * smooth(-0.4, 0.15, patch + 0.1), 0.45 * smooth(0.05, 0.3, wide)) * smooth(-3.6, -4.8, h);
      return [clamp((d - 150) / 160), clamp(hard), clamp(smooth(0.05, 0.32, wide + 0.3 * patch) * smooth(-0.4, -1.2, h) * (d < 120 ? 0.9 : 0.5 * smooth(-3, -5, h))), clamp(Math.max(smooth(0.2, 1, k), sed * 0.12 * smooth(-4, -5, h)))];
    },
    farMask: () => 0,
  };
}

/** Una costa composta e piattissima: foresta di palude con pozze nere, una radura con il suo laghetto, il bosco che il mare ha sommerso. */
function carbonifero(): Def {
  const N = makeNoise(310);
  const capes = (x: number) => 190 * smooth(110, 270, -x) + 150 * smooth(120, 300, x) + 1500 * smooth(700, 3000, -x) + 1000 * smooth(1300, 4200, x);
  const shore = (x: number, z: number) => z - STRAND + capes(x) + 7 * Math.sin(x / 70 + 1.2) - 22 * N.fbm(x / 210, z / 210, 3) - 10 * N.fbm(x / 38, z / 38, 3);
  /** Quanto si è in radura: 1 al centro, 0 nel bosco fitto; in mezzo il bosco si dirada. */
  const glade = (x: number, z: number) => smooth(1.42, 0.78, Math.hypot(x - GLADE.x, z - GLADE.z) / GLADE.r + 0.5 * N.fbm(x / 26, z / 26, 3));
  const mere = (x: number, z: number) => Math.hypot(x - MERE.x, z - MERE.z) / MERE.r + 0.45 * N.fbm(x / 12, z / 12, 3);
  /** Pozze d'acqua ferma fra i tronchi, mai sotto i piedi di chi arriva né attorno ai ceppi. */
  const pond = (x: number, z: number, s: number) => STUMPS.reduce((k, p) => k * smooth(2.5, 6, Math.hypot(x - p.x, z - p.z)), smooth(0.1, 0.26, N.fbm(x / 30 + 3, z / 30, 3)) * smooth(14, 34, s) * smooth(520, 400, s) * smooth(5, 12, Math.hypot(x - SPAWN.carbonifero.x, z - SPAWN.carbonifero.z)) * (1 - glade(x, z)));
  return {
    seed: 310,
    macro(x, z) {
      const s = shore(x, z), d = -s;
      if (s < 0) return -(0.42 * smooth(0, 7, d) + 0.75 * smooth(5, 42, d) + 0.95 * smooth(34, 84, d) + 2.2 * smooth(74, 150, d) + 2.6 * smooth(140, 270, d) + 3.4 * smooth(260, 560, d) + 22 * smooth(1400, 5200, d));
      // Pianura appena sopra il mare per quasi un chilometro; le montagne sono solo un profilo lontano.
      const plain = 0.5 * smooth(0, 9, s) + 0.32 * smooth(18, 130, s) + 0.012 * Math.max(0, s - 500), roll = smooth(520, 1500, s) * (12 + 44 * (0.45 + N.fbm(x / 640, z / 640 + 4, 4)));
      return plain + roll + smooth(2600, 6800, s) * (760 * N.ridged((x + 600 * N.fbm(x / 1700, z / 1700, 3)) / 3300 + 6, z / 3300, 6) + 200);
    },
    detail(x, z, h) {
      const s = shore(x, z), d = -s;
      h += smooth(0, 10, s) * (0.22 * N.fbm(x / 11, z / 11, 4) + 0.09 * N.fbm(x / 2.8, z / 2.8, 2)) + smooth(520, 1000, s) * 3 * N.fbm(x / 60, z / 60, 5);
      return h + smooth(3, 14, d) * (0.13 * N.fbm(x / 12, z / 12, 3) + 0.24 * smooth(20, 80, d) * N.fbm(x / 34 + 2, z / 34, 3));
    },
    erosion: { near: 40_000, far: 420_000, strength: 0.5, talus: 0.75 },
    finish(x, z, h) {
      const s = shore(x, z);
      if (s < 0) return h;
      h = Math.max(h, 0.28 * smooth(0, 5, s));
      h = mix(h, Math.min(h, -0.3 + 0.1 * N.fbm(x / 6, z / 6, 2)), pond(x, z, s));
      const m = mere(x, z);
      return mix(h, Math.min(h, -0.22 - 0.95 * smooth(0.95, 0.35, m)), smooth(1.12, 0.9, m));
    },
    mask(x, z, h) {
      const s = shore(x, z), d = -s, patch = N.fbm(x / 11, z / 11, 3), wide = N.fbm(x / 36 + 4, z / 36, 3);
      if (s > 0) {
        // Bosco, sottobosco dove il suolo è bagnato, e quanto si apre il cielo.
        const open = glade(x, z), wet = Math.max(smooth(0.8, 0.4, h), smooth(1.7, 1.05, mere(x, z))) * smooth(0.05, 0.2, h);
        return [0, clamp(smooth(-0.5, -0.05, wide + 0.25 * patch) * smooth(3, 22, s) * (1 - open)), clamp(wet * smooth(-0.3, 0.12, patch + 0.4 * wide) * smooth(1, 9, s)), clamp(open)];
      }
      // Il bosco sommerso finisce dove il fondale scende: più al largo restano fango e rottami.
      const drowned = smooth(2, 12, d) * smooth(74, 46, d + 14 * wide) * smooth(-0.45, 0.05, patch + 0.3 * wide), field = smooth(0.02, 0.26, wide + 0.35 * patch) * smooth(-1.3, -2, h);
      return [clamp((d - 20) / 160), clamp(drowned), clamp(field), 0];
    },
    farMask: () => 0,
  };
}

/** Una pianura composta, senza mare: fango rosso con qualche pozza, un fiume basso fra i boschi, e lo stesso fiume dopo che si è seccato. */
function permiano(): Def {
  const N = makeNoise(252);
  /** Distanza dal bordo del letto, in metri: negativa dentro. Le due rive ripetono lo stesso disegno: è lo stesso fiume. */
  const bank = (x: number, z: number) => { const d = fromFord(x, z); return Math.abs(d) / Math.hypot(1, 0.29 * Math.cos(x / 31 + 0.35) + 0.36 * Math.cos(x / 13.7 + 2)) - 6.5 - 2.4 * N.fbm(x / 15, d / 15, 3) - 1.5 * smooth(20, 90, Math.abs(x)); };
  const wet = bank, dry = (x: number, z: number) => bank(x, z + DRIED);
  const pond = (x: number, z: number) => RED_PONDS.reduce((m, p) => Math.min(m, Math.hypot(x - p.x, z - p.z) / p.r + 0.5 * N.fbm(x / 9 + p.x, z / 9, 3)), 9);
  const meadow = (x: number, z: number) => smooth(1.35, 0.8, Math.hypot(x - MEADOW.x, (z - MEADOW.z) * 1.1) / MEADOW.r + 0.45 * N.fbm(x / 22, z / 22, 3));
  /** 0 prima della soglia, 1 ben oltre: la pianura sale di un metro, così il letto asciutto resta sopra la falda. */
  const after = (z: number) => smooth(LAST_WOOD + 6, LAST_WOOD - 30, z);
  return {
    seed: 252,
    macro(x, z) {
      const r = Math.hypot(x, z), plain = 0.8 + 1.05 * after(z) + 0.5 * smooth(90, 400, Math.abs(x)) + 0.9 * smooth(190, 420, z), roll = smooth(480, 1500, r) * (10 + 46 * (0.45 + N.fbm(x / 640, z / 640 + 4, 4)));
      return plain + roll + smooth(2600, 6800, r) * (820 * N.ridged((x + 600 * N.fbm(x / 1700, z / 1700, 3)) / 3300 + 2, z / 3300, 6) + 200) * (0.35 + 0.65 * smooth(3000, -3000, z));
    },
    detail(x, z, h) { return h + 0.26 * N.fbm(x / 19, z / 19, 4) + 0.07 * N.fbm(x / 3, z / 3, 2) + smooth(480, 1000, Math.hypot(x, z)) * 3.2 * N.fbm(x / 60, z / 60, 5); },
    erosion: { near: 45_000, far: 420_000, strength: 0.5, talus: 0.75 },
    finish(x, z, h) {
      const q = wet(x, z), k = dry(x, z), p = pond(x, z);
      h = Math.max(h, 0.34 + 0.5 * after(z)) + 0.45 * smooth(13, 4, q) * smooth(-2, 3, q) + 0.5 * smooth(13, 4, k) * smooth(-2, 3, k);
      h = mix(h, Math.min(h, -0.16 - 0.8 * smooth(0.9, 0.3, p)), smooth(1.16, 0.86, p));
      // Il guado: lungo la strada di chi cammina l'acqua arriva al ginocchio, a monte e a valle alla vita.
      h = mix(h, Math.min(h, mix(-0.34, -0.8, smooth(9, 26, Math.abs(x))) + 0.14 * N.fbm(x / 5, z / 5, 3)), smooth(2.6, -2.6, q));
      h = mix(h, Math.min(h, 0.34 + 0.22 * N.fbm(x / 6, (z + DRIED) / 6, 3)), smooth(3.4, -3.2, k));
      const l = Math.hypot((x - LAST_POOL.x) * 0.75, z - LAST_POOL.z) / LAST_POOL.r + 0.4 * N.fbm(x / 4, z / 4, 3);
      return mix(h, Math.min(h, -0.17), smooth(1.15, 0.6, l));
    },
    mask(x, z, h) {
      const q = wet(x, z), k = dry(x, z), p = pond(x, z), patch = N.fbm(x / 11, z / 11, 3), wide = N.fbm(x / 36 + 4, z / 36, 3), open = meadow(x, z), here = smooth(8, -4, fromFord(x, z)), past = smooth(LAST_WOOD, LAST_WOOD - 6, z);
      // Verde: in Texas solo dove c'è acqua, nel Karoo quasi ovunque, dopo da nessuna parte.
      const shade = smooth(-0.42, 0, wide + 0.25 * patch), wood = here * shade * smooth(1, 8, q) * smooth(1, 6, k) * (1 - open) * (1 - 0.75 * smooth(LAST_WOOD - 30, LAST_WOOD - 110, z)) * smooth(-0.1, 0.05, h);
      const pines = (1 - here) * smooth(0.06, 0.3, wide + 0.3 * patch) * smooth(1.5, 2.1, p) * smooth(10, 22, Math.hypot(x - SPAWN.permiano.x, z - SPAWN.permiano.z));
      const green = Math.max((1 - here) * smooth(2, 1.15, p), smooth(15, 3, q), here * smooth(-0.5, 0.1, patch + 0.5 * wide)) * (1 - past) * smooth(0.05, 0.22, h);
      return [0, clamp(Math.max(wood, pines)), clamp(green), clamp(Math.max(smooth(3, -1.5, q), smooth(3.6, -1.5, k), (1 - here) * smooth(1.5, 1.1, p)))];
    },
    farMask: () => 0,
  };
}

const DEFS: Record<EraId, () => Def> = { adeano, archeano, proterozoico, cambriano, ordoviciano, siluriano, devoniano, carbonifero, permiano };

const farCell = FAR_SIZE / FAR_RES, nearCell = NEAR_SIZE / NEAR_RES;
const nearZone = (x: number, z: number) => smooth(NEAR_SIZE * 0.5 + 500, NEAR_SIZE * 0.5 - 60, Math.max(Math.abs(x), Math.abs(z)));
const edge = (x: number, z: number) => smooth(NEAR_SIZE * 0.5 - 4, NEAR_SIZE * 0.5 - 190, Math.max(Math.abs(x), Math.abs(z)));

/** Memoria condivisa fra i worker: nessuna copia, ogni passata scrive righe diverse. */
const buffers = () => {
  const f = (n: number) => new Float32Array(new SharedArrayBuffer(n * n * 4)), b = (n: number) => new Uint8Array(new SharedArrayBuffer(n));
  return { farRaw: f(FAR_RES), far: f(FAR_RES), farFin: f(FAR_RES), raw: f(NEAR_RES), near: f(NEAR_RES), fin: f(NEAR_RES), sed: f(NEAR_RES), flo: f(NEAR_RES), mask: b(MASK_RES * MASK_RES * 4), fmask: b(FAR_RES * FAR_RES) };
};
type Buffers = ReturnType<typeof buffers>;

/** Passate riga per riga, divisibili fra più worker. */
const ROWS: Record<string, { n: number; size: number; run(d: Def, b: Buffers, x: number, z: number, i: number): void }> = {
  farRaw: { n: FAR_RES, size: FAR_SIZE, run: (d, b, x, z, i) => { b.far[i] = b.farRaw[i] = d.macro(x, z); } },
  // Il campo vicino ha un'erosione propria: qui si torna alla forma grezza per far combaciare i due.
  farFin: { n: FAR_RES, size: FAR_SIZE, run: (d, b, x, z, i) => { b.farFin[i] = mix(b.far[i]!, b.farRaw[i]!, nearZone(x, z)); b.fmask[i] = clamp(d.farMask(x, z, b.farFin[i]!)) * 255; } },
  near: { n: NEAR_RES, size: NEAR_SIZE, run: (d, b, x, z, i) => { b.raw[i] = d.macro(x, z); b.near[i] = mix(b.raw[i]!, d.detail(x, z, b.raw[i]!), edge(x, z)); } },
  fin: { n: NEAR_RES, size: NEAR_SIZE, run: (d, b, x, z, i) => { b.fin[i] = mix(b.raw[i]!, d.finish(x, z, b.near[i]!), edge(x, z)); } },
  mask: { n: MASK_RES, size: NEAR_SIZE, run: (d, b, x, z, i) => {
    const r = NEAR_RES / MASK_RES, k = (Math.floor(i / MASK_RES) * r + 1) * NEAR_RES + (i % MASK_RES) * r + 1;
    d.mask(x, z, b.fin[k]!, b.sed[k]!, b.flo[k]!).forEach((v, c) => { b.mask[i * 4 + c] = Math.round(clamp(v) * 255); });
  } },
};
/** Erosioni: sequenziali per natura, ma quella lontana e quella vicina sono indipendenti. */
const WHOLE: Record<string, (d: Def, b: Buffers) => void> = {
  erodeFar(d, b) {
    erode(b.far, FAR_RES, farCell, { drops: d.erosion.far, seed: d.seed + 1, strength: d.erosion.strength });
    thermal(b.far, FAR_RES, farCell, d.erosion.talus, 6);
  },
  erodeNear(d, b) {
    const { sediment, flow } = erode(b.near, NEAR_RES, nearCell, { drops: d.erosion.near, seed: d.seed, strength: d.erosion.strength });
    thermal(b.near, NEAR_RES, nearCell, d.erosion.talus, 5);
    b.sed.set(blur(sediment, NEAR_RES, 2)); b.flo.set(blur(flow, NEAR_RES, 1));
  },
};

type Task = { era: EraId; op: string; b: Buffers; from: number; to: number };
declare const self: Worker;

if (Bun.isMainThread) {
  await mkdir(OUT, { recursive: true });
  const threads = Math.max(2, availableParallelism() - 2), idle: Worker[] = [], queue: (() => void)[] = [];
  const all = Array.from({ length: threads }, () => new Worker(import.meta.url));
  idle.push(...all);
  const run = (t: Task) => new Promise<void>((ok, ko) => {
    const start = () => {
      const w = idle.pop()!;
      w.onmessage = () => { idle.push(w); queue.shift()?.(); ok(); };
      w.onerror = (e) => ko(new Error(e.message));
      w.postMessage(t);
    };
    if (idle.length) start(); else queue.push(start);
  });
  const rows = (era: EraId, op: string, b: Buffers) => {
    const n = ROWS[op]!.n, step = n / 32;
    return Promise.all(Array.from({ length: 32 }, (_, k) => run({ era, op, b, from: k * step, to: (k + 1) * step })));
  };
  const pack = (a: Float32Array) => {
    let min = Infinity, max = -Infinity;
    for (const v of a) { if (v < min) min = v; if (v > max) max = v; }
    return { data: Uint16Array.from(a, (v) => Math.round(((v - min) / (max - min)) * 65535)), range: [min, max] };
  };
  const meta = await Bun.file(`${OUT}heights.json`).json().catch(() => ({})) as Record<string, unknown>;
  const ids = process.argv[2] ? [process.argv[2] as EraId] : ERA_IDS;
  await Promise.all(ids.map(async (era) => {
    const t = performance.now(), b = buffers(), whole = (op: string) => run({ era, op, b, from: 0, to: 0 });
    await Promise.all([
      rows(era, 'near', b).then(() => whole('erodeNear')).then(() => rows(era, 'fin', b)).then(() => rows(era, 'mask', b)),
      rows(era, 'farRaw', b).then(() => whole('erodeFar')).then(() => rows(era, 'farFin', b)),
    ]);
    const n = pack(b.fin), f = pack(b.farFin);
    await Promise.all([Bun.write(`${OUT}${era}_near.bin`, n.data), Bun.write(`${OUT}${era}_far.bin`, f.data), Bun.write(`${OUT}${era}_mask.bin`, b.mask.slice()), Bun.write(`${OUT}${era}_fmask.bin`, b.fmask.slice())]);
    meta[era] = { near: n.range, far: f.range };
    console.log(era, JSON.stringify(meta[era]), `${((performance.now() - t) / 1000).toFixed(1)} s`);
  }));
  await Bun.write(`${OUT}heights.json`, JSON.stringify(meta, null, 1));
  all.forEach((w) => w.terminate());
} else {
  const defs = new Map<EraId, Def>();
  self.onmessage = (e: MessageEvent<Task>) => {
    const { era, op, b, from, to } = e.data;
    if (!defs.has(era)) defs.set(era, DEFS[era]());
    const d = defs.get(era)!, r = ROWS[op];
    if (!r) WHOLE[op]!(d, b);
    else for (let j = from, c = r.size / r.n; j < to; j++) for (let i = 0; i < r.n; i++) r.run(d, b, (i + 0.5) * c - r.size / 2, (j + 0.5) * c - r.size / 2, j * r.n + i);
    postMessage(0);
  };
}
