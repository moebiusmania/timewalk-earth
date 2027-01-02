import * as THREE from 'three';
import { SPAWN } from '../eras/layout';
import type { EraDef, Site, StandParams, Thing } from '../eras/types';
import { Fauna } from './fauna';
import { Ground } from './ground';
import type { Uniforms } from './gpu';
import { Particles } from './particles';
import { Pipeline, type Quality } from './pipeline';
import { sow } from './stand';
import { PropSet, Shadows, loadRock, mulberry, place, stromatolite, type Instances } from './props';
import { Sky, dirFrom } from './sky';
import { creature, type SpeciesId } from './species';
import { Terrain, layerUniforms } from './terrain';
import { Trail } from './trail';
import { Water, seaAt, seaUniforms, wetness } from './water';

/** Un ostacolo cilindrico; `top` è la quota oltre la quale ci si passa sopra nuotando. */
export type Collider = { x: number; z: number; r: number; top: number };
export type WorldEvents = { thunder?: (delay: number, power: number) => void; impact?: (delay: number, power: number) => void };

const CELL = 8;
/** Quante volte più svelto scorre il tempo nel pieno di un passaggio. */
const RUSH = 16;
/** Oltre questa altezza, in metri, una pianta è un albero. */
const TALL = 3;
const cellKey = (x: number, z: number) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;

/** Un'era caricata: geometria, luce, effetti e collisioni. */
export class World {
  readonly events: WorldEvents = {};
  private readonly opaque = new THREE.Scene();
  private readonly transparent = new THREE.Scene();
  /** Particelle nell'acqua: si disegnano dopo l'assorbimento, che per loro vale solo fino a dove stanno. */
  private readonly suspended = new THREE.Scene();
  private readonly living = new THREE.Scene();
  private readonly frustum = new THREE.Frustum();
  private readonly colliders = new Map<number, Collider[]>();
  private readonly rocks: PropSet[] = [];
  private readonly domes: PropSet[] = [];
  private readonly pebbles: PropSet[] = [];
  private readonly stands: { p: StandParams; sets: PropSet[] }[] = [];
  private pebbleCell = NaN;
  fauna: Fauna | null = null;
  /** Il tempo di onde, nubi e foglie, che a una soglia corre; e quello di chi vive, che non cambia. */
  private time = 40; private clock = 40;
  private frame = 0;
  private flash = 0;
  private readonly rnd = Math.random;
  private meteors = Array.from({ length: 4 }, () => ({ t: -1, dur: 1 }));

  private constructor(
    private readonly r: THREE.WebGLRenderer, readonly era: EraDef, readonly ground: Ground, private readonly sky: Sky, private readonly shadows: Shadows,
    private readonly terrain: Terrain, private readonly water: Water | null, private readonly particles: Particles, private readonly pipe: Pipeline, private readonly u: Uniforms,
    /** La traccia della guida, a terra. */ readonly trail: Trail,
  ) {}

  static async load(r: THREE.WebGLRenderer, era: EraDef, q: Quality, progress: (f: number, label: string) => void): Promise<World> {
    progress(0.02, 'Atmosfera');
    const sky = new Sky(r, era.sky);
    await sky.bake();
    progress(0.2, 'Rilievo');
    const ground = await Ground.load(r, era.id, era.layers, era.emissive, sky.sunDir, Math.tan(THREE.MathUtils.degToRad(era.sky.sun.radius)) + 0.006, (f) => progress(0.2 + 0.4 * f, 'Rilievo'));
    const shadows = new Shadows(r, sky.sunDir, q.shadow);

    const u: Uniforms = {
      ...ground.uniforms, ...shadows.uniforms, ...layerUniforms(era.layer),
      uTime: { value: 0 }, uTimePrev: { value: 0 }, uFrame: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSunDir: { value: sky.sunDir }, uSunCol: { value: sky.sunColor }, uSH: { value: sky.sh }, uFlash: { value: new THREE.Vector3() },
      tSky: { value: sky.combined.texture }, uLavaCol: { value: new THREE.Vector3(...era.lavaColor) }, ...seaUniforms(era.sea ?? null, sky.sunDir),
    };
    const pipe = new Pipeline(r, q, era.post, u, sky.atmo.texture, era.sea?.dive ?? null);
    Object.assign(u, pipe.shared, era.life ? pipe.motion : {});
    pipe.sunSolid = (1.7 * sky.sunColor.dot(new THREE.Vector3(0.21, 0.72, 0.07))) / 5000;

    const terrain = new Terrain(ground.field, u, era.glsl, q.density);
    const needWater = era.sea || era.pools ? new Water(r, u, era.sea ?? null, era.pools ?? null) : null;
    const w = new World(r, era, ground, sky, shadows, terrain, needWater, new Particles(era.particles, u), pipe, u, new Trail(u, (x, z) => ground.field.height(x, z)));
    w.opaque.add(terrain.mesh, sky.mesh);
    needWater?.meshes.forEach((m) => w.transparent.add(m));
    w.transparent.add(w.trail.mesh);
    w.particles.meshes.forEach((m) => (w.particles.inWater.has(m) ? w.suspended : w.transparent).add(m));

    progress(0.62, 'Rocce');
    await w.scatter(era, r.capabilities.getMaxAnisotropy());
    progress(0.86, 'Luce');
    r.autoClear = false;
    return w;
  }

