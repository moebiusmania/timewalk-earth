/** Come si muovono gli animali: poche regole di sterzata, senza grafica, così si possono provare da sole. */
export type Point = { x: number; y: number; z: number };
export type Body = Point & {
  yaw: number; pitch: number; roll: number;
  /** Velocità in m/s e in rad/s. */
  v: number; turn: number;
  /** Cicli di passo o di battito compiuti. */
  phase: number;
  /** Ampiezza del moto, 0–1. */
  effort: number;
  size: number; seed: number; home: { x: number; z: number };
  /** Solo chi cammina: quanto curva il suo cammino, in radianti per lunghezza del corpo, positivo a sinistra; e il giro che sta facendo. */
  bend: number; trip?: Trip;
};
/** Un giro: la meta, quanti se ne sono fatti, da quanto si cammina e per quanto ci si prova ancora, a che passo; poi quanto si resta fermi, in secondi. */
type Trip = { x: number; z: number; n: number; spent: number; left: number; pace: number; rest: number; /** Curva e andatura scelte, fra quanto si riguarda la strada, quanti metri restano da fare all'indietro, da quanto non si riesce a muovere un passo. */ bend: number; ease: number; think: number; back: number; stuck: number };
/** Il fondale visto da chi ci vive: quota del suolo e tetto dell'acqua. */
export type Sea = { floor(x: number, z: number): number; level: number };
/** Tutto ciò che ha un ingombro: tronchi, ceppi, massi. */
export type Trunk = { x: number; z: number; r: number; top: number };
/** La terra vista da chi ci cammina o ci vola sopra: in più ci sono i tronchi, quelli attorno al punto chiesto. */
export type Land = Sea & { trunks(x: number, z: number): readonly Trunk[] };

export const body = (x: number, y: number, z: number, size: number, seed: number): Body => ({ x, y, z, yaw: seed * 6.2832, pitch: 0, roll: 0, v: 0, turn: 0, phase: seed * 7, effort: 1, size, seed, home: { x, z }, bend: 0 });

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
/** Rotta per andare da a verso b: 0 = verso -z. */
export const bearing = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(a.x - b.x, a.z - b.z);
/** Oscillazione lenta e irregolare, diversa per ogni seme, fra -1 e 1. */
export const drift = (seed: number, t: number) => (Math.sin(t + seed * 61) + 0.7 * Math.sin(t * 1.73 + seed * 127) + 0.5 * Math.sin(t * 2.91 + seed * 211)) / 2.2;

function advance(b: Body, dt: number, yaw: number, speed: number, agility: number) {
  b.turn += (clamp(wrap(yaw - b.yaw) * 2, -agility, agility) - b.turn) * ease(dt, 4);
  b.yaw = wrap(b.yaw + b.turn * dt);
  b.v += (speed - b.v) * ease(dt, speed > b.v ? 3 : 1.6);
  b.x -= Math.sin(b.yaw) * b.v * dt; b.z -= Math.cos(b.yaw) * b.v * dt;
}

/** Cammina sul fondo a tratti, fruga, riparte; se qualcuno si avvicina troppo scappa o, chi sa farlo, si chiude: `effort` scende a 0. */
export function crawl(b: Body, dt: number, t: number, threat: Point, sea: Sea, curls = false, range = 1.8) {
  const d = Math.hypot(b.x - threat.x, b.z - threat.z), away = Math.hypot(b.x - b.home.x, b.z - b.home.z), scared = d < 1.1 && Math.abs(threat.y - b.y) < 2.4;
  const yaw = scared ? bearing(threat, b) : away > range ? bearing(b, b.home) + 0.5 * drift(b.seed, t * 0.3) : b.yaw + 1.2 * drift(b.seed, t * 0.21);
  const go = clamp((drift(b.seed + 3, t * 0.33) + 0.35) * 2.2, 0, 1), cruise = 0.35 * b.size + 0.008;
  if (curls) b.effort += ((scared ? 0 : 1) - b.effort) * ease(dt, scared ? 3.5 : 0.6);
  const shut = curls && (scared || b.effort < 0.9);
  advance(b, dt, shut ? b.yaw : yaw, shut ? 0 : scared ? cruise * 4.5 : cruise * go, scared ? 3 : 0.7);
  b.y = sea.floor(b.x, b.z);
  b.phase += (b.v * dt) / (0.36 * b.size);
}

