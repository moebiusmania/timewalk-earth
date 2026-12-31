import type { Shot } from '../engine/planet';
import { lookAt, turn, type Look } from '../eras/looks';
import { ageAt, STOPS, TODAY } from '../eras/timeline';

/** Alba vista da un'orbita bassa: l'Italia di notte e il Sole che spunta a est. */
const TITLE: Omit<Shot, 'lon' | 'lat'> & { lon: number; lat: number } = { far: 1.34, x: 0, y: 0, lens: 0.62, pitch: 0.69, roll: -1.02, lon: 3, lat: 37, sunX: 0.3, sunY: 0.74, sunZ: -0.655, moonX: -1.05, moonY: 1.7 };
const MENU: Omit<Shot, 'lon' | 'lat'> = { far: 4.05, x: 0.2, y: 0.04, lens: 0.3, pitch: 0, roll: -0.2, sunX: 0.8, sunY: 0.46, sunZ: 0.27, moonX: -0.86, moonY: 0.56 };
/** Pochi chilometri sopra la superficie, con lo sguardo già verso l'orizzonte. */
const DIVE: Omit<Shot, 'lon' | 'lat'> = { ...MENU, far: 1.008, x: 0, y: 0, lens: 0.7, pitch: 1.2, roll: 0, moonX: -0.86, moonY: 1.6 };
const EARTH_KM = 6371;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * x * (x * (x * 6 - 15) + 10); };
const blend = <T extends Record<string, number>>(a: T, b: T, k: number) => Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n]!, b[n]!, k)])) as T;

/** Avvicinamento smorzato con velocità massima: si può cambiare meta a metà strada senza scatti. */
export function damp(x: number, v: number, to: number, time: number, max: number, dt: number): [number, number] {
  const w = 2 / time, e = Math.exp(-w * dt), d = Math.max(-max * time, Math.min(max * time, x - to)), t = (v + w * d) * dt;
  return [x - d + (d + t) * e, (v - w * t) * e];
}

/** La regia del menu: dove siamo nel tempo e da dove guarda la macchina da presa. */
export class Orbit {
  /** Posizione fra le tappe: 0 = Adeano, `TODAY` = oggi. */
  p = TODAY;
  /** Tappe al secondo. */
  speed = 0;
  time = 0;
  private goal = TODAY;
  private hurry = false;
  private intro = 0; private introOn = false;
  private fall = 0; private fallTo = 0; private landed: (() => void) | null = null;
  private reveal = 0;
  private falling = 0;
  private spin = [0, 0]; private push = [0, 0];
  /** Con meno animazioni si va dritti alla meta: niente corsa nel tempo, niente tuffo. */
  constructor(private readonly still = false) {}

  get age() { return ageAt(this.p); }
  get arrived() { return Math.abs(this.p - this.goal) < 0.004; }
  /** Abbastanza vicino perché il testo compaia mentre il pianeta si assesta. */
  get near() { return Math.abs(this.p - this.goal) < 0.12; }
  /** Quanto si corre, nel tempo o in caduta: lo segue il vento. */
  get rush() { return Math.max(Math.abs(this.speed), this.falling * 5); }
  /** Quota sul livello del mare, in km. */
  get altitude() { return (this.shot().far - 1) * EARTH_KM; }
  get look(): Look { return lookAt(this.p); }

  /** Lascia il titolo e parte verso una tappa. */
  start(i: number) { this.introOn = true; this.go(i); }
  go(i: number) {
    this.goal = Math.max(0, Math.min(STOPS.length - 1, i));
    this.push = [0, 0];
    if (this.still) { this.p = this.goal; this.speed = 0; this.intro = this.introOn ? 1 : 0; }
  }
  /** Taglia corto il viaggio iniziale. */
  skip() { this.hurry = true; }
  drag(dx: number, dy: number) { this.push[0] = -dx * 1.8; this.push[1] = dy * 1.8; this.spin[0]! += -dx * 0.14; this.spin[1]! += dy * 0.14; }

  dive() { this.fallTo = 1; if (this.still) this.fall = 1; return new Promise<void>((ok) => { this.landed = ok; }); }
  /** Di ritorno dal mondo: si riemerge dalla stessa tappa. */
  rise(i: number) { this.goal = this.p = i; this.speed = 0; this.intro = 1; this.introOn = true; this.fall = this.still ? 0 : 1; this.fallTo = 0; this.landed = null; this.spin = [0, 0]; }

  update(dt: number) {
    this.time += dt;
    this.reveal = Math.min(1, this.reveal + dt / 1.6);
    const long = this.goal === 0 && this.p > 3;
    [this.p, this.speed] = damp(this.p, this.speed, this.goal, this.hurry ? 0.3 : 0.42, this.introOn ? (this.hurry ? 24 : long ? 2.5 : 3.4) : 0, dt);
    if (this.arrived) this.hurry = false;
    if (this.introOn) this.intro = Math.min(1, this.intro + dt / (this.hurry ? 0.9 : 3.6));
    const step = Math.max(-dt / 2.4, Math.min(dt / 2.1, this.fallTo - this.fall));
    this.fall += step;
    this.falling = dt > 0 ? Math.abs(step) / dt : 0;
    if (this.fallTo === 1 && this.fall >= 0.999) { this.landed?.(); this.landed = null; }
    for (const i of [0, 1] as const) { this.spin[i]! += this.push[i]! * dt; this.push[i]! *= Math.exp(-dt * 2.2); }
    if (!this.still) this.spin[0]! += dt * 0.55;
    // Cambiando tappa il pianeta torna a mostrare il lato previsto.
    const back = 1 - Math.exp(-dt * 2.4 * Math.min(1, Math.abs(this.speed)));
    this.spin[0]! += turn(this.spin[0]!, 0) * back; this.spin[1]! *= 1 - back;
    this.spin[1] = Math.max(-70, Math.min(70, this.spin[1]!));
  }

  shot(): Shot {
    const l = this.look, k = ease(this.intro), f = this.fall ** 2.2 * (3.2 - 2.2 * this.fall), { lon, lat, ...title } = TITLE;
    const s = blend(blend(title, MENU, k), DIVE, f);
    // La discesa è regolare in logaritmo: ogni istante dimezza la quota, come una vera caduta verso un paesaggio.
    if (f > 0) s.far = 1 + Math.exp(mix(Math.log(mix(title.far, MENU.far, k) - 1), Math.log(DIVE.far - 1), f));
    return { ...s, lon: lon + turn(lon, l.lon) * k + this.spin[0]!, lat: Math.max(-85, Math.min(85, mix(lat, l.lat, k) + this.spin[1]! * k)) };
  }
  get shown() { return this.reveal; }
}
