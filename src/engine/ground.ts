import * as THREE from 'three';
import { FAR_RES, FAR_SIZE, MASK_RES, NEAR_RES, NEAR_SIZE, type EraId } from '../eras/layout';
import { TERRAIN } from './glsl';
import { blit, blitTiled, dataTexture, fsMaterial, hdrTarget, type Uniforms } from './gpu';
import { HeightField, decodeHeights } from './heightfield';

const NORMAL_FRAG = TERRAIN + /* glsl */ `
uniform vec3 uSunDir; uniform float uSize, uCell, uSunSoft; in vec2 vUv; out vec4 o;
void main(){ vec2 p=(vUv-.5)*uSize; float e=uCell; float hx=terrainH(p+vec2(e,0))-terrainH(p-vec2(e,0)), hz=terrainH(p+vec2(0,e))-terrainH(p-vec2(0,e));
  vec3 n=normalize(vec3(-hx,2.*e,-hz)); float h=terrainH(p)+uCell*.12;
  // Sole: frazione del disco che spunta oltre il profilo più alto lungo il raggio.
  vec2 sd=normalize(uSunDir.xz); float slope=uSunDir.y/length(uSunDir.xz), vis=1.;
  for(int i=0;i<72;i++){ float t=uCell*1.2*pow(1.105,float(i))*(1.+float(i)*.12); if(t>7500.) break; float d=(h+slope*t-terrainHFast(p+sd*t))/(t*uSunSoft); vis=min(vis,d); if(vis<-1.) break; }
  float sun=smoothstep(-1.,1.,vis), sky=0.;
  for(int a=0;a<12;a++){ float th=(float(a)+hash12(gl_FragCoord.xy)*.6)*PI/6.; vec2 dr=vec2(cos(th),sin(th)); float s=0.; for(int i=0;i<11;i++){ float t=uCell*1.4*pow(1.72,float(i)); s=max(s,(terrainHFast(p+dr*t)-h)/t); } s=s/sqrt(1.+s*s); sky+=1.-s*s; }
  o=vec4(n.xz,sun,sky/12.); }`;

const PACK_FRAG = /* glsl */ `uniform sampler2D tA,tN,tH; uniform int uMode; in vec2 vUv; out vec4 o; void main(){ vec3 h=texture(tH,vUv).rgb,n=texture(tN,vUv).rgb; o=uMode==0?vec4(texture(tA,vUv).rgb,h.r):vec4(n.xy,n.z,uMode==2?h.b:h.g); }`;

export type LavaSource = { cells: { x: number; z: number; y: number; area: number }[] };

/** Tutto ciò che descrive il suolo di un'era: quote, maschere, normali, visibilità, scan. */
export class Ground {
  readonly uniforms: Uniforms;
  private readonly owned: { dispose(): void }[] = [];

  private constructor(readonly field: HeightField, uniforms: Uniforms) { this.uniforms = uniforms; }

