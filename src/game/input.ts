export type Action = 'su' | 'giu' | 'sinistra' | 'destra' | 'conferma' | 'indietro' | 'sosta' | 'dati';
export type Device = 'tastiera' | 'gamepad';

const MOVE: Record<string, readonly [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const PAD_ACTIONS: readonly (readonly [number, Action])[] = [[12, 'su'], [13, 'giu'], [14, 'sinistra'], [15, 'destra'], [0, 'conferma'], [1, 'indietro'], [9, 'sosta'], [3, 'dati']];
/** Comandi mentre si cammina. Con il gamepad si salta con A, quindi si legge con X; nei menu A resta la conferma. */
const KEY_WORLD: Record<string, Action> = { Enter: 'conferma', NumpadEnter: 'conferma', Tab: 'dati', KeyP: 'sosta', Escape: 'sosta' };
const PAD_WORLD: readonly (readonly [number, Action])[] = [[2, 'conferma'], [1, 'indietro'], [3, 'dati'], [9, 'sosta']];
const PAD_JUMP = 0, PAD_SINK = 1, PAD_WHEEL = 4, KEY_WHEEL = 'KeyQ';
/** Radianti al secondo a fondo corsa: leva destra, e nel menu Maiusc con le direzioni. */
const TURN_X = 2.9, TURN_Y = 2.1;
/** Quanto si sposta la punta della raggiera per ogni radiante di sguardo: con il mouse bastano un paio di dita. */
const POINT = 5.5;

/** Zona morta radiale con ripresa dolce: niente deriva, niente scatto quando la leva si muove appena. */
export function stick(x: number, y: number, dead = 0.14, power = 1.7): [number, number] {
  const m = Math.hypot(x, y);
  if (m <= dead) return [0, 0];
  const k = Math.min(1, (m - dead) / (0.96 - dead)) ** power / m;
  return [x * k, y * k];
}

const leftStick = (p: Gamepad) => stick(p.axes[0] ?? 0, p.axes[1] ?? 0, 0.16, 1.3), rightStick = (p: Gamepad) => stick(p.axes[2] ?? 0, p.axes[3] ?? 0);
const inUse = (p: Gamepad) => p.buttons.some((b) => b.pressed) || [...leftStick(p), ...rightStick(p)].some(Boolean);

/** Somma i tasti di movimento; la diagonale non è più veloce. */
export function keysToMove(down: ReadonlySet<string>): [number, number] {
  let x = 0, y = 0;
  const seen = new Set<string>();
  for (const k of down) { const m = MOVE[k]; if (!m || seen.has(String(m))) continue; seen.add(String(m)); x += m[0]; y += m[1]; }
  const l = Math.hypot(x, y);
  return l > 1 ? [x / l, y / l] : [x, y];
}

/** Tastiera, mouse e gamepad fusi in un solo stato, letto una volta per fotogramma. */
export class Input {
  device: Device = 'tastiera';
  move: [number, number] = [0, 0];
  /** Rotazione richiesta in questo fotogramma, in radianti prima della sensibilità. */
  look: [number, number] = [0, 0];
  run = false;
  zoom = 0;
  /** Sott'acqua: 1 sale, -1 scende, finché si tiene premuto. */
  rise = 0;
  /** La raggiera è aperta finché si tiene premuto LB o Q: leve, tasti e mouse la puntano invece di muovere chi cammina. */
  wheel = false;
  /** Dove punta, dentro un cerchio di raggio 1; verso il basso y cresce. Lasciata la leva, resta dov'era. */
  aim: [number, number] = [0, 0];
  onAction: (a: Action) => void = () => {};
  onDevice: (d: Device) => void = () => {};
  onUnlock: () => void = () => {};

  /** Si sta camminando: vale anche senza puntatore bloccato, per esempio passando dal gamepad alla tastiera. */
  private walking = false;
  private readonly down = new Set<string>();
  private mouse: [number, number] = [0, 0];
  private jumpQueued = false;
  private mouseZoom = false;
  private padHeld = new Map<number, number>();
  private padRun = false;
  /** Tasti del gamepad premuti da quando si cammina: la A che ha scelto «Riprendi» non deve anche far salire. */
  private readonly padFresh = new Set<number>();

  constructor(private readonly canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      this.use('tastiera');
      const world = this.walking ? KEY_WORLD[e.code] : undefined;
      if (this.walking && (MOVE[e.code] || e.code === 'Space' || world)) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code);
      if (this.walking && e.code === 'Space') this.jumpQueued = true;
      if (world) this.act(world);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.clear());
    window.addEventListener('mousemove', (e) => {
      if (e.movementX || e.movementY) this.use('tastiera');
      if (!this.locked) return;
      // Alcuni browser emettono salti isolati enormi quando il puntatore è bloccato.
      if (Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return;
      this.mouse[0] += e.movementX; this.mouse[1] += e.movementY;
    });
    window.addEventListener('mousedown', (e) => { if (this.locked && e.button === 2) this.mouseZoom = true; });
    window.addEventListener('mouseup', (e) => { if (e.button === 2) this.mouseZoom = false; });
    window.addEventListener('contextmenu', (e) => { if (this.locked || e.target === canvas) e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => { this.clear(); if (!this.locked) this.onUnlock(); });
  }

  get locked() { return document.pointerLockElement === this.canvas; }
  /** Chiede il puntatore. Fallisce senza un gesto dell'utente (gamepad): lì il mouse non serve. */
  async lock(): Promise<boolean> {
    if (this.locked) return true;
    const ask = async (o?: { unadjustedMovement: boolean }) => { await (this.canvas.requestPointerLock as (o?: object) => Promise<void> | void).call(this.canvas, o); };
    try { await ask({ unadjustedMovement: true }); } catch { try { await ask(); } catch { return false; } }
    return true;
  }
  unlock() { if (this.locked) document.exitPointerLock(); }

  clear() { this.down.clear(); this.mouse = [0, 0]; this.jumpQueued = false; this.mouseZoom = false; this.padRun = false; this.wheel = false; }
  takeJump() { const j = this.jumpQueued; this.jumpQueued = false; return j; }

  use(d: Device) { if (d !== this.device) { this.device = d; this.onDevice(d); } }

  /** `walking` è falso nei menu: lì leva e croce spostano la selezione. */
  poll(dt: number, walking: boolean) {
    this.gather(dt, walking);
    this.wheel = walking && (this.down.has(KEY_WHEEL) || this.padFresh.has(PAD_WHEEL));
    if (!this.wheel) { this.aim = [0, 0]; return; }
    const [mx, my] = this.move, x = mx || my ? mx : this.aim[0] + this.look[0] * POINT, y = mx || my ? -my : this.aim[1] + this.look[1] * POINT, l = Math.max(1, Math.hypot(x, y));
    this.aim = [x / l, y / l];
    this.move = [0, 0]; this.look = [0, 0]; this.run = false; this.zoom = 0; this.rise = 0; this.jumpQueued = false;
  }

  /** Con la raggiera aperta passa solo il menu: il resto aspetta che la si lasci. */
  private act(a: Action) { if (!this.wheel || a === 'sosta') this.onAction(a); }

  private gather(dt: number, walking: boolean) {
    this.walking = walking;
    this.move = walking ? keysToMove(this.down) : [0, 0];
    this.look = [this.mouse[0] * 0.0021, this.mouse[1] * 0.0021];
    this.mouse = [0, 0];
    this.run = this.down.has('ShiftLeft') || this.down.has('ShiftRight');
    this.zoom = this.mouseZoom ? 1 : 0;
    if (!walking && this.run) { const [x, y] = keysToMove(this.down); this.look[0] += x * TURN_X * dt; this.look[1] -= y * TURN_Y * dt; }
    const lift = () => { this.rise = !walking ? 0 : +(this.down.has('Space') || this.padFresh.has(PAD_JUMP)) - +(this.down.has('KeyC') || this.padFresh.has(PAD_SINK)); };
    lift();

    // Può essercene più d'uno, anche virtuale: vale quello che si sta usando.
    const pads = (navigator.getGamepads?.() ?? []).filter((p) => !!p?.connected && p.mapping === 'standard') as Gamepad[], used = pads.find(inUse), pad = used ?? pads[0];
    if (!pad) return;
    if (used) this.use('gamepad');
    const [lx, ly] = leftStick(pad), [rx, ry] = rightStick(pad);
    // La leva destra guarda attorno nel mondo e gira il pianeta nel menu.
    this.look[0] += rx * TURN_X * dt; this.look[1] += ry * TURN_Y * dt;
    if (walking) {
      if (lx || ly) this.move = [lx, -ly];
      this.zoom = Math.max(this.zoom, pad.buttons[6]?.value ?? 0);
      // L3 attiva la corsa finché ci si muove; RB la tiene premuta.
      if (this.pressed(pad, 10)) this.padRun = !this.padRun;
      if (!lx && !ly) this.padRun = false;
      this.run ||= this.padRun || !!pad.buttons[5]?.pressed;
      if (this.pressed(pad, PAD_JUMP)) this.jumpQueued = true;
      this.pressed(pad, PAD_WHEEL);
      for (const [i, a] of PAD_WORLD) if (this.pressed(pad, i)) this.act(a);
      lift();
      return;
    }
    for (const [i, a] of PAD_ACTIONS) if (this.pressed(pad, i, i >= 12)) this.onAction(a);
    // Anche la leva sinistra muove la selezione, con ripetizione.
    const dir = Math.hypot(lx, ly) < 0.4 ? null : Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 'destra' : 'sinistra') : ly > 0 ? 'giu' : 'su';
    if (this.repeat(100, !!dir)) this.onAction(dir as Action);
    this.padFresh.clear();
  }

  private pressed(p: Gamepad, i: number, rep = false) {
    const on = !!p.buttons[i]?.pressed;
    if (rep) return this.repeat(i, on);
    const was = this.padHeld.has(i);
    if (on) this.padHeld.set(i, 0); else { this.padHeld.delete(i); this.padFresh.delete(i); }
    if (on && !was) this.padFresh.add(i);
    return on && !was;
  }
  private repeat(id: number, on: boolean) {
    if (!on) { this.padHeld.delete(id); return false; }
    const next = this.padHeld.get(id), now = performance.now();
    if (next !== undefined && now < next) return false;
    this.padHeld.set(id, now + (next === undefined ? 380 : 130));
    return true;
  }
}
