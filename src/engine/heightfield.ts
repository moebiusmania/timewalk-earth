import { FAR_RES, FAR_SIZE, MASK_RES, NEAR_RES, NEAR_SIZE } from '../eras/layout';

/** Peso del campo vicino rispetto a quello lontano: identico a nearK() nello shader. */
const nearK = (x: number, z: number) => {
  const a = Math.max(Math.abs(x), Math.abs(z)), t = Math.min(1, Math.max(0, (NEAR_SIZE * 0.5 - 6 - a) / 64));
  return t * t * (3 - 2 * t);
};

/** B-spline bicubica: replica bic() dello shader, così piedi e pixel stanno alla stessa quota. */
function bicubic(h: Float32Array, n: number, u: number, v: number) {
  const x = u * n - 0.5, y = v * n - 0.5, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const w = (f: number) => { const g = 1 - f, f2 = f * f, f3 = f2 * f; return [(g * g * g) / 6, (4 - 6 * f2 + 3 * f3) / 6, (1 + 3 * f + 3 * f2 - 3 * f3) / 6, f3 / 6]; };
  const wx = w(fx), wy = w(fy);
  let s = 0;
  for (let j = 0; j < 4; j++) {
    const yy = Math.min(n - 1, Math.max(0, yi + j - 1)) * n;
    for (let i = 0; i < 4; i++) s += wx[i]! * wy[j]! * h[yy + Math.min(n - 1, Math.max(0, xi + i - 1))]!;
  }
  return s;
}

/** Il rilievo di un'era, interrogabile dalla CPU. */
export class HeightField {
  constructor(readonly near: Float32Array, readonly far: Float32Array, readonly mask: Uint8Array, readonly farMask: Uint8Array) {}

  height(x: number, z: number) {
    const k = nearK(x, z);
    const f = k < 1 ? bicubic(this.far, FAR_RES, x / FAR_SIZE + 0.5, z / FAR_SIZE + 0.5) : 0;
    return k <= 0 ? f : f * (1 - k) + bicubic(this.near, NEAR_RES, x / NEAR_SIZE + 0.5, z / NEAR_SIZE + 0.5) * k;
  }

  /** Gradiente (dh/dx, dh/dz) su una base di `e` metri. */
  gradient(x: number, z: number, e = 0.6): [number, number] {
    return [(this.height(x + e, z) - this.height(x - e, z)) / (2 * e), (this.height(x, z + e) - this.height(x, z - e)) / (2 * e)];
  }

  /** Canale 0..3 della maschera d'era, bilineare, 0..1. */
  maskAt(x: number, z: number, c: number) {
    const u = Math.min(MASK_RES - 1.001, Math.max(0, (x / NEAR_SIZE + 0.5) * MASK_RES - 0.5)), v = Math.min(MASK_RES - 1.001, Math.max(0, (z / NEAR_SIZE + 0.5) * MASK_RES - 0.5));
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, at = (a: number, b: number) => this.mask[(b * MASK_RES + a) * 4 + c]!;
    return ((at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy) / 255;
  }
}

export function decodeHeights(raw: ArrayBuffer, [min, max]: readonly [number, number]) {
  const u = new Uint16Array(raw), o = new Float32Array(u.length), k = (max - min) / 65535;
  for (let i = 0; i < u.length; i++) o[i] = min + u[i]! * k;
  return o;
}
