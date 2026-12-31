import type { EraId } from '../eras/layout';
import type { Observation } from '../eras/types';
import { turn, type Bearing } from '../game/compass';
import type { Passage } from '../game/crossing';
import { HORIZON, type Target } from '../game/gaze';
import { clearReadings, loadReadings, readingId, saveReading } from '../game/readings';
import { el, keyLine, keyRows, number, type KeyRow } from './dom';

/** Tutti i comandi nel mondo: la legenda e il menu leggono lo stesso elenco. */
export const CONTROLS: readonly KeyRow[] = [
  [['WASD'], ['Leva sinistra'], 'cammina'], [['Mouse'], ['Leva destra'], 'guarda'], [['Maiusc'], ['L3', 'RB'], 'corri'], [['Spazio'], ['A'], 'salta', 'terra'], [['C'], ['B'], 'abbassati', 'terra'], [['Spazio', 'C'], ['A', 'B'], 'sali, scendi', 'mare'],
  [['Tasto destro'], ['LT'], 'osserva da vicino'], [['Invio'], ['X'], 'leggi'], [['Q'], ['LB'], 'scelta rapida'], [['Tab'], ['Y'], 'dati dell’epoca'], [['Esc'], ['Start'], 'menu'],
];
const READ: KeyRow = [['Invio'], ['X'], 'leggi'], CLOSE: KeyRow = [['Invio'], ['X'], 'chiudi'];
const MARGIN = 28, GAP = 84;
/** Secondi per cui resta il testo di una soglia. */
const READING = 20;
/** La bussola mostra mezzo orizzonte; oltre questa elevazione, per trovare una cosa bisogna alzare gli occhi. */
const HALF = Math.PI / 2, EDGE = HALF * 0.62, HIGH = Math.PI * 0.155;

/** «A 12 m da te», «Nel cielo». */
export const whereabouts = (d: number) => (d >= HORIZON * 0.99 ? 'Nel cielo' : d < 1.5 ? 'A un passo da te' : d < 1000 ? `A ${number(Math.round(d))} m da te` : `A ${number(d / 1000)} km da te`);

/** Ciò che si vede sopra il mondo: il punto su quello che si guarda, la scheda in cui si apre, quante se ne sono lette e da che parte stanno, la legenda dei tasti. */
export class Visor {
  private readonly name = el('span', { class: 'punto-nome' });
  private readonly dot = el('div', { class: 'punto' }, el('span', { class: 'mira' }), el('p', { class: 'invito' }, this.name, ...keyLine(READ)));
  private readonly wire = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  private readonly wires = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  private readonly where = el('p', { class: 'dove' });
  private readonly sheet = el('div', { class: 'corpo' });
  private readonly panel = el('aside', { class: 'lettura telaio', 'aria-live': 'polite' }, this.sheet);
  private readonly keys = el('div', { class: 'legenda telaio' }, ...keyRows(CONTROLS));
  private readonly edge = el('p', { class: 'avviso telaio', role: 'status' }, 'Oltre questo punto il rilievo è solo panorama. Torna verso il centro.');
  /** Passata una soglia del tempo: l'età che scorre e poche righe su che cosa è successo. */
  private readonly years = el('b', {}); private readonly story = el('div', { role: 'status' });
  private readonly passage = el('aside', { class: 'soglia telaio' }, el('p', { class: 'soglia-eta', 'aria-hidden': 'true' }, this.years, ' milioni di anni fa'), this.story);
  private left = 0;
  private readonly tally = el('p', { class: 'letture', role: 'img' });
  private readonly compass = el('div', { class: 'bussola', 'aria-hidden': 'true' });
  /** La rosa: una tacca ogni 15°, ai quattro punti cardinali la lettera. */
  private readonly rose = Array.from({ length: 24 }, (_, i) => ({ az: (i * Math.PI) / 12, e: i % 6 ? el('i', { class: 'tacca' }) : el('b', {}, 'NESO'[i / 6]) }));
  /** Sulla bussola, un segno per ogni informazione dell'epoca. */
  private signs: readonly HTMLElement[] = [];
  readonly nodes: readonly Element[] = [this.tally, this.compass, this.wires, this.dot, this.panel, this.keys, this.edge, this.passage];
  /** Aperta una scheda, si legge: lo sguardo non cambia argomento. */
  reading = false;
  private shown: Observation | null = null;
  /** L'epoca in cui si cammina con le sue informazioni, e quelle già lette in tutte: il conto riprende da dove era rimasto. */
  private era: EraId = 'adeano';
  private all: readonly Observation[] = [];
  private readonly read = loadReadings();
  private x = 0; private y = 0;

