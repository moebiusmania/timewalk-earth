import type * as THREE from 'three';
import { SPAWN, WALK_RADIUS, type EraId } from '../eras/layout';
import type { Site, SurfaceKind } from '../eras/types';
import type { Collider } from '../engine/world';
import type { Input } from './input';
import type { Settings } from './settings';

/** Ciò che serve per camminare: separato dal mondo grafico per poterlo provare da solo. */
export type Walkable = {
  era: { id: EraId; sea?: { level: number; dive?: unknown }; blocked(s: Site): boolean; surfaceAt(s: Site): SurfaceKind };
  site(x: number, z: number): Site;
  collidersAt(x: number, z: number): readonly Collider[];
  /** Ciò che ferma il passo ma si muove. */
  bodiesAt?(x: number, z: number): readonly Collider[];
};

const EYE = 1.7, WALK = 3.1, RUN = 6.6, BODY = 0.32, STEP = 0.2, MAX_CLIMB = 1.15, GRAVITY = 9.81, JUMP = 3.9;
/** Sott'acqua il corpo pesa quasi nulla: si ricade piano e ogni passo spinge contro l'acqua. */
const SINK = 2.4, PUSH = 2.3, WADE = 0.62;
/** A nuoto: velocità in verticale, quanto l'occhio emerge restando a galla, a che distanza dal fondo ci si riposa. */
const SWIM = 1.9, AFLOAT = 0.16, SETTLE = 0.45;
/** Chinandosi: di quanto scende l'occhio, quanto resta della velocità. */
const CROUCH = 1.15, CREEP = 0.45;

export class Player {
  x: number; z: number; y: number;
  yaw: number; pitch = 0;
  onStep: (surface: SurfaceKind, force: number) => void = () => {};
  /** Vicino al limite dell'area esplorabile, 0–1. */
  edge = 0;
  /** Quanto si è chini, 0–1. */
  crouch = 0;
  private vx = 0; private vz = 0; private vy = 0;
  private grounded = true;
  /** Staccato dal fondo con le proprie forze: l'acqua regge, si resta alla quota a cui ci si ferma. */
  private swimming = false;
  private stride = 0;
  private bob = 0;
  private dip = 0;
  private zoom = 0;

  constructor(private readonly world: Walkable) {
    const s = SPAWN[world.era.id];
    this.x = s.x; this.z = s.z; this.yaw = s.yaw;
    this.y = world.site(s.x, s.z).h;
  }

  /** Quanto del corpo è nell'acqua, 0–1. */
  private get immersion() { const { sea } = this.world.era; return sea ? Math.max(0, Math.min(1, (sea.level - this.y) / EYE)) : 0; }
  get speed() { return Math.hypot(this.vx, this.vz); }
  /** L'occhio è sotto il pelo dell'acqua, in un mare in cui ci si può immergere. */
  private get under() { const { sea } = this.world.era; return !!sea?.dive && this.y + EYE < sea.level; }
  /** Vero finché si può salire e scendere: con la testa sott'acqua, o a galla dopo essere risaliti. */
  get diving() { return this.swimming || this.under; }

