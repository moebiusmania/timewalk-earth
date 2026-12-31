/**
 * Mappe del pianeta visto dall'orbita, per il menu. Rifà solo quelle che mancano; `bun tools/planet.ts 0/3` ne prepara un terzo.
 *
 *   public/assets/planet/<età>.webp   quota e fondali: 0,5 = livello del mare, radice con segno (vedi encode)
 *   public/assets/planet/{clouds,lights,moon}.webp
 *
 * 0–540 Ma: rilievi PALEOMAP (Scotese e Wright 2018, CC BY 4.0).
 * 600–1.000 Ma: contorni dei continenti dal modello di Merdith et al. 2021, via GPlates Web Service; la quota è solo indicativa.
 * Prima di 1.000 Ma nessuna ricostruzione è affidabile: i continenti li inventa lo shader.
 */
import { existsSync } from 'node:fs';
import { mkdir, unlink } from 'node:fs/promises';
import h5wasm, { type Dataset } from 'h5wasm/node';
import sharp from 'sharp';
import { unzipSync } from 'fflate';
import { MAP_AGES } from '../src/eras/timeline';

const ROOT = new URL('..', import.meta.url).pathname, CACHE = `${ROOT}.cache/`, OUT = `${ROOT}public/assets/planet/`;
const W = 1024, H = 512, DEEPEST = 8000;

async function cached(url: string, name: string): Promise<Uint8Array> {
  const file = `${CACHE}${name}`;
  if (!existsSync(file)) {
    const res = await fetch(url, { headers: { 'User-Agent': 'asset-fetch/1.0' } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
    await Bun.write(file, res);
  }
  return new Uint8Array(await Bun.file(file).arrayBuffer());
}

/** Quota in metri → 8 bit. La radice dà più livelli vicino alla costa, dove si vedono. */
const encode = (m: number) => Math.round(127.5 + 127.5 * Math.sign(m) * Math.sqrt(Math.min(1, Math.abs(m) / DEEPEST)));
async function write(age: number, metres: Float32Array) {
  await sharp(Buffer.from(Uint8Array.from(metres, encode)), { raw: { width: W, height: H, channels: 1 } }).webp({ quality: 84, effort: 6 }).toFile(`${OUT}${age}.webp`);
}

/** Media per aree. L'ultima colonna ripete la prima (±180°); la riga 0 in uscita è il polo nord. */
function shrink(v: Float32Array, cols: number, rows: number, southFirst: boolean) {
  const out = new Float32Array(W * H), n = cols - 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor((x / W) * n), x1 = Math.ceil(((x + 1) / W) * n), y0 = Math.floor((y / H) * rows), y1 = Math.ceil(((y + 1) / H) * rows);
    let sum = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) sum += v[(southFirst ? rows - 1 - j : j) * cols + i]!;
    out[y * W + x] = sum / ((x1 - x0) * (y1 - y0));
  }
  return out;
}

async function paleomap(ages: readonly number[]) {
  if (!ages.length) return;
  const zip = await cached('https://zenodo.org/api/records/5460860/files/Scotese_Wright_2018_Maps_1-88_6minX6min_PaleoDEMS_nc.zip/content', 'paleodem/dem6.zip');
  await h5wasm.ready;
  for (const age of ages) {
    // Un file alla volta: aperti tutti insieme sarebbero oltre 2 GB.
    // PALEOMAP va di cinque in cinque milioni di anni: un'età intermedia prende la mappa più vicina.
    const [nc] = Object.values(unzipSync(zip, { filter: (f) => !f.name.startsWith('__MACOSX') && f.name.endsWith(`_${Math.round(age / 5) * 5}Ma.nc`) }));
    if (!nc) throw new Error(`Manca la mappa di ${age} Ma`);
    const tmp = `${CACHE}paleodem/${age}.nc`;
    await Bun.write(tmp, nc);
    const f = new h5wasm.File(tmp, 'r'), z = f.get('z') as Dataset, [rows, cols] = z.shape as [number, number], v = z.value as Float32Array, north = ((f.get('latitude') ?? f.get('lat')) as Dataset).value as Float64Array;
    f.close();
    await unlink(tmp);
    await write(age, shrink(v, cols, rows, north[0]! < 0));
    console.log('PALEOMAP', age, 'Ma');
  }
}

