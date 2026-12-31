/** Un confine nel tempo: da una parte e dall'altra dello stesso luogo sono passati milioni di anni. */
export type Passage = { title: string; text: string };
export type Crossing = {
  /** La linea da attraversare: z maggiore è il lato della terra, minore quello del mare. */
  z: number;
  /** Milioni di anni fa sui due lati. */
  ages: readonly [land: number, sea: number];
  /** Che cosa si legge andando verso il mare, indietro nel tempo, e tornando a terra, in avanti. */
  back: Passage; forth: Passage;
};

/** Metri oltre la linea prima che il passaggio scatti: chi esita sul confine non va avanti e indietro. */
export const SLACK = 3;
/** Secondi di viaggio da un lato all'altro. */
const RUN = 3.6;

/** Segue chi cammina e dice quando passa il confine; intanto fa scorrere l'età e piega l'immagine. */
export class Threshold {
  private side: 0 | 1;
  /** Quanto si è già dalla parte del mare, 0–1. */
  private k: number;
  /** Verso in cui corre il tempo, −1 indietro, +1 avanti: cambia dolcemente anche se si torna sui propri passi. */
  flow = 0;

  constructor(private readonly c: Crossing, z: number) { this.side = z < c.z ? 1 : 0; this.k = this.side; }

  update(dt: number, z: number): 'back' | 'forth' | null {
    const was = this.side;
    if (z < this.c.z - SLACK) this.side = 1; else if (z > this.c.z + SLACK) this.side = 0;
    const left = this.side - this.k, step = Math.sign(left) * Math.min(Math.abs(left), dt / RUN);
    this.k += step;
    this.flow += (-Math.sign(this.side - this.k) - this.flow) * (1 - Math.exp(-dt * 3));
    return this.side === was ? null : this.side ? 'back' : 'forth';
  }

  /** Quanto si piega l'immagine: zero ai due capi, pieno a metà del viaggio. */
  get warp() { return this.k > 0 && this.k < 1 ? Math.sin(Math.PI * this.k) ** 2 : 0; }
  get age() { const [a, b] = this.c.ages, k = this.k; return a + (b - a) * (k * k * (3 - 2 * k)); }
}
