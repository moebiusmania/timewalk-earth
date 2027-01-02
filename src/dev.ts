import type * as THREE from 'three';
import { World } from './engine/world';
import { ERAS } from './eras';
import { SPAWN, type EraId } from './eras/layout';
import { QUALITY, type QualityId } from './engine/pipeline';
import { passed } from './game/crossing';
import type { SpeciesId } from './engine/species';
import type { Orbit } from './game/orbit';

/** Solo in sviluppo: errori degli shader leggibili e la regia del menu a portata di console. */
export function watch(r: THREE.WebGLRenderer, orbit: Orbit, draw: () => void) {
  report(r);
  const gl = r.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  /** Millisecondi reali per disegnare il pianeta, GPU compresa. */
  const cost = (n = 20) => { draw(); sync(); const t = performance.now(); for (let i = 0; i < n; i++) draw(); sync(); return (performance.now() - t) / n; };
  Object.assign(window, { orbit, cost });
}

function report(r: THREE.WebGLRenderer) {
  r.debug.onShaderError = (gl, _p, vs, fs) => {
    for (const s of [vs, fs]) {
      const log = gl.getShaderInfoLog(s);
      if (!log) continue;
      const src = gl.getShaderSource(s)!.split('\n');
      console.error(`SHADER ${log.slice(0, 600)}\n${[...log.matchAll(/0:(\d+)/g)].slice(0, 3).map((m) => src[+m[1]! - 1]?.slice(0, 700)).join('\n')}`);
    }
  };
}

/** Solo in sviluppo, con `?prova&era=…`: carica un'era senza menu e la espone a tools/shoot.ts. */
export async function attach(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera) {
  report(r);
  const q = new URLSearchParams(location.search);
  const id = q.get('era') as EraId, w = await World.load(r, ERAS[id], QUALITY[(q.get('qualita') as QualityId) ?? 'alta'], () => {}), gl = r.getContext(), px = new Uint8Array(4);
  document.getElementById('ui')?.remove();
  w.resize(innerWidth, innerHeight, 1, 1);
  const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  Object.assign(window, {
    spawn: SPAWN[id], world: w,
    /** Inquadra, lascia assestare TAA ed esposizione, e misura il tempo reale di GPU + CPU. Con `walk` ci arriva camminando a quei m/s: scie e sfocature si vedono solo in movimento. */
    shot(x: number, z: number, yaw: number, pitch: number, up = 1.7, fov = 62, walk = 0, frames = 40) {
      const step = walk / 60, stand = (left: number) => { const px = x + Math.sin(yaw) * step * left, pz = z + Math.cos(yaw) * step * left; cam.position.set(px, w.ground.field.height(px, pz) + up, pz); };
      cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.fov = fov; w.beyond = passed(ERAS[id].crossings ?? [], x, z); w.cut();
      const run = (from: number, to: number) => { for (let i = from; i > to; i--) { stand(i - 1); w.render(cam, 1 / 60); } sync(); };
      run(frames + 8, frames);
      const t = performance.now(); run(frames, 0);
      return (performance.now() - t) / frames;
    },
    /** Ritratto di un animale: azimut ed elevazione rispetto al suo muso, distanza in lunghezze del corpo; `stands`: 1 per chi sta dritto sul fondo. */
    portrait(species: SpeciesId, az: number, el: number, dist: number, fov = 34, stands = 0, frames = 30) {
      const all = () => w.of(species).flatMap((s) => Array.from({ length: s.count }, (_, i) => Array.from(s.at(i).slice(0, 12)))), first = (d: (v: number[]) => number) => all().sort((a, b) => d(a) - d(b))[0];
      // Chi vive sulla terra, chi in riva e chi al largo: si parte dal primo posto in cui ce n'è uno.
      let me: number[] | undefined;
      for (const [x, z] of [[6, -90], [6, -50], [6, -180], [18, 60], [SPAWN[id].x, SPAWN[id].z]] as const) { cam.position.set(x, w.ground.field.height(x, z) + 1.7, z); w.render(cam, 1 / 60); me = first((v) => Math.hypot(v[0]! - x, v[2]! - z) - 8 * v[3]!); if (me) break; }
      if (!me) throw new Error(`Nessun esemplare: ${species}`);
      // Lo si insegue mentre si muove, riconoscendolo dal seme e dal posto in cui era; il tempo rallenta, così il ritratto è fermo.
      for (let i = 0; i < frames; i++) {
        const [x, y, z] = me as [number, number, number], seed: number = me[9]!; me = first((v) => Math.abs(v[9]! - seed) * 1e4 + Math.hypot(v[0]! - x, v[1]! - y, v[2]! - z)) ?? me;
        const [px, py, pz, size, , qy, , qw] = me as [number, number, number, number, number, number, number, number], a = 2 * Math.atan2(qy, qw) + az, d = size * dist, h = Math.sin(a) * Math.cos(el) * d, k = Math.cos(a) * Math.cos(el) * d, mid = py + size * (stands ? 0.45 : 0.04);
        cam.position.set(px - h, Math.max(py + Math.sin(el) * d + mid - py, w.ground.field.height(px - h, pz - k) + Math.min(0.12, 0.02 + size * 0.6)), pz - k);
        cam.lookAt(px, mid, pz); cam.fov = fov; if (!i) w.cut(); w.render(cam, 1 / 960);
      }
      sync();
      return 0;
    },
    ready: true,
  });
}
