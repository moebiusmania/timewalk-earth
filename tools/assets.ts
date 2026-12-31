/**
 * Scarica gli scan CC0 (Poly Haven, ambientCG) e li impacchetta per il motore.
 *
 *   public/assets/layers/<nome>_{a,n,h}.jpg
 *     a = albedo rgb · n = normal xy + ruvidità · h = altezza, AO, emissione
 *   public/assets/rocks/<nome>.glb   (mesh lod0..lod2, albedo 1k, normal 2k)
 */
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { unzipSync } from 'fflate';
import { Document, Logger, NodeIO, Verbosity } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, flatten, join, prune, reorder, quantize, simplifyPrimitive, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { LAYER_SOURCES, ROCK_SOURCES } from './sources';

const ROOT = new URL('..', import.meta.url).pathname;
const CACHE = `${ROOT}.cache/`;
const OUT = `${ROOT}public/assets/`;
const SIZE = 2048;

async function fetchCached(url: string, name: string): Promise<Uint8Array> {
  const file = `${CACHE}${name}`;
  if (existsSync(file)) return new Uint8Array(await Bun.file(file).arrayBuffer());
  const res = await fetch(url, { headers: { 'User-Agent': 'asset-fetch/1.0' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const data = new Uint8Array(await res.arrayBuffer());
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  await Bun.write(file, data);
  return data;
}

type Maps = { color: Uint8Array; normal: Uint8Array; rough: Uint8Array; height: Uint8Array; ao?: Uint8Array; emission?: Uint8Array };

async function polyhavenMaps(id: string): Promise<Maps> {
  const files = (await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: { 'User-Agent': 'asset-fetch/1.0' } })).json()) as any;
  const get = (map: string) => {
    const url = files[map]?.['2k']?.jpg?.url as string | undefined;
    if (!url) throw new Error(`${id}: manca ${map}`);
    return fetchCached(url, `ph/${id}/${map}.jpg`);
  };
  const [color, normal, rough, height] = await Promise.all([get('Diffuse'), get('nor_gl'), get('Rough'), get('Displacement')]);
  const ao = files.AO ? await get('AO') : undefined;
  return { color, normal, rough, height, ao };
}

async function ambientcgMaps(id: string): Promise<Maps> {
  const zip = await fetchCached(`https://ambientcg.com/get?file=${id}_2K-JPG.zip`, `acg/${id}.zip`);
  const entries = unzipSync(zip, { filter: (f) => f.name.endsWith('.jpg') });
  const pick = (map: string) => entries[Object.keys(entries).find((k) => k.endsWith(`_${map}.jpg`)) ?? ''];
  const need = (map: string) => pick(map) ?? (() => { throw new Error(`${id}: manca ${map}`); })();
  return {
    color: need('Color'), normal: need('NormalGL'), rough: need('Roughness'), height: need('Displacement'),
    ao: pick('AmbientOcclusion'), emission: pick('Emission'),
  };
}

const gray = async (img: Uint8Array | undefined, fill: number, normalise = false) => {
  if (!img) return Buffer.alloc(SIZE * SIZE, fill);
  let s = sharp(img).resize(SIZE, SIZE, { fit: 'fill' }).toColourspace('b-w');
  if (normalise) s = s.normalise({ lower: 0.5, upper: 99.5 });
  return s.extractChannel(0).raw().toBuffer();
};

async function buildLayer(name: string, src: string) {
  const out = `${OUT}layers/${name}`;
  if (existsSync(`${out}_h.jpg`)) return;
  const [lib, id] = src.split(':') as [string, string];
  const m = lib === 'ph' ? await polyhavenMaps(id) : await ambientcgMaps(id);
  const nor = await sharp(m.normal).resize(SIZE, SIZE, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer();
  const [rough, height, ao, emi] = await Promise.all([gray(m.rough, 230), gray(m.height, 128, true), gray(m.ao, 255), gray(m.emission, 0)]);
  const n = Buffer.alloc(SIZE * SIZE * 3), h = Buffer.alloc(SIZE * SIZE * 3);
  for (let i = 0; i < SIZE * SIZE; i++) {
    n[i * 3] = nor[i * 3]!; n[i * 3 + 1] = nor[i * 3 + 1]!; n[i * 3 + 2] = rough[i]!;
    h[i * 3] = height[i]!; h[i * 3 + 1] = ao[i]!; h[i * 3 + 2] = emi[i]!;
  }
  const raw = { raw: { width: SIZE, height: SIZE, channels: 3 as const } };
  await sharp(m.color).resize(SIZE, SIZE, { fit: 'fill' }).removeAlpha().jpeg({ quality: 88, mozjpeg: true }).toFile(`${out}_a.jpg`);
  await sharp(n, raw).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toFile(`${out}_n.jpg`);
  await sharp(h, raw).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toFile(`${out}_h.jpg`);
  console.log('strato', name, '←', src);
}

const io = new NodeIO().setLogger(new Logger(Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

async function loadScan(id: string): Promise<Document> {
  const files = (await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: { 'User-Agent': 'asset-fetch/1.0' } })).json()) as any;
  const g = files.gltf['2k'].gltf as { url: string; include: Record<string, { url: string }> };
  const base = `rocks/${id}/`;
  await fetchCached(g.url, `${base}${id}.gltf`);
  await Promise.all(Object.entries(g.include).map(([rel, f]) => fetchCached(f.url, base + rel)));
  return io.read(`${CACHE}${base}${id}.gltf`);
}