/** Nuota fra il fondo e la superficie attorno a casa, scostandosi da chi incontra. `height`: quote minima e massima sul fondo; `tilt`: quanto può inclinarsi, per chi è lungo e rigido. */
export function swim(b: Body, dt: number, t: number, threat: Point, sea: Sea, o: { speed: number; range: number; height: readonly [number, number]; berth: number; agility: number; beat: number; tilt?: number }) {
  // Chi nuota alto sopra di lui non lo disturba; chi cammina sul fondo gli sta sempre entro due metri di quota.
  const dx = b.x - threat.x, dz = b.z - threat.z, d = Math.hypot(dx, dz, Math.max(0, Math.abs(b.y - threat.y) - 2)), away = Math.hypot(b.x - b.home.x, b.z - b.home.z);
  let yaw = away > o.range ? bearing(b, b.home) + 0.7 * drift(b.seed, t * 0.2) : b.yaw + 0.9 * drift(b.seed, t * 0.16);
  // Non fugge: gira al largo, di fianco a chi lo guarda, dal lato verso cui già andava.
  if (d < o.berth) { const out = bearing(threat, b), side = Math.sign(wrap(b.yaw - out)) || 1, k = clamp((d / o.berth - 0.45) / 0.55, 0, 1); yaw = out + side * 1.45 * k; }
  // Guarda avanti quanto percorre in qualche istante, e comunque oltre la propria testa; dove l'acqua non basta volta dal lato più fondo.
  const far = Math.max(b.v * 2.5, b.size * 0.75), bed = (a: number) => sea.floor(b.x - Math.sin(a) * far, b.z - Math.cos(a) * far), brim = sea.level - 0.35 - b.size * 0.5 - o.height[0];
  if (bed(b.yaw) > brim) yaw = b.yaw + (bed(b.yaw + 0.8) < bed(b.yaw - 0.8) ? 1.3 : -1.3);
  advance(b, dt, yaw, o.speed * (0.8 + 0.3 * drift(b.seed + 5, t * 0.27)) * (d < o.berth * 0.6 ? 1.6 : 1), o.agility);
  const ahead = Math.max(sea.floor(b.x, b.z), bed(b.yaw));
  const top = sea.level - 0.35 - b.size * 0.5, low = Math.min(ahead + o.height[0], top), high = Math.min(ahead + o.height[1], top);
  const goal = low + (high - low) * (0.5 + 0.5 * drift(b.seed + 9, t * 0.13)), most = o.tilt ? Math.tan(o.tilt) * b.v : 0.45 * o.speed + 0.1, climb = clamp((goal - b.y) * 0.5, -most, most);
  b.y = Math.max(b.y + climb * dt, sea.floor(b.x, b.z) + b.size * 0.3);
  b.pitch += (Math.atan2(climb, Math.max(b.v, 0.05)) * 0.7 - b.pitch) * ease(dt, 1.8);
  b.roll += (clamp(b.turn * 0.55, -0.5, 0.5) - b.roll) * ease(dt, 2);
  b.phase += o.beat * (0.55 + (0.45 * b.v) / o.speed) * dt;
  b.effort += (clamp(0.6 + (0.5 * b.v) / o.speed, 0.5, 1.15) - b.effort) * ease(dt, 1.5);
}