  static async load(r: THREE.WebGLRenderer, era: EraId, layers: readonly string[], emissive: readonly string[], sunDir: THREE.Vector3, sunSoft: number, progress: (f: number) => void): Promise<Ground> {
    const base = `${import.meta.env.BASE_URL}assets/`;
    const bin = async (n: string) => { const q = await fetch(`${base}terrain/${era}_${n}.bin`); if (!q.ok) throw new Error(`Terreno mancante: ${era}_${n}`); return q.arrayBuffer(); };
    let done = 0;
    const tick = <T>(p: Promise<T>) => p.then((x) => { progress(++done / (5 + layers.length * 3)); return x; });
    const loader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const [meta, near, far, mask, farMask, ...imgs] = await Promise.all([
      tick(fetch(`${base}terrain/heights.json`).then((q) => q.json() as Promise<Record<EraId, { near: [number, number]; far: [number, number] }>>)),
      tick(bin('near')), tick(bin('far')), tick(bin('mask')), tick(bin('fmask')),
      ...layers.flatMap((l) => ['a', 'n', 'h'].map((m) => tick(loader.loadAsync(`${base}layers/${l}_${m}.jpg`)))),
    ]);
    const field = new HeightField(decodeHeights(near, meta[era].near), decodeHeights(far, meta[era].far), new Uint8Array(mask), new Uint8Array(farMask));

    const U: Uniforms = {
      tHeight: { value: dataTexture(field.near, NEAR_RES, NEAR_RES, THREE.RedFormat, THREE.FloatType) },
      tHeightFar: { value: dataTexture(field.far, FAR_RES, FAR_RES, THREE.RedFormat, THREE.FloatType) },
      tMask: { value: dataTexture(field.mask, MASK_RES, MASK_RES, THREE.RGBAFormat, THREE.UnsignedByteType) },
      tFmask: { value: dataTexture(field.farMask, FAR_RES, FAR_RES, THREE.RedFormat, THREE.UnsignedByteType) },
      tNor: { value: null }, tNorFar: { value: null }, tLayA: { value: null }, tLayB: { value: null }, tLavaLight: { value: null },
    };
    const g = new Ground(field, U);
    for (const k of ['tHeight', 'tHeightFar', 'tMask', 'tFmask']) g.owned.push(U[k]!.value);

    for (const [key, size, res, cell, rows] of [['tNorFar', FAR_SIZE, FAR_RES, FAR_SIZE / FAR_RES, 4], ['tNor', NEAR_SIZE, NEAR_RES, NEAR_SIZE / NEAR_RES, 24]] as const) {
      const t = hdrTarget(res, res), m = fsMaterial(NORMAL_FRAG, { ...U, tNor: { value: null }, tNorFar: { value: null }, uSunDir: { value: sunDir }, uSize: { value: size }, uCell: { value: cell }, uSunSoft: { value: sunSoft } });
      await blitTiled(r, m, t, rows);
      m.dispose();
      U[key]!.value = t.texture;
      g.owned.push(t);
    }

    const array = () => {
      const t = new THREE.WebGLArrayRenderTarget(2048, 2048, layers.length, { depthBuffer: false });
      Object.assign(t.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()) });
      g.owned.push(t);
      return t;
    };
    const A = array(), B = array();
    for (let i = 0; i < layers.length; i++) {
      const tex = imgs.slice(i * 3, i * 3 + 3).map((b) => { const t = new THREE.Texture(b as ImageBitmap); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
      const m = fsMaterial(PACK_FRAG, { tA: { value: tex[0] }, tN: { value: tex[1] }, tH: { value: tex[2] }, uMode: { value: 0 } });
      // Le mipmap si rigenerano a ogni resa: basta farlo sull'ultimo strato.
      A.texture.generateMipmaps = B.texture.generateMipmaps = i === layers.length - 1;
      blit(r, m, A, i);
      m.uniforms.uMode!.value = emissive.includes(layers[i]!) ? 2 : 1;
      blit(r, m, B, i);
      m.dispose();
      tex.forEach((t) => { (t.image as ImageBitmap).close(); t.dispose(); });
    }
    U.tLayA!.value = A.texture; U.tLayB!.value = B.texture;
    U.tLavaLight!.value = g.bakeLava(era === 'adeano');
    r.setRenderTarget(null);
    return g;
  }

  /** Luce indiretta della lava: somma diretta dei contributi di ogni cella fusa su una griglia di 8 m. */
  private bakeLava(active: boolean) {
    const N = active ? 256 : 1, out = new Uint16Array(N * N * 4);
    if (active) {
      const src: number[] = [], S = 16, cell = NEAR_SIZE / (MASK_RES / S);
      for (let j = 0; j < MASK_RES; j += S) for (let i = 0; i < MASK_RES; i += S) {
        let m = 0;
        for (let b = 0; b < S; b += 2) for (let a = 0; a < S; a += 2) m += this.field.mask[((j + b) * MASK_RES + i + a) * 4 + 2]!;
        m /= 255 * (S / 2) ** 2;
        if (m > 0.02) { const x = (i / S + 0.5) * cell - NEAR_SIZE / 2, z = (j / S + 0.5) * cell - NEAR_SIZE / 2; src.push(x, z, this.field.height(x, z), m * cell * cell); }
      }
      const h = THREE.DataUtils.toHalfFloat, c = NEAR_SIZE / N;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = (i + 0.5) * c - NEAR_SIZE / 2, z = (j + 0.5) * c - NEAR_SIZE / 2, y = this.field.height(x, z) + 1.2;
        let ex = 0, ey = 0, ez = 0, w = 0;
        for (let k = 0; k < src.length; k += 4) {
          const dx = src[k]! - x, dy = src[k + 2]! - y, dz = src[k + 1]! - z, d2 = dx * dx + dy * dy + dz * dz + 40;
          if (d2 > 160000) continue;
          const d = Math.sqrt(d2), e = (src[k + 3]! * Math.max(-dy / d, 0.1) * Math.exp(-d / 170)) / (d2 * Math.PI);
          ex += (e * dx) / d; ey += (e * dy) / d; ez += (e * dz) / d; w += e;
        }
        const o = (j * N + i) * 4;
        out[o] = h(ex); out[o + 1] = h(ey); out[o + 2] = h(ez); out[o + 3] = h(w);
      }
    }
    const t = dataTexture(out, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
    this.owned.push(t);
    return t;
  }

  dispose() { this.owned.forEach((o) => o.dispose()); }
}