  site(x: number, z: number): Site {
    const [gx, gz] = this.ground.field.gradient(x, z, 0.7);
    return { x, z, h: this.ground.field.height(x, z), slope: Math.hypot(gx, gz), field: this.ground.field };
  }

  height(x: number, z: number) { return this.ground.field.height(x, z); }
  get level() { return this.era.sea?.level ?? null; }
  /** Le cose sparse nella scena, una per una; dei massi solo quelli che si notano. */
  each(thing: Thing, visit: (x: number, y: number, z: number, size: number) => void) {
    // Di un albero si guarda il tronco, all'altezza degli occhi, oppure la chioma.
    const parts = (x: number, y: number, z: number, size: number) => { if (size < TALL) visit(x, y, z, size); else { visit(x, y + 0.8, z, 1.8); visit(x, y + size * 0.55, z, size * 0.3); } };
    if (thing === 'masso') this.rocks.forEach((s) => s.each((x, y, z, size) => { if (size > 0.9) visit(x, y, z, size); }));
    else if (thing === 'stromatolite') this.domes.forEach((s) => s.each(visit));
    else { this.stands.forEach((g) => { if (g.p.species === thing) g.sets.forEach((s) => s.each(parts)); }); this.fauna?.of(thing).forEach((s) => s.each(visit)); }
  }
  /** Tutti gli esemplari di una specie che ora esistono, forma per forma. */
  of(species: SpeciesId): readonly PropSet[] { return [...this.stands.filter((g) => g.p.species === species).flatMap((g) => g.sets), ...(this.fauna?.of(species) ?? [])]; }