  constructor() {
    this.wires.setAttribute('class', 'filo'); this.wires.setAttribute('aria-hidden', 'true'); this.wires.append(this.wire);
    this.panel.addEventListener('animationend', (e) => { if (e.target === this.panel) this.panel.classList.remove('chiude'); });
  }

  /** All'arrivo in un'epoca. */
  enter(era: EraId, all: readonly Observation[]) {
    this.era = era; this.all = all;
    this.signs = all.map(() => el('i', { class: 'segnale' }));
    this.compass.replaceChildren(...this.rose.map((r) => r.e), ...this.signs);
    // Compare quando si comincia a camminare e si sa da che parte si guarda.
    this.compass.classList.remove('visibile'); this.passage.classList.remove('visibile'); this.left = 0;
    this.count();
  }
  /** Vero per ciò che si è già letto nell'epoca in cui si cammina. */
  readonly known = (o: Observation) => this.read.has(readingId(this.era, o));
  /** Tutto torna da leggere, in ogni epoca. */
  forget() { this.read.clear(); clearReadings(); this.count(); }
  private count() {
    const done = this.all.map(this.known), n = done.filter(Boolean).length, of = this.all.length;
    this.signs.forEach((s, i) => s.classList.toggle('letto', done[i]));
    this.tally.textContent = `${n} / ${of}`;
    this.tally.setAttribute('aria-label', `Punti letti: ${n} su ${of}`);
  }

  /** A ogni fotogramma: verso dove si guarda e da che parte stanno le informazioni, nell'ordine dell'epoca. Quella a cui porta la guida risalta, e se è alle spalle resta al bordo dal lato da cui girarsi. */
  steer(heading: number, bearings: readonly Bearing[], guided: Observation | null) {
    const put = (e: HTMLElement, az: number, keep = false) => {
      const to = turn(az - heading), a = keep ? Math.max(-EDGE, Math.min(EDGE, to)) : to, on = Math.abs(a) < HALF;
      e.hidden = !on;
      if (on) e.style.translate = `calc(${(50 + (a / HALF) * 50).toFixed(2)}cqw - 50%)`;
    };
    for (const r of this.rose) put(r.e, r.az);
    bearings.forEach((b, i) => { const s = this.signs[i]!, mine = b.o === guided; put(s, b.az, mine); s.classList.toggle('alto', b.el > HIGH); s.classList.toggle('guidato', mine); });
    this.compass.classList.add('visibile');
  }

  /** A ogni fotogramma: che cosa si guarda e dove cade sullo schermo, in pixel; `seen` è falso se è alle spalle. */
  track(t: Target | null, x: number, y: number, seen: boolean, distance: number) {
    const o = t?.o ?? null;
    if (o !== this.shown) {
      if (this.reading) this.close();
      this.shown = o;
      if (t) this.name.textContent = t.o.title;
      // Il punto scatta di nuovo su ogni cosa nuova.
      this.dot.classList.remove('visibile'); if (t) { void this.dot.offsetWidth; this.dot.classList.add('visibile'); }
    }
    if (!t) return;
    this.x = x; this.y = y;
    this.dot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    this.dot.classList.toggle('nascosto', !seen);
    if (!this.reading) return;
    const text = whereabouts(distance);
    if (this.where.textContent !== text) this.where.textContent = text;
    this.wires.classList.toggle('visibile', seen && this.lead(x, y));
  }

  /** Invio o X: apre la scheda di ciò che si guarda, oppure chiude quella aperta. */
  toggle() { if (this.reading) this.close(); else if (this.shown) this.open(this.shown); }