/** Di quanto ci si può scostare dalla rotta voluta: prima il lato verso cui si sta già girando, così non si resta a dondolare. */
const FAN = [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, Math.PI];
/** Strada libera verso `yaw`, fino a `far` metri. */
function way(b: Body, yaw: number, far: number, step: number, clear: (x: number, z: number) => boolean) {
  for (let d = step; d < far + step; d += step) if (!clear(b.x - Math.sin(yaw) * d, b.z - Math.cos(yaw) * d)) return d - step;
  return far;
}
/** La rotta libera più vicina a quella voluta; se non ce n'è, la meno chiusa. */
function detour(b: Body, yaw: number, far: number, step: number, clear: (x: number, z: number) => boolean) {
  const lean = b.turn < 0 ? -1 : 1; let best = yaw, most = -1;
  for (const a of FAN) { const w = yaw + a * lean, l = way(b, w, far, step, clear); if (l >= far) return w; if (l > most + 1e-6) { most = l; best = w; } }
  return best;
}
/** Se un punto del corpo è finito dentro un tronco, tutto il corpo si sposta fuori. */
function apart(b: Body, x: number, z: number, wide: number, land: Land, y = -Infinity) {
  for (const c of land.trunks(x, z)) { const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz) || 1e-4, gap = c.top > y ? c.r + wide - l : 0; if (gap > 0) { b.x += (dx / l) * gap; b.z += (dz / l) * gap; } }
}

/** La curva più stretta di chi cammina, in radianti per lunghezza del corpo, e quelle fra cui sceglie. */
const TIGHT = 1.2, CURVES = [0, 0.3, -0.3, 0.65, -0.65, 1, -1].map((k) => k * TIGHT);
/** Un numero fra 0 e 1, sempre lo stesso per lo stesso seme e lo stesso giro. */
const dice = (seed: number, n: number) => { const x = Math.sin(seed * 9301.7 + n * 78.233) * 43758.5453; return x - Math.floor(x); };

/**
 * Cammina attorno a casa da una meta all'altra, scelte a caso, e ogni tanto si ferma. Gira solo camminando, lungo un arco, come chi ha zampe: chi non ha posto per voltarsi arretra. Scansa tronchi, acqua e chi gli sta davanti; chi è schivo scappa.
 * `beat`: passi per lunghezza del corpo; `girth`: mezza larghezza, rispetto alla lunghezza; `rest`: che parte del tempo sta fermo, 0–1; `depth`: a che quote sul pelo dell’acqua vive, per chi guada o cammina sul fondo.
 */