  private async scatter(era: EraDef, aniso: number) {
    const R = era.rocks, f = this.ground.field, rnd = mulberry(1234), ids = [...new Set([...R.models, ...R.pebbles.models])];
    const models = new Map(await Promise.all(ids.map(async (id) => [id, await loadRock(id, Math.min(4, aniso))] as const)));
    const lists: Instances[] = R.models.map(() => []);
    for (let i = 0; i < R.count; i++) {
      // Metà dei massi entro 200 m dalla partenza: è lì che si guarda da vicino.
      const near = i % 2 === 0, d = near ? 6 + 200 * Math.sqrt(rnd()) : 1000 * Math.sqrt(rnd()), a = rnd() * 6.2832, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const size = R.size[0] + (R.size[1] - R.size[0]) * rnd() ** R.power, s = this.site(x, z);
      if (rnd() > R.chance(s)) continue;
      place(lists[Math.floor(rnd() * lists.length)]!, f, x, z, size, { rnd, sink: R.sink, tilt: R.tilt, align: 0.75 });
      if (size > 0.45) this.collide(x, z, size * 0.72, s.h + size * 0.6);
      // I massi grandi si circondano dei propri frammenti.
      if (size > 1.1) for (let k = Math.floor(3 + rnd() * 7); k > 0; k--) { const b = rnd() * 6.2832, e = size * (0.9 + rnd() * 1.3), px = x + Math.cos(b) * e, pz = z + Math.sin(b) * e; if (R.chance(this.site(px, pz)) > 0) place(lists[Math.floor(rnd() * lists.length)]!, f, px, pz, size * (0.05 + 0.2 * rnd() ** 2), { rnd, sink: 0.36, tilt: 0.3, align: 0.7 }); }
    }
    const scenes = this.shadows.scenes, dm = this.shadows.depthMat;
    R.models.forEach((id, i) => { const p = new PropSet(models.get(id)!, this.u, era.glsl, dm, this.opaque, scenes, lists[i]!.length / 12 + 1); p.set(lists[i]!); this.rocks.push(p); });
    R.pebbles.models.forEach((id) => { const m = models.get(id)!; this.pebbles.push(new PropSet({ ...m, lods: [m.lods[1]!, m.lods[2]!, m.lods[2]!].map((g) => g.clone()) }, this.u, era.glsl, dm, this.opaque, scenes, 9000)); });

    if (era.stromatolites) {
      const S = era.stromatolites, V = 9, sl: Instances[] = Array.from({ length: V }, () => []);
      for (let i = 0; i < S.count; i++) {
        // Crescono a colonie: un centro e parecchi vicini di taglia simile.
        const cz = (rnd() - 0.5) * 520, cx = (rnd() - 0.5) * 260, base = S.size[0] + (S.size[1] - S.size[0]) * rnd() ** 1.8, v = Math.floor(rnd() * V);
        if (rnd() > S.chance(this.site(cx, cz)) || Math.hypot(cx - 34, cz - 40) < 4) continue;
        const n = 1 + Math.floor(rnd() * 9);
        for (let k = 0; k < n; k++) {
          const a = rnd() * 6.2832, d = k ? base * (0.9 + 1.5 * Math.sqrt(k) * rnd()) : 0, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, st = this.site(x, z), size = base * (0.55 + 0.6 * rnd());
          if (S.chance(st) <= 0) continue;
          place(sl[(v + (rnd() < 0.3 ? 1 : 0)) % V]!, f, x, z, size, { rnd, sink: 0.06, tilt: 0.12, align: 0.25, squash: 0.7 + rnd() * 0.6, kind: 1 });
          if (size > 0.3) this.collide(x, z, size * 0.8, st.h + size * 1.3);
        }
      }
      sl.forEach((l, i) => { const p = new PropSet(stromatolite(100 + i * 7, i % 3 === 2), this.u, era.glsl, dm, this.opaque, scenes, l.length / 12 + 1, 1.6); p.set(l); this.domes.push(p); });
    }
    for (const p of era.stands ?? []) this.plant(p, era, dm);
    if (era.life && era.sea) this.fauna = new Fauna(era.life, f, era.sea.level, (x, z) => this.collidersAt(x, z), (m, cap, bias, moves) => new PropSet(m, this.u, era.glsl, dm, this.opaque, scenes, cap, bias, moves ? this.living : null));
    this.opaque.children.sort((a, b) => a.renderOrder - b.renderOrder);
  }

  private plant(p: StandParams, era: EraDef, dm: THREE.RawShaderMaterial) {
    const { lists, solid } = sow(p, SPAWN[era.id], this.ground.field, (x, z) => this.site(x, z), mulberry(p.species.length * 7919 + p.count));
    for (const c of solid) this.collide(c.x, c.z, c.r, c.top);
    const sets = lists.map((l, i) => { const t = new PropSet(creature(p.species, 11 + i * 17), this.u, era.glsl, dm, this.opaque, this.shadows.scenes, l.length / 12 + 1, p.bias); t.set(l); return t; });
    this.stands.push({ p, sets });
  }

