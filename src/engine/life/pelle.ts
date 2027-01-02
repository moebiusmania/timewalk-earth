import { abs, max, min, mix, smooth, sqrt, unit, type Build, type V3, type V4 } from '../anatomy';

/**
 * La pelle: un corpo solo, fuso da muscoli e ossa come si fa con la creta, e poi coperto da una maglia continua.
 * Ogni volume dice quanto un punto gli sta lontano (negativo = dentro). Si modella solo il fianco destro, x ≥ 0: l'altro è il suo specchio.
 */
export type Flesh = { /** Sfera che lo contiene, per saltarlo da lontano. */ c: V3; r: number; /** Quanto si fonde con ciò che c'è già, in lunghezze del corpo. */ k: number; d(x: number, y: number, z: number): number };
export type Field = (x: number, y: number, z: number) => number;

/** Un muscolo o un osso da `a` a `b`: raggi ai capi, `belly` il rigonfiamento a metà. */
export function muscle(a: V3, b: V3, ra: number, rb: number, k: number, belly = 0): Flesh {
  const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, l2 = bx * bx + by * by + bz * bz || 1e-9, c: V3 = [(ax + b[0]) / 2, (ay + b[1]) / 2, (az + b[2]) / 2];
  return {
    c, k, r: Math.hypot(bx, by, bz) / 2 + max(ra, rb) + belly,
    d(x, y, z) {
      const px = x - ax, py = y - ay, pz = z - az, t = min(1, max(0, (px * bx + py * by + pz * bz) / l2)), qx = px - bx * t, qy = py - by * t, qz = pz - bz * t;
      // Raggio e rigonfiamento partono e arrivano piatti: ai capi, altrimenti, resterebbe uno spigolo.
      const e = t * t * (3 - 2 * t), h = 4 * t * (1 - t);
      return sqrt(qx * qx + qy * qy + qz * qz) - ra - (rb - ra) * e - belly * h * h;
    },
  };
}
/** Una massa ovale. */
export function lump(c: V3, r: V3, k: number): Flesh {
  return { c, k, r: max(...r), d(x, y, z) { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], e = (z - c[2]) / r[2], n = Math.hypot(a, b, e); return n < 1e-4 ? -min(...r) : (n * (n - 1)) / Math.hypot(a / r[0], b / r[1], e / r[2]); } };
}

/** Oltre questa distanza un volume non tocca più la pelle: lo si salta, ma la distanza dichiarata non può superarla. */
const FAR = 0.06;
/** Fonde i volumi con ciò che c'è già: dove si incontrano la pelle fa una conca, non uno spigolo. */
export const fuse = (base: Field, parts: readonly Flesh[]): Field => (x, y, z) => {
  let v = base(x, y, z), cap = Infinity;
  for (const { c, r, k, d } of parts) {
    const X = x - c[0], Y = y - c[1], Z = z - c[2], reach = r + k + FAR; if (X * X + Y * Y + Z * Z > reach * reach) { cap = FAR; continue; }
    const e = d(x, y, z), h = max(0, k - abs(v - e)) / k; v = min(v, e) - 0.25 * h * h * k;
  }
  return min(v, cap);
};

/** Coordinate dei nodi da `a` a `b`, con il passo che cambia lungo la strada. */
export function axis(a: number, b: number, step: (v: number) => number) { const out = [a]; while (out.at(-1)! < b) out.push(out.at(-1)! + step(out.at(-1)!)); return out; }

/**
 * Copre di pelle un volume simmetrico (surface nets): una maglia di quadrilateri, con ogni vertice portato esattamente sulla superficie e la normale presa dal volume.
 * `rig` riceve punto e normale e dà le ultime voci; la luce nelle pieghe la misura da sé.
 */