type Ring = [number, number][];
async function plates(age: number) {
  const json = JSON.parse(new TextDecoder().decode(await cached(`https://gws.gplates.org/reconstruct/static_polygons/?time=${age}&model=MERDITH2021`, `gplates/${age}.json`))) as { features: { geometry: { type: string; coordinates: Ring[] | Ring[][] } | null }[] };
  const rings = json.features.flatMap(({ geometry: g }) => (!g ? [] : g.type === 'Polygon' ? [(g.coordinates as Ring[])[0]!] : (g.coordinates as Ring[][]).map((p) => p[0]!)));
  const paths = rings.map((ring) => {
    // Longitudini continue anche a cavallo dell'antimeridiano; chi gira attorno a un polo si chiude sul polo.
    let last = ring[0]![0], turn = 0;
    const pts = ring.map(([lon, lat]) => { if (lon + turn - last > 180) turn -= 360; else if (lon + turn - last < -180) turn += 360; last = lon + turn; return [last, lat] as const; });
    const wound = Math.abs(pts.at(-1)![0] - pts[0]![0]) > 180, pole = pts.reduce((s, p) => s + p[1], 0) > 0 ? 90 : -90;
    const all = wound ? [...pts, [pts.at(-1)![0], pole] as const, [pts[0]![0], pole] as const] : pts;
    return `M${all.map(([x, y]) => `${(((x + 180) / 360) * W).toFixed(1)} ${(((90 - y) / 180) * H).toFixed(1)}`).join('L')}Z`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%"/>${[-W, 0, W].map((dx) => `<path transform="translate(${dx})" fill="#fff" stroke="#fff" stroke-width="1.5" d="${paths}"/>`).join('')}</svg>`;
  const at = (sigma: number) => sharp(Buffer.from(svg)).blur(sigma).toColourspace('b-w').extractChannel(0).raw().toBuffer();
  const [shore, inland] = await Promise.all([at(1.6), at(14)]);
  // Piattaforma bassa al bordo, più alta verso l'interno.
  await write(age, Float32Array.from(shore, (s, i) => { const k = s / 255, deep = inland[i]! / 255; return k > 0.5 ? (k - 0.5) * 500 + 900 * deep ** 2 : -4200 * (1 - 2 * k) * (1 - 0.7 * deep) - 40; }));
  console.log('Merdith', age, 'Ma,', rings.length, 'placche');
}

// Il server della NASA che ospitava queste due immagini non risponde più: si usa la copia dell'Internet Archive.
const NASA = 'https://web.archive.org/web/2020id_/https://eoimages.gsfc.nasa.gov/images/imagerecords/';
const pictures: Record<string, () => Promise<unknown>> = {
  clouds: async () => sharp(await cached(`${NASA}57000/57747/cloud_combined_2048.jpg`, 'nasa/clouds.jpg')).toColourspace('b-w').webp({ quality: 80, effort: 6 }).toFile(`${OUT}clouds.webp`),
  lights: async () => sharp(await cached(`${NASA}55000/55167/earth_lights_lrg.jpg`, 'nasa/lights.jpg')).resize(2048, 1024).toColourspace('b-w').linear(1.25, -36).webp({ quality: 72, effort: 6 }).toFile(`${OUT}lights.webp`),
  moon: async () => sharp(await cached('https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_1k.jpg', 'nasa/moon.jpg')).toColourspace('b-w').webp({ quality: 82, effort: 6 }).toFile(`${OUT}moon.webp`),
};

await mkdir(OUT, { recursive: true });
const [part, parts] = (process.argv[2] ?? '0/1').split('/').map(Number) as [number, number];
const missing = MAP_AGES.filter((a) => !existsSync(`${OUT}${a}.webp`)).filter((_, i) => i % parts === part);
await Promise.all([
  ...Object.entries(pictures).filter(([n]) => !existsSync(`${OUT}${n}.webp`)).map(([, make]) => make()),
  ...missing.filter((a) => a > 540).map(plates),
  paleomap(missing.filter((a) => a <= 540)),
]);
