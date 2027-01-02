import type { PostParams } from '../engine/pipeline';

/** Un confine nel tempo: da una parte e dall'altra dello stesso luogo sono passati milioni di anni. */
export type Passage = { title: string; text: string };
export type Crossing = {
  /** La linea da attraversare: z maggiore è il lato da cui si arriva, minore quello lontano. */
  z: number;
  /** Milioni di anni fa sui due lati: da qui si sa se attraversando si va indietro o avanti nel tempo. */
  ages: readonly [near: number, far: number];
  /** Che cosa si legge andando indietro nel tempo, e che cosa andando avanti. */
  back: Passage; forth: Passage;
  /** La luce del lato lontano, dove è un'altra: quanto resta del sole e del chiarore del cielo, e come la vede l'occhio. */
  light?: { sun: readonly [number, number, number]; sky: readonly [number, number, number]; post: PostParams };
};

/** Metri oltre la linea prima che il passaggio scatti: chi esita sul confine non va avanti e indietro. */
export const SLACK = 3;
/** Secondi di viaggio da un lato all'altro. */
const RUN = 3.6;

/** Segue chi cammina e dice quando passa il confine; intanto fa scorrere l'età e piega l'immagine. */
export class Threshold {
  private side: 0 | 1;
  /** Quanto si è già dal lato lontano, 0–1. */
  private k: number;
  /** Dove va il tempo passando sul lato lontano. */
  private readonly heading: -1 | 1;
  /** Verso in cui corre il tempo, −1 indietro, +1 avanti: cambia dolcemente anche se si torna sui propri passi. */
  flow = 0;

  constructor(private readonly c: Crossing, z: number) { this.side = z < c.z ? 1 : 0; this.k = this.side; this.heading = c.ages[1] > c.ages[0] ? -1 : 1; }

  update(dt: number, z: number): 'back' | 'forth' | null {
    const was = this.side;
    if (z < this.c.z - SLACK) this.side = 1; else if (z > this.c.z + SLACK) this.side = 0;
    const left = this.side - this.k, step = Math.sign(left) * Math.min(Math.abs(left), dt / RUN);
    this.k += step;
    this.flow += (this.heading * Math.sign(this.side - this.k) - this.flow) * (1 - Math.exp(-dt * 3));
    return this.side === was ? null : (this.side === 1) === (this.heading === 1) ? 'forth' : 'back';
  }

  /** Quanto si piega l'immagine: zero ai due capi, pieno a metà del viaggio. */
  get warp() { return this.k > 0 && this.k < 1 ? Math.sin(Math.PI * this.k) ** 2 : 0; }
  /** Lo stesso viaggio, con partenza e arrivo dolci. */
  get beyond() { return this.k * this.k * (3 - 2 * this.k); }
  get age() { const [a, b] = this.c.ages; return a + (b - a) * this.beyond; }
}