export function stroll(b: Body, dt: number, t: number, threat: Point, land: Land, o: { speed: number; range: number; berth: number; agility: number; beat: number; shy?: boolean; girth?: number; rest?: number; depth?: readonly [number, number] }) {
  const { size, seed } = b, half = size * 0.5, wide = (o.girth ?? 0.12) * size, [low, high] = o.depth ?? [0.05, Infinity], scared = !!o.shy && Math.hypot(b.x - threat.x, b.z - threat.z) < o.berth;
  /** Di quanto il suolo lì è fuori dalle quote in cui vive: troppo fondo o troppo alto. */
  const amiss = (x: number, z: number) => { const h = land.floor(x, z) - land.level; return Math.max(low - h, h - high); };
  /** Quanto spazio ha attorno tutto il corpo, dal muso alla coda, se sta lì girato così; sotto zero tocca qualcosa. La coda può sfiorare la riva. */
  const room = (x: number, z: number, yaw: number) => {
    const sx = -Math.sin(yaw), sz = -Math.cos(yaw), gap = (c: { x: number; z: number }, r: number) => { const dx = c.x - x, dz = c.z - z, k = clamp(dx * sx + dz * sz, -half, half); return Math.hypot(dx - sx * k, dz - sz * k) - r - wide; };
    let free = Math.min(-amiss(x + sx * half, z + sz * half), -amiss(x, z), 0.1 - amiss(x - sx * half, z - sz * half), gap(threat, 0.4));
    for (const c of land.trunks(x, z)) free = Math.min(free, gap(c, c.r));
    return free;
  };
  /** Quanta strada si fa lungo una curva, in avanti o all'indietro, prima di toccare qualcosa, e dove si guarda alla fine. Chi è già stretto può solo allargarsi. */
  const along = (bend: number, way: 1 | -1, far: number) => {
    const step = 0.15 * size; let { x, z, yaw } = b, free = room(x, z, yaw), gone = 0;
    while (gone < far - 1e-6) {
      const turn = (way * bend * step) / size, mid = yaw + turn / 2; x -= Math.sin(mid) * way * step; z -= Math.cos(mid) * way * step; yaw += turn;
      const now = room(x, z, yaw); if (now < 0.03 && now <= free) break;
      free = now; gone += step;
    }
    return { gone, yaw };
  };
  /** La curva che porta più vicino alla rotta voluta fra quelle con più strada davanti; a parità, quella che si sta già facendo. */
  const best = (wish: number, way: 1 | -1, far: number) => { let pick = { bend: 0, gone: -1 }, least = Infinity; for (const bend of CURVES) { const l = along(bend, way, far), cost = Math.abs(wrap(wish - l.yaw)) + 3 * (1 - Math.min(1, l.gone / far)) + 0.15 * Math.abs(bend - b.bend); if (cost < least) { least = cost; pick = { bend, gone: l.gone }; } } return pick; };

  const first = !b.trip, trip = (b.trip ??= { x: b.x, z: b.z, n: 0, spent: 0, left: 0, pace: 1, rest: o.rest ? 7 * dice(seed, 0.5) : 0, bend: 0, ease: 1, think: 0, back: 0, stuck: 0 }), off = Math.hypot(b.x - b.home.x, b.z - b.home.z);
  // Chi nasce dentro un tronco ne esce subito, prima che lo si veda.
  if (first) for (let n = 0; n < 6; n++) for (let k = -0.45; k < 0.5; k += 0.15) apart(b, b.x - Math.sin(b.yaw) * k * size, b.z - Math.cos(b.yaw) * k * size, wide, land);
  /** Una meta nuova nei dintorni di casa, non proprio lì accanto, con un terreno adatto lungo tutta la strada. */
  const leave = () => {
    trip.n++; trip.x = b.home.x; trip.z = b.home.z;
    for (let k = 0; k < 8; k++) { const a = 6.2832 * dice(seed, trip.n * 17 + k), r = o.range * Math.sqrt(dice(seed + 1, trip.n * 17 + k)), x = b.home.x - Math.sin(a) * r, z = b.home.z - Math.cos(a) * r; if (Math.hypot(x - b.x, z - b.z) > Math.min(1.6 * size, 0.7 * o.range) && [0.25, 0.5, 0.75, 1].every((q) => amiss(b.x + (x - b.x) * q, b.z + (z - b.z) * q) < -0.04)) { trip.x = x; trip.z = z; break; } }
    trip.spent = trip.rest = trip.think = trip.stuck = 0; trip.pace = 0.8 + 0.3 * dice(seed + 2, trip.n); trip.left = 8 + (2.5 * Math.hypot(trip.x - b.x, trip.z - b.z)) / o.speed;
  };
  if (scared) trip.rest = trip.left = 0;
  else if (trip.rest > 0) { if ((trip.rest -= dt) <= 0 || off > 1.6 * o.range) leave(); }
  else {
    trip.spent += dt; trip.left -= dt;
    if (Math.hypot(trip.x - b.home.x, trip.z - b.home.z) > 1.6 * o.range) leave();
    else if (trip.left <= 0 || Math.hypot(trip.x - b.x, trip.z - b.z) < size) {
      // Arrivato, o stanco di provarci: una volta su quattro tira dritto, altrimenti si ferma in proporzione alla strada fatta.
      const u = dice(seed + 3, trip.n), rest = o.rest ?? 0; if (rest && u > 0.25) trip.rest = ((2 + trip.spent) * rest * (0.5 + 2.2 * (u - 0.25))) / (1 - rest); else leave();
    }
  }

  const still = trip.rest > 0;
  if (!still && trip.back <= 0 && (trip.think -= dt) <= 0) {
    const dist = Math.hypot(trip.x - b.x, trip.z - b.z), wish = scared ? bearing(threat, b) : bearing(b, trip) + 0.8 * drift(seed, t * 0.23) * clamp(dist / (4 * size), 0, 1), far = 1.2 * size, ahead = best(wish, 1, far);
    trip.think = scared ? 0.08 : 0.2; trip.bend = ahead.bend; trip.ease = clamp(ahead.gone / (0.6 * size), 0.45, 1);
    // Davanti è chiuso: si arretra, curvando, di quanto basta per ripartire altrove.
    if (ahead.gone < 0.3 * size || trip.stuck > 0.6) { const behind = best(wish, -1, 0.9 * size); if (behind.gone > 0) { trip.back = behind.gone * 0.6; trip.bend = behind.bend; } trip.stuck = 0; }
  }
  const pace = still ? 0 : trip.back > 0 ? -0.5 * o.speed : o.speed * trip.ease * (scared ? 3.2 : trip.pace), quick = (o.agility * (scared ? 2.5 : 1) * size) / Math.max(Math.abs(b.v), 1e-3);
  // Il corpo si piega nella curva un passo alla volta, e da fermo resta com'è: altrimenti i piedi striscerebbero.
  if (!still) b.bend += (clamp(trip.bend, -quick, quick) - b.bend) * ease(dt, (scared ? 8 : 3) * clamp(Math.abs(b.v) / (0.7 * o.speed), 0.06, 1));
  b.v += (pace - b.v) * ease(dt, Math.abs(pace) > Math.abs(b.v) ? 3 : 4); if (still && Math.abs(b.v) < 0.04 * o.speed) b.v = 0;
  const d = b.v * dt, turn = (b.bend * d) / size, mid = b.yaw + turn / 2, x = b.x - Math.sin(mid) * d, z = b.z - Math.cos(mid) * d, free = room(x, z, b.yaw + turn);
  if (free >= 0 || free >= room(b.x, b.z, b.yaw)) { b.x = x; b.z = z; b.yaw = wrap(b.yaw + turn); b.phase += (d * o.beat) / size; trip.stuck = 0; if (trip.back > 0 && (trip.back -= Math.abs(d)) <= 0 && !scared) leave(); }
  else { b.v = 0; trip.back = 0; trip.think = 0; trip.stuck += dt; }
  b.turn = (b.bend * b.v) / size;
  b.y = land.floor(b.x, b.z);
  // Le zampe lavorano appena ci si muove: andando piano i passi sono più lenti, non più corti.
  b.effort += (clamp(Math.abs(b.v) / (0.35 * o.speed), 0.15, 1) - b.effort) * ease(dt, 6);
}

