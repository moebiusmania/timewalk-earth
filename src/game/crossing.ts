import type { PostParams } from '../engine/pipeline';

/** Un confine nel tempo: da una parte e dall'altra dello stesso luogo sono passati milioni di anni. */
export type Passage = { title: string; text: string };
export type Crossing = {
  /** La linea da attraversare, z per ogni x: z maggiore è il lato da cui si arriva, minore quello lontano. */
  line: (x: number) => number;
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

/** Segue chi cammina lungo le soglie di un'epoca, in fila dalla partenza, e dice quando ne passa una; intanto fa scorrere l'età e piega l'immagine. */
export class Threshold {
  /** Quante soglie si hanno alle spalle. */
  private side: number;
  /** Lo stesso conto, ma ci arriva con il tempo del viaggio: fra un intero e l'altro si sta passando. */
  private k: number;
  /** Verso in cui corre il tempo, −1 indietro, +1 avanti: cambia dolcemente anche se si torna sui propri passi. */
  flow = 0;

  constructor(private readonly all: readonly Crossing[], x: number, z: number) { this.side = this.k = passed(all, x, z); }

  update(dt: number, x: number, z: number): { way: 'back' | 'forth'; passage: Passage } | null {
    const was = this.side;
    while (this.side < this.all.length && z < this.all[this.side]!.line(x) - SLACK) this.side++;
    while (this.side > 0 && z > this.all[this.side - 1]!.line(x) + SLACK) this.side--;
    const left = this.side - this.k, step = dt / RUN;
    this.k = Math.abs(left) <= step ? this.side : this.k + Math.sign(left) * step;
    const going = Math.sign(this.side - this.k);
    this.flow += ((going && going * heading(this.all[going > 0 ? Math.floor(this.k) : Math.ceil(this.k) - 1]!)) - this.flow) * (1 - Math.exp(-dt * 3));
    if (this.side === was) return null;
    const c = this.all[Math.max(this.side, was) - 1]!, way = Math.sign(this.side - was) === heading(c) ? 'forth' : 'back';
    return { way, passage: c[way] };
  }

  /** Quanto si piega l'immagine: zero ai due capi di ogni passaggio, pieno a metà. */
  get warp() { return Math.sin(Math.PI * (this.k % 1)) ** 2; }
  /** Lo stesso viaggio, con partenza e arrivo dolci. */
  get beyond() { const i = Math.floor(this.k), f = this.k - i; return i + f * f * (3 - 2 * f); }
  get age() { const b = this.beyond, i = Math.min(Math.floor(b), this.all.length - 1), [from, to] = this.all[i]!.ages; return from + (to - from) * (b - i); }
}

/** Dove va il tempo passando sul lato lontano. */
const heading = (c: Crossing) => (c.ages[1] > c.ages[0] ? -1 : 1);
/** Quante soglie ha alle spalle chi si trova in un punto. */
export const passed = (all: readonly Crossing[], x: number, z: number) => all.filter((c) => z < c.line(x)).length;