export function cover(b: Build, field: Field, cell: number, Y: readonly number[], Z: readonly number[], wide: number, rig: (p: V3, n: V3) => { uv: [number, number]; rig: V4 }) {
  const X = axis(-cell / 2, wide, () => cell), nx = X.length, ny = Y.length, nz = Z.length, at = (i: number, j: number, k: number) => (k * ny + j) * nx + i, F = new Float32Array(nx * ny * nz), B = 4;
  // Prima a blocchi: lontano dalla pelle basta sapere se si è dentro o fuori.
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const I = min(nx, i + B), J = min(ny, j + B), K = min(nz, k + B), mid = (v: readonly number[], a: number, c: number) => (v[a]! + v[c - 1]!) / 2, R = Math.hypot(X[I - 1]! - X[i]!, Y[J - 1]! - Y[j]!, Z[K - 1]! - Z[k]!) / 2 + cell, v = field(abs(mid(X, i, I)), mid(Y, j, J), mid(Z, k, K)), skip = abs(v) > 1.4 * R;
    for (let c = k; c < K; c++) for (let q = j; q < J; q++) for (let a = i; a < I; a++) F[at(a, q, c)] = skip ? v : field(abs(X[a]!), Y[q]!, Z[c]!);
  }
  // Gradiente e valore da quattro letture ai vertici di un tetraedro.
  const grad = ([x, y, z]: V3): [number, number, number, number] => { const e = 6e-4, a = field(abs(x + e), y - e, z - e), c = field(abs(x - e), y - e, z + e), d = field(abs(x - e), y + e, z - e), g = field(abs(x + e), y + e, z + e), s = 1 / (4 * e); return [(a - c - d + g) * s, (d + g - a - c) * s, (c + g - a - d) * s, (a + c + d + g) / 4]; };
  const id = new Int32Array(F.length).fill(-1), P: V3[] = [], f = new Float64Array(8), ends = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0; for (let n = 0; n < 8; n++) { f[n] = F[at(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2))]!; if (f[n]! < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [u, v] of ends) { const p = f[u]!, q = f[v]!; if (p < 0 === q < 0) continue; const t = p / (p - q); x += mix(u & 1, v & 1, t); y += mix((u >> 1) & 1, (v >> 1) & 1, t); z += mix(u >> 2, v >> 2, t); n++; }
    const p: V3 = [i === 0 ? 0 : mix(X[i]!, X[i + 1]!, x / n), mix(Y[j]!, Y[j + 1]!, y / n), mix(Z[k]!, Z[k + 1]!, z / n)];
    for (let r = 0; r < 2; r++) { const [gx, gy, gz, v] = grad(p), d = v / max(0.2, gx * gx + gy * gy + gz * gz), s = min(1, (0.7 * cell) / (abs(d) * Math.hypot(gx, gy, gz) + 1e-9)) * d; if (i) p[0] = max(0, p[0] - gx * s); p[1] -= gy * s; p[2] -= gz * s; if (abs(v) < 0.02 * cell) break; }
    id[at(i, j, k)] = P.length; P.push(p);
  }
  const N = P.map((p) => { const [x, y, z] = grad(p), n = unit([x, y, z]); if (p[0] === 0) n[0] = 0; return n; });
  // Lo specchio: i vertici sulla mezzeria sono di entrambi i lati.
  const twin = P.map((p, i) => (p[0] === 0 ? i : -1)), points: V3[] = [...P], normals: V3[] = [...N]; for (let i = 0; i < P.length; i++) if (twin[i]! < 0) { twin[i] = points.length; points.push([-P[i]![0], P[i]![1], P[i]![2]]); normals.push([-N[i]![0], N[i]![1], N[i]![2]]); }
  const index: number[] = [], far = (a: number, c: number) => Math.hypot(P[a]![0] - P[c]![0], P[a]![1] - P[c]![1], P[a]![2] - P[c]![2]);
  const quad = (a: number, c: number, d: number, e: number, flip: boolean) => {
    if (min(a, c, d, e) < 0) return; const q = flip ? [a, e, d, c] : [a, c, d, e], t = far(a, d) < far(c, e) ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
    for (let n = 0; n < 6; n += 3) { const [u, v, w] = [q[t[n]!]!, q[t[n + 1]!]!, q[t[n + 2]!]!]; index.push(u, v, w, twin[u]!, twin[w]!, twin[v]!); }
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = F[at(i, j, k)]! < 0;
    if (o !== F[at(i + 1, j, k)]! < 0) quad(id[at(i, j - 1, k - 1)]!, id[at(i, j, k - 1)]!, id[at(i, j, k)]!, id[at(i, j - 1, k)]!, !o);
    if (o !== F[at(i, j + 1, k)]! < 0) quad(id[at(i - 1, j, k - 1)]!, id[at(i - 1, j, k)]!, id[at(i, j, k)]!, id[at(i, j, k - 1)]!, !o);
    if (o !== F[at(i, j, k + 1)]! < 0) quad(id[at(i - 1, j - 1, k)]!, id[at(i, j - 1, k)]!, id[at(i, j, k)]!, id[at(i - 1, j, k)]!, !o);
  }
  const extra = P.map((p, i) => {
    // Quanto cielo resta attorno al punto: sotto le ascelle e fra le zampe e il ventre poco.
    const n = N[i]!; let ao = 1; for (const e of [0.018, 0.05]) ao -= 0.55 * max(0, 1 - max(0, field(abs(p[0] + n[0] * e), p[1] + n[1] * e, p[2] + n[2] * e)) / e);
    const r = rig(p, n); r.rig[0] = -max(0.05, smooth(-0.15, 1, ao)); return r;
  }), all = extra.slice(); twin.forEach((t, i) => { all[t] = extra[i]!; });
  b.add(points, normals, all.map((e) => e.uv), all.map((e) => e.rig), index);
}
