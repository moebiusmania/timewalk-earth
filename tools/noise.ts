/** Rumore a gradiente 2D deterministico e derivati, per la generazione offline. */
export function makeNoise(seed: number) {
  const p = new Uint8Array(512);
  let s = seed >>> 0;
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5) >>> 0) / 4294967296;
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j]!, perm[i]!]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255]!;
  const gx = new Float64Array(256), gy = new Float64Array(256);
  for (let i = 0; i < 256; i++) { const a = (i / 256) * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }

  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const g = (h: number, dx: number, dy: number) => gx[h]! * dx + gy[h]! * dy;
    const a = p[X]! + Y, b = p[X + 1]! + Y;
    const n0 = g(p[a]!, fx, fy), n1 = g(p[b]!, fx - 1, fy), n2 = g(p[a + 1]!, fx, fy - 1), n3 = g(p[b + 1]!, fx - 1, fy - 1);
    return 1.5 * (n0 + u * (n1 - n0) + v * (n2 - n0 + u * (n0 - n1 - n2 + n3)));
  };
  const fbm = (x: number, y: number, oct: number, gain = 0.5, lac = 2.03) => {
    let a = 1, sum = 0, norm = 0;
    for (let i = 0; i < oct; i++) { sum += a * noise(x, y); norm += a; a *= gain; const nx = x * lac * 0.8 - y * lac * 0.6 + 13.7; y = x * lac * 0.6 + y * lac * 0.8 + 7.3; x = nx; }
    return sum / norm;
  };
  const ridged = (x: number, y: number, oct: number, gain = 0.5) => {
    let a = 1, sum = 0, norm = 0, prev = 1;
    for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(noise(x, y)); n *= n; sum += a * n * prev; norm += a; prev = n; a *= gain; const nx = x * 1.62 - y * 1.22 + 5.1; y = x * 1.22 + y * 1.62 + 9.2; x = nx; }
    return sum / norm;
  };
  const cell = (ix: number, iy: number, k: number) => p[(p[(p[ix & 255]! + iy) & 255]! + k) & 255]! / 255;
  /** Celle di Voronoi: distanza dal bordo e identità della cella più vicina. */
  const voronoi = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const px = xi + i + cell(xi + i, yi + j, 0), py = yi + j + cell(xi + i, yi + j, 91);
      const d = Math.hypot(px - x, py - y);
      if (d < d1) { d2 = d1; d1 = d; id = cell(xi + i, yi + j, 37); cx = px; cy = py; } else if (d < d2) d2 = d;
    }
    return { d1, edge: d2 - d1, id, cx, cy };
  };
  return { noise, fbm, ridged, voronoi, rnd };
}

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Massimo morbido (k = ampiezza del raccordo). */
export const smax = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (a - b)) / k); return mix(b, a, h) + k * h * (1 - h); };