  private collide(x: number, z: number, r: number, top: number) {
    const c = { x, z, r, top };
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = cellKey(x + i * r, z + j * r), l = this.colliders.get(k); if (!l) this.colliders.set(k, [c]); else if (!l.includes(c)) l.push(c); }
  }
  /** Gli animali grandi che ora sono lì: fermano chi cammina, ma si spostano, e i percorsi non ne tengono conto. */
  bodiesAt(x: number, z: number): readonly Collider[] { return this.fauna?.bulks.filter((c) => Math.hypot(c.x - x, c.z - z) < c.r + 2) ?? []; }
  collidersAt(x: number, z: number): readonly Collider[] {
    const out = new Set<Collider>();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) this.colliders.get(cellKey(x + i, z + j))?.forEach((c) => out.add(c));
    return [...out];
  }

  /** Ghiaia attorno al giocatore: deterministica per cella, rigenerata quando ci si sposta. */
  private refreshPebbles(cam: THREE.Vector3) {
    const C = 5, ci = Math.floor(cam.x / C), cj = Math.floor(cam.z / C), key = ci * 10007 + cj;
    if (key === this.pebbleCell) return false;
    this.pebbleCell = key;
    const P = this.era.rocks.pebbles, N = 8, lists: Instances[] = P.models.map(() => []);
    for (let j = cj - N; j <= cj + N; j++) for (let i = ci - N; i <= ci + N; i++) {
      const d = Math.hypot(i - ci, j - cj);
      if (d > N) continue;
      const rnd = mulberry((i * 73856093) ^ (j * 19349663)), n = P.density * C * C;
      for (let k = 0; k < n; k++) {
        const x = (i + rnd()) * C, z = (j + rnd()) * C, size = P.size[0] + (P.size[1] - P.size[0]) * rnd() ** 3.2, keep = rnd();
        // Lontano restano solo le pietre più grosse.
        if (size < P.size[0] + (P.size[1] - P.size[0]) * 0.22 * (d / N) ** 2 || keep > P.chance(this.site(x, z))) { rnd(); continue; }
        place(lists[Math.floor(rnd() * lists.length)]!, this.ground.field, x, z, size, { rnd, sink: 0.34, tilt: 0.35, align: 0.8 });
      }
    }
    lists.forEach((l, i) => this.pebbles[i]!.set(l));
    return true;
  }

  private get sets() { return [...this.rocks, ...this.domes, ...this.pebbles, ...this.stands.flatMap((g) => g.sets), ...(this.fauna?.sets ?? [])]; }

  resize(w: number, h: number, dpr: number, dynamic: number) { this.pipe.resize(w, h, dpr, dynamic); }
  set fade(v: number) { this.pipe.fade = v; }
  cut() { this.pipe.cut(); }
  get renderSize() { return this.pipe.size; }

  /** Passando una soglia del tempo: `warp` 0–1, `flow` il verso. `calm`, per chi ha chiesto meno movimento, lascia solo la tinta. */
  cross(warp: number, flow: number, calm: boolean, dt: number) { const w = this.pipe.warp; w.set(calm ? 0 : warp, w.y + flow * dt * 11, 0.5 * warp, flow); }
  /** Quante soglie si hanno alle spalle, anche a metà di una: dove di là la luce è un'altra, sole, cielo e foschia la seguono. */
  set beyond(n: number) {
    const i = this.era.crossings?.findIndex((c) => c.light) ?? -1, light = this.era.crossings?.[i]?.light, k = Math.max(0, Math.min(1, n - i));
    if (!light || k === this.past) return;
    this.daylight ??= { sun: this.sky.sunColor.clone(), sky: this.sky.sh.map((v) => v.clone()) };
    const to = (v: THREE.Vector3, from: THREE.Vector3, f: readonly number[]) => v.set(from.x * (1 + (f[0]! - 1) * k), from.y * (1 + (f[1]! - 1) * k), from.z * (1 + (f[2]! - 1) * k));
    to(this.sky.sunColor, this.daylight.sun, light.sun); this.sky.sh.forEach((v, i) => to(v, this.daylight!.sky[i]!, light.sky));
    this.pipe.blend(light.post, k); this.past = k;
  }
  private past = 0; private daylight: { sun: THREE.Vector3; sky: THREE.Vector3[] } | null = null;

  render(cam: THREE.PerspectiveCamera, dt: number) {
    this.clock += dt; this.time += dt * (1 + RUSH * this.pipe.warp.x * this.pipe.warp.w);
    this.u.uTimePrev!.value = this.u.uTime!.value;
    this.u.uTime!.value = this.time;
    this.u.uFrame!.value = ++this.frame;
    (this.u.uCam!.value as THREE.Vector3).copy(cam.position);
    this.immerse(cam.position, dt);
    this.storm(dt);
    const pebbles = this.refreshPebbles(cam.position), life = this.fauna?.update(cam.position, dt, this.clock);
    this.shadows.update(cam.position, this.sets, pebbles || life?.settled, life?.moving);
    this.water?.update();
    this.trail.update(dt);
    this.pipe.render(this.opaque, this.transparent, this.u.uWet!.value > 0 ? this.suspended : null, life?.moving ? this.living : null, cam, this.sky.sunDir, dt, () => {
      const vp = this.pipe.shared.viewProj.value;
      this.frustum.setFromProjectionMatrix(vp);
      this.terrain.update(cam.position, this.frustum);
      this.sets.forEach((p) => p.update(cam.position, this.frustum));
      this.particles.update(cam, this.pipe.size[1]);
      const s = this.sky.uniforms;
      (s.uInvVP!.value as THREE.Matrix4).makeRotationFromQuaternion(cam.quaternion).multiply(cam.projectionMatrixInverse);
      s.uTime!.value = this.time;
    });
  }

  /** Quanto è sott'acqua l'occhio, 0–1, con un breve adattamento. */
  get submerged() { return this.pipe.submerged; }
  private immerse({ y, z }: THREE.Vector3, dt: number) {
    const { sea } = this.era;
    if (sea?.murk) { const w = seaAt(sea, z); (this.u.uSeaExt!.value as THREE.Vector3).set(...w.absorb); (this.u.uSeaCol!.value as THREE.Vector3).set(...w.scatter); }
    this.u.uWet!.value = wetness(sea, y);
    if (sea?.dive) this.pipe.submerged += ((y < sea.level ? 1 : 0) - this.pipe.submerged) * (1 - Math.exp(-dt * 7));
  }

  /** Fulmini nella cenere e bolidi: eventi casuali, con il suono in ritardo sulla luce. */
  private storm(dt: number) {
    const { lightning, meteors } = this.era.storm, s = this.sky.uniforms, F = s.uFlashSky!.value as THREE.Vector4;
    if (lightning && this.rnd() < lightning * dt) {
      const pl = this.era.sky.plume, a = pl && this.rnd() < 0.7 ? (Math.atan2(pl.x, -pl.z) * 180) / Math.PI + (this.rnd() - 0.5) * 12 : this.rnd() * 360, d = dirFrom(a, 8 + this.rnd() * 16);
      F.set(d.x, d.y, d.z, F.w); this.flash = 1;
      this.events.thunder?.(4 + this.rnd() * 9, 0.4 + this.rnd() * 0.6);
    }
    // Un fulmine è una raffica di scariche, non un lampo solo.
    this.flash = Math.max(0, this.flash - dt * 1.9);
    F.w = this.flash > 0 ? this.flash * (0.35 + 0.65 * Math.max(0, Math.sin(this.flash * 31 + Math.sin(this.flash * 77) * 2))) * 1.3 : 0;
    (this.u.uFlash!.value as THREE.Vector3).set(0.24, 0.27, 0.4).multiplyScalar(F.w * (this.era.id === 'adeano' ? 1 : 0.15));
    const A = s.uMetA!.value as THREE.Vector4[], B = s.uMetB!.value as THREE.Vector4[];
    this.meteors.forEach((m, i) => {
      if (m.t < 0) {
        A[i]!.w = 0;
        if (!meteors || this.rnd() > meteors * dt * 0.5) return;
        const az = (this.rnd() - 0.5) * 220, p = dirFrom(az, 28 + this.rnd() * 38), e = dirFrom(az + (this.rnd() - 0.5) * 46, 3 + this.rnd() * 16), power = 0.25 + this.rnd() ** 3 * 0.75;
        A[i]!.set(p.x, p.y, p.z, 0.001); B[i]!.set(e.x, e.y, e.z, power); m.t = 0; m.dur = 1.1 + this.rnd() * 1.8;
        if (power > 0.5) this.events.impact?.(m.dur + 2 + this.rnd() * 5, power);
      } else { m.t += dt / m.dur; A[i]!.w = m.t >= 1 ? 0 : m.t; if (m.t >= 1) m.t = -1; }
    });
  }

  /** Compila gli shader e scalda le cascate prima di mostrare la scena. */
  async warmup(cam: THREE.PerspectiveCamera) {
    // Anche ciò che dalla partenza non si vede: compilarlo e caricarlo al primo incontro ferma il passo.
    const scenes = [this.opaque, this.transparent, this.suspended, this.living, ...this.shadows.scenes];
    await Promise.all(scenes.map((s) => this.r.compileAsync(s, cam)));
    this.render(cam, 0.016);
    // Chi ora è nascosto ha zero istanze: passa per la scheda video senza disegnare nulla.
    for (const s of scenes) { const hidden: THREE.Object3D[] = []; s.traverse((o) => { if (!o.visible) { o.visible = true; hidden.push(o); } }); this.r.render(s, cam); for (const o of hidden) o.visible = false; }
    await new Promise((ok) => setTimeout(ok, 0));
    for (let i = 0; i < 3; i++) this.render(cam, 0.016);
    this.r.getContext().finish();
  }

  dispose() {
    this.sets.forEach((p) => p.dispose());
    this.terrain.dispose(); this.water?.dispose(); this.particles.dispose(); this.trail.dispose(); this.pipe.dispose(); this.shadows.dispose(); this.sky.dispose(); this.ground.dispose();
  }
}
