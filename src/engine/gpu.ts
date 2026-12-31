import * as THREE from 'three';
import { COMMON, FSQ_VERT } from './glsl';

export type Uniforms = Record<string, THREE.IUniform>;
type MaterialExtras = Pick<THREE.ShaderMaterialParameters, 'depthTest' | 'depthWrite' | 'transparent' | 'side' | 'blending' | 'blendSrc' | 'blendDst' | 'blendEquation' | 'blendSrcAlpha' | 'blendDstAlpha' | 'premultipliedAlpha' | 'polygonOffset' | 'polygonOffsetFactor' | 'polygonOffsetUnits'>;

/** Materiale GLSL3 "nudo": nessun frammento iniettato da three. */
export function rawMaterial(o: { vert: string; frag: string; uniforms: Uniforms; defines?: Record<string, string | number> } & MaterialExtras) {
  const { vert, frag, uniforms, defines, ...rest } = o;
  const d = Object.entries(defines ?? {}).map(([k, v]) => `#define ${k} ${v}\n`).join('');
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: d + COMMON + vert, fragmentShader: d + COMMON + frag, ...rest });
  return m;
}

/** Alfa premoltiplicato, sopra ciò che è già disegnato: con alfa nullo la stessa miscela diventa additiva. La profondità la legge lo shader. */
export const OVER = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation } as const;

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const quad = new THREE.Mesh(tri);
quad.frustumCulled = false;
const quadScene = new THREE.Scene();
quadScene.add(quad);
const quadCam = new THREE.Camera();

export const fsMaterial = (frag: string, uniforms: Uniforms, defines?: Record<string, string | number>, extra: MaterialExtras = {}) =>
  rawMaterial({ vert: FSQ_VERT, frag, uniforms, defines, depthTest: false, depthWrite: false, ...extra });

export function blit(r: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget | null, layer = 0) {
  quad.material = mat;
  r.setRenderTarget(target, layer);
  r.render(quadScene, quadCam);
}

export const yieldFrame = () => new Promise<void>((ok) => setTimeout(ok, 0));

/** Passaggi pesanti di caricamento: a strisce, cedendo il controllo, così la GPU non si blocca. */
export async function blitTiled(r: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget, rows: number) {
  const h = target.height, step = Math.ceil(h / rows), auto = r.autoClear;
  r.autoClear = false;
  target.scissorTest = true;
  for (let y = 0; y < h; y += step) { target.scissor.set(0, y, target.width, Math.min(step, h - y)); blit(r, mat, target); await yieldFrame(); }
  target.scissorTest = false;
  target.scissor.set(0, 0, target.width, h);
  r.autoClear = auto;
}

export function hdrTarget(w: number, h: number, o: THREE.RenderTargetOptions = {}) {
  return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
}

export function dataTexture(data: Uint8Array | Uint16Array | Float32Array, w: number, h: number, format: THREE.PixelFormat, type: THREE.TextureDataType, linear = true) {
  const t = new THREE.DataTexture(data as Uint8Array<ArrayBuffer>, w, h, format, type);
  t.minFilter = t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