/** Vola attorno a casa fra due quote sul suolo o sull'acqua, scansando i tronchi e la testa di chi guarda. `glide`: quanto spesso tiene le ali ferme, 0–1. */
export function fly(b: Body, dt: number, t: number, threat: Point, land: Land, o: { speed: number; range: number; height: readonly [number, number]; berth: number; agility: number; beat: number; glide?: number }) {
  const near = Math.hypot(b.x - threat.x, b.y - threat.y, b.z - threat.z), away = Math.hypot(b.x - b.home.x, b.z - b.home.z), wide = 0.9 * b.size, far = Math.max(1.2, o.speed * 1.1);
  let wish = away > o.range ? bearing(b, b.home) + 0.6 * drift(b.seed, t * 0.4) : b.yaw + 1.7 * drift(b.seed, t * 0.31);
  if (near < o.berth) { const out = bearing(threat, b), side = Math.sign(wrap(b.yaw - out)) || 1; wish = out + side * 1.2 * clamp((near / o.berth - 0.4) / 0.6, 0, 1); }
  const clear = (x: number, z: number) => !land.trunks(x, z).some((c) => c.top + 0.3 > b.y && Math.hypot(c.x - x, c.z - z) < c.r + wide + 0.3);
  const yaw = detour(b, wish, far, 0.45, clear), wing = drift(b.seed + 7, t * 0.45) * 0.5 + 0.5 < (o.glide ?? 0) && near > o.berth ? 0.1 : 1;
  advance(b, dt, yaw, o.speed * (0.85 + 0.25 * drift(b.seed + 5, t * 0.37)) * clamp(1.2 - Math.abs(wrap(yaw - b.yaw)) * 0.4, 0.45, 1), o.agility);
  apart(b, b.x, b.z, wide * 0.6, land, b.y - 0.1);
  const soil = Math.max(land.level, land.floor(b.x, b.z), land.floor(b.x - Math.sin(b.yaw) * far, b.z - Math.cos(b.yaw) * far)), cruise = soil + o.height[0] + (o.height[1] - o.height[0]) * (0.5 + 0.5 * drift(b.seed + 9, t * 0.27)), goal = near < o.berth ? Math.max(cruise, threat.y + 0.9) : cruise, climb = clamp((goal - b.y) * 1.3, -0.4 * o.speed, 0.6 * o.speed);
  b.y = Math.max(b.y + climb * dt, soil + Math.min(0.3, o.height[0] * 0.6));
  // Mai in faccia: attorno alla testa c'è una bolla che cede con dolcezza.
  const dx = b.x - threat.x, dy = b.y - threat.y, dz = b.z - threat.z, d = Math.hypot(dx, dy, dz), bubble = 0.55 + wide;
  if (d < bubble * 2 && d > 1e-4) { const k = ((Math.sqrt(d * d * 0.75 + bubble * bubble) - d) / d) * ease(dt, 9); b.x += dx * k; b.y += Math.max(0, dy) * k; b.z += dz * k; }
  b.pitch += (clamp(Math.atan2(climb, Math.max(b.v, 0.2)) * 0.8, -0.5, 0.6) - b.pitch) * ease(dt, 5);
  b.roll += (clamp(b.turn * b.v * 0.16, -0.95, 0.95) - b.roll) * ease(dt, 6);
  b.effort += (wing - b.effort) * ease(dt, 6);
  b.phase += o.beat * (0.25 + 0.75 * b.effort) * dt;
}