async function buildRock(id: string) {
  const out = `${OUT}rocks/${id}.glb`;
  if (existsSync(out)) return;
  const doc = await loadScan(id);
  await doc.transform(flatten(), join(), dedup(), weld(), prune());
  const root = doc.getRoot();
  const mesh = root.listMeshes()[0]!;
  const prim = mesh.listPrimitives()[0]!;
  const mat = prim.getMaterial()!;
  for (const s of prim.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(s)) prim.setAttribute(s, null);

  // Normalizza: base a y=0, centrato in xz, raggio orizzontale unitario.
  const pos = prim.getAttribute('POSITION')!;
  const lo = pos.getMin([]), hi = pos.getMax([]);
  const cx = (lo[0]! + hi[0]!) / 2, cz = (lo[2]! + hi[2]!) / 2;
  const s = 2 / Math.max(hi[0]! - lo[0]!, hi[2]! - lo[2]!);
  const v = [0, 0, 0];
  for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, v); pos.setElement(i, [(v[0]! - cx) * s, (v[1]! - lo[1]!) * s, (v[2]! - cz) * s]); }

  const color = mat.getBaseColorTexture()!, normal = mat.getNormalTexture()!;
  color.setImage(new Uint8Array(await sharp(color.getImage()!).resize(1024, 1024).webp({ quality: 86 }).toBuffer())).setMimeType('image/webp');
  normal.setImage(new Uint8Array(await sharp(normal.getImage()!).resize(2048, 2048).webp({ quality: 88, smartSubsample: true }).toBuffer())).setMimeType('image/webp');
  mat.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  doc.createExtension(EXTTextureWebP).setRequired(true);

  const tris = (prim.getIndices()?.getCount() ?? pos.getCount()) / 3;
  const scene = root.listScenes()[0]!;
  root.listNodes().forEach((n) => n.dispose());
  mesh.dispose();
  // Ogni LOD è semplificato in un documento a sé, poi riportato qui.
  const counts: number[] = [];
  for (const [i, target] of [14000, 2600, 420].entries()) {
    const p = prim.clone();
    for (const sem of p.listSemantics()) p.setAttribute(sem, p.getAttribute(sem)!.clone());
    if (p.getIndices()) p.setIndices(p.getIndices()!.clone());
    if (tris > target) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: target / tris, error: 1, lockBorder: false });
    counts.push(p.getIndices()!.getCount() / 3);
    scene.addChild(doc.createNode(`lod${i}`).setMesh(doc.createMesh(`lod${i}`).addPrimitive(p)));
  }
  prim.dispose();
  await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(out, doc);
  console.log('roccia', id, counts.map(Math.round).join('/'), `${(Bun.file(out).size / 1e6).toFixed(1)} MB`);
}

/** Carota per il menu: una striscia di roccia per eone, illuminata di lato con la sua stessa mappa delle normali. */
async function buildCore(id: string, layer: string, tint: readonly number[], gain: number) {
  const W = 192, S = 640, H = S * 2;
  const read = async (k: string) => sharp(`${OUT}layers/${layer}_${k}.jpg`).resize(S, S).removeAlpha().raw().toBuffer();
  const [a, n] = await Promise.all([read('a'), read('n')]), out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // Specchiata a metà altezza: la striscia si può ripetere senza giunte.
    const k = ((y < S ? y : H - 1 - y) * S + x) * 3, nx = n[k]! / 127.5 - 1, ny = (n[k + 1]! / 127.5 - 1) * (y < S ? 1 : -1), light = Math.max(0.12, 0.72 - nx * 0.9 + ny * 0.5) * gain;
    for (let c = 0; c < 3; c++) out[(y * W + x) * 3 + c] = Math.min(255, a[k + c]! * light * tint[c]!);
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 86, mozjpeg: true }).toFile(`${OUT}menu/carota_${id}.jpg`);
}

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
await mkdir(`${OUT}layers`, { recursive: true });
await mkdir(`${OUT}rocks`, { recursive: true });
await mkdir(`${OUT}menu`, { recursive: true });
const only = process.argv[2];
const jobs: (() => Promise<void>)[] = [];
if (!only || only === 'layers') for (const [name, src] of Object.entries(LAYER_SOURCES)) jobs.push(() => buildLayer(name, src));
if (!only || only === 'rocks') for (const id of ROCK_SOURCES) jobs.push(() => buildRock(id));
// Pochi lavori alla volta: ogni strato 2k tiene in memoria una decina di buffer.
await Promise.all(Array.from({ length: 4 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
// Una roccia tipica per tappa: calcari, carbone, strati rossi, creta, detrito glaciale. Le tinte sono indicative.
const CORES: readonly (readonly [string, string, readonly number[], number])[] = [
  ['adeano', 'lava4', [1.1, 1, 1], 1.25], ['archeano', 'ferro', [0.72, 0.86, 0.9], 1.25], ['proterozoico', 'arenaria', [1, 0.94, 0.9], 1.05],
  ['cambriano', 'arenaria', [0.95, 1, 0.86], 1.5], ['ordoviciano', 'detrito', [0.78, 0.86, 0.86], 1.3], ['siluriano', 'ferro', [1.05, 1.12, 1], 1.7], ['devoniano', 'arenaria', [1.35, 0.86, 0.66], 1.35],
  ['carbonifero', 'basalto', [0.5, 0.52, 0.56], 0.8], ['permiano', 'arenaria', [1.7, 0.72, 0.5], 1.4], ['triassico', 'detrito', [1.5, 0.76, 0.6], 1.2], ['giurassico', 'ferro', [1.7, 1.55, 1.2], 1.9],
  ['cretaceo', 'neve', [0.92, 0.9, 0.82], 0.95], ['paleogene', 'sabbia', [1.3, 1.1, 0.8], 1.1], ['neogene', 'detrito', [1.35, 1.15, 0.85], 1.4], ['quaternario', 'ciottoli', [1, 1, 1], 1.4],
];
await Promise.all(CORES.map((c) => buildCore(...c)));