  update(dt: number, input: Pick<Input, 'move' | 'look' | 'run' | 'zoom' | 'rise' | 'takeJump'>, set: Settings) {
    this.zoom += (input.zoom - this.zoom) * (1 - Math.exp(-dt * 9));
    const lk = set.look * (1 - 0.62 * this.zoom);
    this.yaw -= input.look[0] * lk;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - input.look[1] * lk * (set.invertY ? -1 : 1)));

    const [mx, my] = input.move, s = Math.sin(this.yaw), c = Math.cos(this.yaw), here = this.world.site(this.x, this.z), { sea } = this.world.era, wet = this.immersion;
    const hop = input.takeJump();
    // Lo stesso tasto con cui si scende a nuoto: con i piedi a terra ci si china.
    this.crouch += ((this.grounded && !hop && input.rise < 0 ? 1 : 0) - this.crouch) * (1 - Math.exp(-dt * 7));
    if (this.under && !this.swimming && (hop || input.rise > 0 || (input.rise < 0 && !this.grounded))) { this.swimming = true; this.grounded = false; if (hop) this.vy = Math.max(this.vy, 1); }
    let wx = mx * c - my * s, wz = -mx * s - my * c;
    // Salita e acqua rallentano; in discesa si va appena più svelti.
    const [gx, gz] = here.field.gradient(this.x, this.z, 0.8), climb = this.swimming ? 0 : gx * wx + gz * wz;
    const top = (input.run && my > -0.2 ? RUN : WALK) * (climb > 0 ? 1 / (1 + 1.25 * climb) : 1 + Math.min(0.12, -climb * 0.2)) * (sea && here.h < sea.level - 0.12 ? WADE : 1) * (1 - (1 - CREEP) * this.crouch);
    wx *= top; wz *= top;
    const k = 1 - Math.exp(-dt * (this.grounded ? (mx || my ? 9 : 12) : this.swimming ? 3.2 : 1.6));
    this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k;

    // L'area esplorabile finisce con dolcezza: la componente verso l'esterno si spegne.
    const r = Math.hypot(this.x, this.z);
    this.edge = Math.max(0, Math.min(1, (r - (WALK_RADIUS - 26)) / 20));
    const out = r > 1 ? (this.vx * this.x + this.vz * this.z) / r : 0;
    if (out > 0) { this.vx -= (this.x / r) * out * this.edge; this.vz -= (this.z / r) * out * this.edge; }

    const dist = this.speed * dt, n = Math.max(1, Math.ceil(dist / STEP));
    for (let i = 0; i < n; i++) this.advance((this.vx * dt) / n, (this.vz * dt) / n);

    const ground = this.world.site(this.x, this.z);
    if (this.grounded && hop) { this.vy = JUMP + (PUSH - JUMP) * wet; this.grounded = false; }
    if (this.grounded) {
      // Piede a terra: il corpo segue il rilievo, ma un gradino improvviso diventa una caduta.
      if (this.y - ground.h > 0.55) { this.grounded = false; this.vy = 0; } else this.y += (ground.h - this.y) * (1 - Math.exp(-dt * 22));
    }
    if (this.swimming) this.swim(dt, input.rise * (input.run ? 1.5 : 1), ground, sea!.level + AFLOAT - EYE);
    else if (!this.grounded) {
      this.vy -= (GRAVITY + (SINK - GRAVITY) * wet) * dt; this.vy *= Math.exp(-dt * 0.9 * wet); this.y += this.vy * dt;
      if (this.y <= ground.h) { const hit = Math.min(1, -this.vy / 9); this.y = ground.h; this.grounded = true; this.vy = 0; this.dip = 0.05 + 0.22 * hit; this.onStep(this.world.era.surfaceAt(ground), 0.8 + hit); }
    }
    this.dip *= Math.exp(-dt * 7);
    this.walkCycle(dt, ground);
  }

  /** Si sale e si scende finché si tiene premuto; vicino al fondo, senza spinta, ci si riposa e si torna a camminare. */
  private swim(dt: number, rise: number, ground: Site, surface: number) {
    const want = !rise && this.y - ground.h < SETTLE ? -0.5 : Math.min(rise * SWIM, (surface - this.y) * 4);
    this.vy += (want - this.vy) * (1 - Math.exp(-dt * 4));
    this.y = Math.min(this.y + this.vy * dt, Math.max(surface, this.y));
    if (this.y > ground.h) return;
    this.dip = 0.04; this.y = ground.h; this.vy = 0; this.swimming = false; this.grounded = true;
    this.onStep(this.world.era.surfaceAt(ground), 0.5);
  }

  /** Un passo tocca terra ogni mezzo ciclo dell'oscillazione. */
  private walkCycle(dt: number, ground: Site) {
    const v = this.speed, moving = this.grounded && v > 0.35;
    this.bob += ((moving ? Math.min(1, v / WALK) * (1 - 0.55 * this.immersion) : 0) - this.bob) * (1 - Math.exp(-dt * 8));
    if (!moving) return;
    const before = Math.floor(this.stride), len = 0.72 + 0.075 * v;
    this.stride += (v * dt) / len;
    if (Math.floor(this.stride) !== before) this.onStep(this.world.era.surfaceAt(ground), 0.45 + 0.55 * Math.min(1, v / RUN));
  }

  private advance(dx: number, dz: number) {
    // Se il passo diretto è impedito si scivola lungo l'ostacolo, un asse alla volta.
    if (!this.tryStep(dx, dz)) { const a = this.tryStep(dx, 0), b = this.tryStep(0, dz); if (!a) this.vx *= 0.6; if (!b) this.vz *= 0.6; }
    for (const c of [...this.world.collidersAt(this.x, this.z), ...(this.world.bodiesAt?.(this.x, this.z) ?? [])]) {
      if (this.y >= c.top) continue;
      const ex = this.x - c.x, ez = this.z - c.z, d = Math.hypot(ex, ez), min = c.r + BODY;
      if (d >= min || d < 1e-5) continue;
      const px = c.x + (ex / d) * min, pz = c.z + (ez / d) * min;
      if (!this.world.era.blocked(this.world.site(px, pz))) { this.x = px; this.z = pz; }
    }
  }

  private tryStep(dx: number, dz: number): boolean {
    if (!dx && !dz) return true;
    const a = this.world.site(this.x, this.z), b = this.world.site(this.x + dx, this.z + dz);
    if (this.world.era.blocked(b) && !this.world.era.blocked(a)) return false;
    if (b.slope > MAX_CLIMB && b.h > a.h && this.y <= b.h + 0.4) return false;
    this.x += dx; this.z += dz;
    return true;
  }

  apply(cam: THREE.PerspectiveCamera, set: Settings) {
    const amp = set.bob ? this.bob * (0.6 + 0.4 * Math.min(1, this.speed / RUN)) : 0, ph = this.stride * Math.PI, side = Math.sin(ph) * 0.028 * amp;
    cam.position.set(this.x + Math.cos(this.yaw) * side, this.y + EYE - CROUCH * this.crouch - this.dip - (1 - Math.abs(Math.cos(ph))) * 0.055 * amp, this.z - Math.sin(this.yaw) * side);
    cam.rotation.set(this.pitch, this.yaw, Math.sin(ph) * 0.0035 * amp, 'YXZ');
    cam.fov = set.fov * (1 - 0.58 * this.zoom);
  }
}