/** Posto di un compagno nel branco: gira piano attorno al centro e il banco si apre intorno a un ostacolo. */
export function mate(lead: Body, i: number, t: number, spread: readonly [number, number], threat: Point, sea: Sea, out: Point) {
  const g = i * 2.39996 + lead.seed * 40, r = Math.sqrt((i + 0.5) % 1 + ((i * 0.618034) % 1)) * 0.82, w = t * 0.07 * (0.6 + ((i * 0.37) % 1)) * ((i & 1) * 2 - 1);
  out.x = lead.x + spread[0] * r * Math.cos(g + w) + 0.12 * spread[0] * Math.sin(t * 0.7 + i * 1.7);
  out.z = lead.z + spread[0] * r * Math.sin(g + w) + 0.12 * spread[0] * Math.cos(t * 0.6 + i * 2.9);
  out.y = lead.y + spread[1] * (((i * 0.7548777) % 1) * 2 - 1) + 0.15 * spread[1] * Math.sin(t * 0.9 + i * 0.8);
  const dx = out.x - threat.x, dy = (out.y - threat.y) * 0.6, dz = out.z - threat.z, d = Math.hypot(dx, dy, dz), clear = 0.95;
  // Oltre `clear` la spinta si spegne con continuità: nessuno scatto quando ci si cammina in mezzo.
  if (d < clear * 2 && d > 1e-4) { const k = (Math.sqrt(d * d * 0.75 + clear * clear) - d) / d; out.x += dx * k; out.y += dy * k; out.z += dz * k; }
  out.y = clamp(out.y, sea.floor(out.x, out.z) + 0.12, Math.max(sea.floor(out.x, out.z) + 0.12, sea.level - 0.25));
}
