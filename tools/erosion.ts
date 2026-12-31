/** Erosione idraulica a gocce + frane termiche su una griglia quadrata. */
export function erode(h: Float32Array, n: number, cell: number, o: { drops: number; seed: number; strength?: number; protect?: (i: number) => number }) {
  const strength = o.strength ?? 1;
  const sediment = new Float32Array(n * n), flow = new Float32Array(n * n);
  let s = o.seed >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  // Pennello: l'asporto è distribuito su un disco, altrimenti le gocce scavano solchi da 1 cella.
  const R = 3, bo: number[] = [], bw: number[] = [];
  let sum = 0;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const w = Math.max(0, R - Math.hypot(i, j)); if (w > 0) { bo.push(j * n + i); bw.push(w); sum += w; } }
  const off = Int32Array.from(bo), wei = Float32Array.from(bw, (w) => w / sum);

  for (let d = 0; d < o.drops; d++) {
    let x = R + 1 + rnd() * (n - 2 * R - 3), y = R + 1 + rnd() * (n - 2 * R - 3), dx = 0, dy = 0, v = 1, water = 1, sed = 0;
    for (let life = 0; life < 72; life++) {
      const xi = x | 0, yi = y | 0, u = x - xi, w = y - yi, i = yi * n + xi;
      const a = h[i]!, b = h[i + 1]!, c = h[i + n]!, e = h[i + n + 1]!;
      const gx = (b - a) * (1 - w) + (e - c) * w, gy = (c - a) * (1 - u) + (e - b) * u;
      dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92;
      const l = Math.hypot(dx, dy);
      if (l < 1e-7) break;
      dx /= l; dy /= l;
      const h0 = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + e * u * w;
      x += dx; y += dy;
      if (x < R + 1 || y < R + 1 || x > n - R - 2 || y > n - R - 2) break;
      const xj = x | 0, yj = y | 0, u2 = x - xj, w2 = y - yj, j = yj * n + xj;
      const dh = h[j]! * (1 - u2) * (1 - w2) + h[j + 1]! * u2 * (1 - w2) + h[j + n]! * (1 - u2) * w2 + h[j + n + 1]! * u2 * w2 - h0;
      const cap = Math.max(-dh / cell, 0.01) * v * water * 5 * cell;
      flow[i]! += water;
      if (sed > cap || dh > 0) {
        const dep = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3;
        sed -= dep;
        h[i]! += dep * (1 - u) * (1 - w); h[i + 1]! += dep * u * (1 - w); h[i + n]! += dep * (1 - u) * w; h[i + n + 1]! += dep * u * w;
        sediment[i]! += dep;
      } else {
        const k = o.protect ? 1 - o.protect(i) : 1;
        const er = Math.min((cap - sed) * 0.28 * strength, -dh) * k;
        for (let q = 0; q < off.length; q++) h[i + off[q]!]! -= er * wei[q]!;
        sed += er;
      }
      v = Math.sqrt(Math.max(0.01, v * v - (dh / cell) * 3));
      water *= 0.985;
    }
  }
  return { sediment, flow };
}

/** Il detrito oltre l'angolo di riposo scivola a valle. */
export function thermal(h: Float32Array, n: number, cell: number, talus: number, iters: number, rate = 0.4) {
  const lim = talus * cell, nb = [1, -1, n, -n];
  for (let t = 0; t < iters; t++) for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x;
    let best = 0, bi = -1;
    for (const o of nb) { const d = h[i]! - h[i + o]!; if (d > best) { best = d; bi = i + o; } }
    if (best > lim) { const m = (best - lim) * rate * 0.5; h[i]! -= m; h[bi]! += m; }
  }
}

/** Sfocatura a scatola separabile, ripetuta due volte: quasi una gaussiana. */
export function blur(src: Float32Array, n: number, r: number): Float32Array {
  let a = src.slice(), b = new Float32Array(n * n);
  const w = 1 / (2 * r + 1);
  for (let pass = 0; pass < 4; pass++) {
    const step = pass % 2 ? n : 1, line = pass % 2 ? 1 : n;
    for (let l = 0; l < n; l++) {
      const o = l * line, at = (k: number) => a[o + Math.min(n - 1, Math.max(0, k)) * step]!;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += at(k);
      for (let k = 0; k < n; k++) { b[o + k * step] = sum * w; sum += at(k + r + 1) - at(k - r); }
    }
    [a, b] = [b, a];
  }
  return a;
}
