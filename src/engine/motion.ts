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
};
/** Il fondale visto da chi ci vive: quota del suolo e tetto dell'acqua. */
export type Sea = { floor(x: number, z: number): number; level: number };
/** Tutto ciò che ha un ingombro: tronchi, ceppi, massi. */
export type Trunk = { x: number; z: number; r: number; top: number };
/** La terra vista da chi ci cammina o ci vola sopra: in più ci sono i tronchi, quelli attorno al punto chiesto. */
export type Land = Sea & { trunks(x: number, z: number): readonly Trunk[] };

export const body = (x: number, y: number, z: number, size: number, seed: number): Body => ({ x, y, z, yaw: seed * 6.2832, pitch: 0, roll: 0, v: 0, turn: 0, phase: seed * 7, effort: 1, size, seed, home: { x, z } });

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

/** Quanto il corpo, lungo tutta la sua linea, entra nel tronco più vicino; 0 se è libero. */
function pinch(b: Body, wide: number, land: Land) {
  let most = 0;
  for (let k = -0.45; k < 0.5; k += 0.15) { const x = b.x - Math.sin(b.yaw) * k * b.size, z = b.z - Math.cos(b.yaw) * k * b.size; for (const c of land.trunks(x, z)) most = Math.max(most, c.r + wide - Math.hypot(x - c.x, z - c.z)); }
  return most;
}

/** Cammina attorno a casa, scansando tronchi, acqua e chi gli sta davanti; chi è schivo scappa. `beat`: passi per lunghezza del corpo; `girth`: mezza larghezza, rispetto alla lunghezza; `rest`: quanto spesso sta fermo, 0–1; `depth`: a che quote sul pelo dell’acqua vive, per chi guada o cammina sul fondo. */
export function stroll(b: Body, dt: number, t: number, threat: Point, land: Land, o: { speed: number; range: number; berth: number; agility: number; beat: number; shy?: boolean; girth?: number; rest?: number; depth?: readonly [number, number] }) {
  const near = Math.hypot(b.x - threat.x, b.z - threat.z), away = Math.hypot(b.x - b.home.x, b.z - b.home.z), scared = !!o.shy && near < o.berth, wide = (o.girth ?? 0.12) * b.size, half = b.size * 0.5, [low, high] = o.depth ?? [0.05, Infinity];
  /** Di quanto il suolo lì è fuori dalle quote in cui vive: troppo fondo o troppo alto. */
  const amiss = (x: number, z: number) => { const h = land.floor(x, z) - land.level; return Math.max(low - h, h - high); };
  const clear = (x: number, z: number) => amiss(x, z) < 0 && (scared || Math.hypot(x - threat.x, z - threat.z) > 0.4 + wide) && !land.trunks(x, z).some((c) => Math.hypot(c.x - x, c.z - z) < c.r + wide * 1.25);
  const wish = scared ? bearing(threat, b) : away > o.range ? bearing(b, b.home) + 0.5 * drift(b.seed, t * 0.2) : b.yaw + 1.1 * drift(b.seed, t * 0.13), far = half + Math.max(0.2, 0.6 * b.size), step = Math.max(0.05, 0.12 * b.size), yaw = detour(b, wish, far, step, clear);
  // Rallenta per girare e davanti a un ostacolo; ogni tanto si ferma.
  const go = scared ? 3.2 : clamp((drift(b.seed + 3, t * 0.17) + 0.7 - (o.rest ?? 0)) * 2.2, 0, 1), room = clamp((way(b, b.yaw, far, step, clear) - half * 0.9) / (far - half * 0.9), 0, 1), ease1 = clamp(1.15 - Math.abs(wrap(yaw - b.yaw)) * 0.75, 0.12, 1);
  const { x, z, yaw: held } = b, before = pinch(b, wide, land);
  advance(b, dt, yaw, o.speed * go * Math.min(ease1, 0.1 + 0.9 * room), o.agility * (scared ? 2.5 : 1));
  // Chi è lungo non gira se la coda o la testa urterebbero un tronco: tiene la rotta, e se davanti è chiuso arretra per farsi posto.
  if (pinch(b, wide, land) > Math.max(0.004, before)) { b.yaw = held; b.turn *= 0.5; if (room < 0.25) { b.x = x + Math.sin(held) * o.speed * 0.6 * dt; b.z = z + Math.cos(held) * o.speed * 0.6 * dt; } }
  for (let k = -0.45; k < 0.5; k += 0.15) apart(b, b.x - Math.sin(b.yaw) * k * b.size, b.z - Math.cos(b.yaw) * k * b.size, wide, land);
  // Girando può trovarsi con la testa o la coda dove non deve: allora arretra, o avanza.
  if (amiss(b.x - Math.sin(b.yaw) * half, b.z - Math.cos(b.yaw) * half) > 0.01) { b.x = x + Math.sin(b.yaw) * o.speed * dt; b.z = z + Math.cos(b.yaw) * o.speed * dt; b.v *= 0.5; }
  else if (amiss(b.x + Math.sin(b.yaw) * half, b.z + Math.cos(b.yaw) * half) > 0.1) { b.x -= Math.sin(b.yaw) * o.speed * dt; b.z -= Math.cos(b.yaw) * o.speed * dt; }
  b.y = land.floor(b.x, b.z);
  b.phase += (b.v * dt * o.beat) / b.size;
  b.effort += (clamp(b.v / o.speed, 0.15, 1.2) - b.effort) * ease(dt, 4);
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