  private open(o: Observation) {
    const p = this.panel;
    this.where.textContent = '';
    this.sheet.replaceChildren(el('h2', {}, o.title), this.where, el('p', { class: 'testo-lettura' }, o.text),
      o.data && el('dl', { class: 'misure' }, ...o.data.map((f) => el('div', {}, el('dt', {}, f.label), el('dd', {}, f.value)))) || '',
      el('footer', {}, el('p', { class: 'fonte' }, `Fonte: ${o.source}`), el('p', {}, ...keyLine(CLOSE))));
    this.sheet.scrollTop = 0;
    // Accanto al punto, dal lato con più spazio, senza uscire dallo schermo.
    const w = p.offsetWidth, h = p.offsetHeight, right = this.x < innerWidth * 0.55, within = (v: number, size: number, room: number) => Math.max(MARGIN, Math.min(room - MARGIN - size, v));
    p.style.left = `${within(right ? this.x + GAP : this.x - GAP - w, w, innerWidth)}px`; p.style.top = `${within(this.y - h * 0.32, h, innerHeight)}px`;
    this.reading = true;
    const id = readingId(this.era, o);
    this.read.add(id); saveReading(id); this.count();
    // Dove arriva la scheda, il conto e la bussola le cedono il posto.
    for (const t of [this.tally, this.compass]) t.classList.toggle('coperto', p.offsetLeft + w > t.offsetLeft && p.offsetLeft < t.offsetLeft + t.offsetWidth && p.offsetTop < t.offsetTop + t.offsetHeight);
    this.unfold('aperta');
    this.dot.classList.add('letto'); this.legend(false);
  }
  close() {
    if (!this.reading) return;
    this.reading = false;
    this.unfold('chiude');
    this.dot.classList.remove('letto'); this.wires.classList.remove('visibile');
    for (const t of [this.tally, this.compass]) t.classList.remove('coperto');
  }
  /** La scheda nasce dal punto e vi rientra: l'animazione parte da dove il punto si trova ora. */
  private unfold(to: 'aperta' | 'chiude') {
    const p = this.panel;
    p.style.setProperty('--dx', `${this.x - p.offsetLeft - p.offsetWidth / 2}px`); p.style.setProperty('--dy', `${this.y - p.offsetTop - p.offsetHeight / 2}px`);
    p.classList.remove('aperta', 'chiude'); p.classList.add(to);
  }

  /** Il filo dal punto al bordo della scheda; falso se il punto ci è finito dietro. */
  private lead(x: number, y: number) {
    const p = this.panel, l = p.offsetLeft, r = l + p.offsetWidth, side = x < l - 30 ? -1 : x > r + 30 ? 1 : 0;
    if (!side) return false;
    const ex = side < 0 ? l : r, ey = p.offsetTop + 50, kx = ex + side * 26, d = Math.hypot(kx - x, ey - y) || 1, k = Math.min(1, 15 / d);
    this.wire.setAttribute('points', `${x + (kx - x) * k},${y + (ey - y) * k} ${kx},${ey} ${ex},${ey}`);
    return true;
  }

  /** Il testo di una soglia resta il tempo di leggerlo; una seconda soglia lo sostituisce. */
  cross(p: Passage) { this.story.replaceChildren(el('h2', {}, p.title), el('p', {}, p.text)); this.left = READING; this.passage.classList.add('visibile'); }
  /** A ogni fotogramma in cui si cammina. */
  age(ma: number, dt: number) {
    const text = number(Math.round(ma));
    if (this.years.textContent !== text) this.years.textContent = text;
    if (this.left > 0 && (this.left -= dt) <= 0) this.passage.classList.remove('visibile');
  }

  legend(on: boolean) { this.keys.classList.toggle('visibile', on && !this.reading); }
  /** Al limite dell'area esplorabile. */
  warn(on: boolean) { this.edge.classList.toggle('visibile', on); }
  /** Quando si apre un menu o si lascia l'epoca. */
  clear() { this.close(); this.track(null, 0, 0, false, 0); this.legend(false); this.warn(false); }
}
