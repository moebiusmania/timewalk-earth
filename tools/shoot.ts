/**
 * Scatti di controllo senza finestra, su GPU vera.
 *   bun tools/shoot.ts <cartella> <era>[:x,z,yaw,pitch[,alt[,fov[,passo]]]] ...   con `passo`, in m/s, lo scatto è preso camminando
 *   bun tools/shoot.ts <cartella> cambriano:@trilobite,azimut,elevazione,distanza[,fov[,1 se sta dritto]]   ritratto di un animale, angoli in radianti
 * Senza coordinate usa il punto di partenza. Richiede `bun run dev` attivo e un Chromium (BROWSER=percorso).
 */
import { chromium, type Page } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const [out = 'shots', ...specs] = process.argv.slice(2);
const [W, H] = (process.env.SIZE ?? '1600x900').split('x').map(Number) as [number, number];
const url = process.env.URL ?? 'http://localhost:5173';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.BROWSER ?? '/usr/bin/brave', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--no-first-run'] });
type Shot = (number | string)[];
const byEra = new Map<string, Shot[]>();
for (const s of specs) { const [era, c] = s.split(':') as [string, string?]; byEra.set(era, [...(byEra.get(era) ?? []), c ? c.split(',').map((v) => (v[0] === '@' ? v : Number(v))) : []]); }

async function era(id: string, shots: Shot[]) {
  const page: Page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${id}]`, m.text().slice(0, 2600)); });
  page.on('pageerror', (e) => console.log(`[${id}] ECCEZIONE`, e.message));
  const t = performance.now();
  await page.goto(`${url}/?prova&era=${id}&qualita=${process.env.Q ?? "alta"}`);
  await page.waitForFunction(() => (window as any).ready, undefined, { timeout: 60_000 });
  console.log(id, 'pronta in', ((performance.now() - t) / 1000).toFixed(1), 's');
  for (const [i, c] of shots.entries()) {
    const { ms, data } = await page.evaluate(([c]) => { const w = window as any, s = w.spawn; const ms = typeof c![0] === 'string' ? w.portrait(c![0].slice(1), ...c!.slice(1)) : c!.length ? w.shot(...c!) : w.shot(s.x, s.z, s.yaw, 0.02); return { ms, data: document.querySelector('canvas')!.toDataURL('image/jpeg', 0.92) }; }, [c] as const);
    await Bun.write(`${out}/${id}_${i}.jpg`, Buffer.from(data.split(',')[1]!, 'base64'));
    console.log(id, i, `${ms.toFixed(1)} ms/fotogramma`);
  }
  await page.close();
}
await Promise.all([...byEra].map(([id, shots]) => era(id, shots).catch((e) => console.log(`[${id}]`, String(e.message).slice(0, 400)))));
await browser.close();
