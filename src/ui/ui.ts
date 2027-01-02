import { ERAS } from '../eras';
import type { EraId } from '../eras/layout';
import { AGE, CHAPTERS, chapterOf, indexOf, inkOn, isOpen, PHANEROZOIC, stopAtAge, stopOf, STOPS, widthOf, type Stop, type StopId } from '../eras/timeline';
import type { Action, Device } from '../game/input';
import type { Orbit } from '../game/orbit';
import { QUALITY_IDS, type Settings } from '../game/settings';
import { el, keys, moveFocus, number } from './dom';
import { CONTROLS, Visor } from './visor';
import { Wheel } from './wheel';

export type Screen = 'titolo' | 'ritorno' | 'menu' | 'viaggio' | 'mondo' | 'sosta' | 'impostazioni' | 'dati' | 'errore';
export type UiEvents = { start(): void; skip(): void; travel(stop: number): void; enter(id: EraId): void; resume(): void; leave(): void; settings(s: Settings): void; /** Accende o spegne la guida. */ guide(): void; guiding(): boolean };

const picture = (name: string) => `${import.meta.env.BASE_URL}assets/menu/${name}.jpg`;
/** Le pareti di roccia del Fanerozoico sono una per periodo, quelle precambriane una per eone. */
const PHANEROZOIC_FIRST = STOPS.findIndex((s) => s.from <= PHANEROZOIC);
/** «Entra nell’Adeano», «nel Cretaceo». */
const inside = (name: string) => (/^[AEIOU]/.test(name) ? 'nell’' : 'nel ') + name;
const years = (ma: number) => (ma < 0.0005 ? 'oggi' : ma < 1 ? `${number(Math.round(ma * 1000) * 1000)} anni fa` : `${number(Math.round(ma))} Ma`);
const span = (s: Stop) => (s.to ? `da ${number(s.from)} a ${number(s.to)} milioni di anni fa` : `da ${number(s.from)} milioni di anni fa a oggi`);
/** Una traccia tratteggiata che gira e finisce in un punto. */
const GUIDE = 'M-10 22Q-7 17.5 -3 15M3 11.5Q7.5 8.5 7.5 4M4.5 -1Q1.5 -3.5 .5 -7M5.5 -17a5.5 5.5 0 1 0 -11 0a5.5 5.5 0 1 0 11 0';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const REPO = 'https://github.com/moebiusmania/timewalk-earth';
/** Su GitHub il file è impaginato, con i collegamenti attivi; la copia in `dist/` è solo testo. */
const CREDITS = `${REPO}/blob/main/CREDITS.md`;
/** Dal gamepad il browser non apre nuove schede: il collegamento si segue in questa. */
const openHere = (e: Event) => { if (navigator.userActivation?.isActive === false) { e.preventDefault(); location.assign((e.currentTarget as HTMLAnchorElement).href); } };
const link = (href: string, text: string) => el('a', { href, target: '_blank', rel: 'noopener', onclick: openHere }, text);

/** Una lastra dell'interfaccia: la cornice sta ferma, scorre solo il corpo. */
const sheet = (...kids: (Node | string)[]) => el('div', { class: 'foglio telaio' }, el('div', { class: 'corpo' }, ...kids));

/** Tutta l'interfaccia. Le schermate esistono sempre: `show` decide quale si vede. */
export class Ui {
  screen: Screen = 'titolo';
  selected: StopId = 'adeano';
  private readonly root = el('div', { id: 'ui' });
  private readonly screens = new Map<Screen, HTMLElement>();
  private readonly strata = new Map<StopId, HTMLElement>();
  private readonly core: HTMLElement;
  private readonly plate = el('output', { class: 'segno' });
  private readonly title = el('h1', { class: 'eone' });
  private readonly facts = { when: el('p', { class: 'quando' }), text: el('p', { class: 'intro' }), enter: el('button', { class: 'entra', type: 'button' }), scene: el('p', { class: 'scena' }) };
  private readonly rewind = { year: el('p', { class: 'cifra' }), name: el('p', { class: 'tappa' }) };
  private readonly descent = { height: el('p', { class: 'cifra' }), unit: el('p', { class: 'unita' }), what: el('p', { class: 'fase', role: 'status' }), scene: el('div', { class: 'meta' }) };
  private readonly landing = el('img', { class: 'approdo', alt: '', decoding: 'async' });
  private readonly card = el('div', { class: 'cartello', 'aria-hidden': 'true' });
  readonly visor = new Visor();
  readonly wheel = new Wheel([{ icon: GUIDE, pick: () => this.on.guide(), text: () => (this.on.guiding() ? ['Spegni la guida', 'La traccia a terra sparisce.'] : ['Prossimo punto', 'Una traccia a terra porta da un punto all’altro.']) }]);
  private readonly data = el('div', { class: 'corpo' });
  private readonly place = { scene: el('h2', { class: 'titolo' }), moment: el('p', { class: 'momento' }) };
  private readonly errorText = el('p', { class: 'intro' });
  private back: Screen = 'menu';
  /** Il comando che ha aperto il pannello: chiudendolo ci si ritrova lì. */
  private opener: HTMLElement | null = null;
  /** Con Maiusc le direzioni girano il pianeta, finché non se ne preme una da capo senza. */
  private turning = false;
  private cardTimer = 0;

  constructor(private settings: Settings, private readonly on: UiEvents) {
    this.core = this.buildCore();
    this.root.append(this.landing, el('div', { class: 'velo' }), el('p', { class: 'marchio' }, 'Timewalk'), this.core, this.opening(), this.returning(), this.menu(), this.voyage(), this.hud(), this.halt(), this.options(), this.dataSheet(), this.failure(), el('div', { class: 'sipario' }));
    document.body.append(this.root);
    this.describe();
    this.show('titolo');
  }

  /**
   * Carota geologica in scala: la navigazione del menu. Le posizioni dipendono solo dalla finestra di tempo
   * `--alto`–`--basso`, che `tick` stringe sul Fanerozoico quando ci si entra.
   */
  private buildCore() {
    const slab = (from: number, to: number) => ({ '--da': from, '--a': to });
    const strata = STOPS.map((s, i) => {
      const young = i >= PHANEROZOIC_FIRST, open = isOpen(s.id);
      const b = el('button', { type: 'button', class: `strato ${young ? 'periodo' : 'eone-strato'}${s.parts ? ' diviso' : ''}`, ...slab(s.from, s.to), '--eone': s.color, 'aria-label': `${s.name}, ${span(s)}${open ? '' : ', non ancora esplorabile'}`, onclick: () => this.pick(s.id) },
        el('span', { class: 'roccia', style: `background-image:url(${picture(`carota_${s.id}`)})` }),
        el('span', { class: 'strato-nome' }, el('small', {}, `${number(s.from)} – ${s.to ? number(s.to) : 'oggi'}`), s.name));
      this.strata.set(s.id, b);
      return b;
    });
    const parts = STOPS.flatMap((s) => (s.parts ?? []).map(([name, from], i, all) => el('span', { class: 'suddivisione', ...slab(from, all[i + 1]?.[1] ?? s.to), 'data-di': s.id }, el('span', {}, name))));
    const chapters = CHAPTERS.map((c) => el('span', { class: 'capitolo', ...slab(c.from, c.to), '--eone': c.color }, el('span', {}, c.name)));
    const whole = el('button', { type: 'button', class: 'fanerozoico', tabindex: -1, ...slab(PHANEROZOIC, 0), 'aria-label': 'Fanerozoico, da 539 milioni di anni fa a oggi: dodici periodi', onclick: () => this.pick(STOPS[PHANEROZOIC_FIRST]!.id) }, el('small', {}, `${PHANEROZOIC} – oggi`), 'Fanerozoico');
    return el('nav', { class: 'carota', 'aria-label': 'Storia della Terra, in scala' }, ...strata, ...parts, el('div', { class: 'capitoli', 'aria-hidden': 'true' }, ...chapters), whole, this.plate);
  }

  private section(id: Screen, cls: string, ...kids: Element[]) {
    const s = el('section', { class: `schermata ${cls}`, hidden: true }, ...kids);
    this.screens.set(id, s);
    return s;
  }

  private opening() {
    return this.section('titolo', 'apertura', el('p', { class: 'motto' }, `${number(AGE)} milioni di anni di Terra, da percorrere a piedi.`),
      el('button', { type: 'button', class: 'entra', onclick: () => this.on.start() }, 'Risali il tempo'),
      keys([[['Invio'], ['A'], 'parti']]));
  }
  private returning() {
    return this.section('ritorno', 'ritorno', el('div', { class: 'conto' }, this.rewind.year, el('p', { class: 'unita' }, 'milioni di anni fa'), this.rewind.name,
      el('button', { type: 'button', class: 'testo salta', onclick: () => this.on.skip() }, 'Salta')));
  }
  private menu() {
    this.facts.enter.addEventListener('click', () => { if (isOpen(this.selected)) this.on.enter(this.selected); });
    const full = el('button', { type: 'button', class: 'testo', onclick: () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})) }, 'Schermo intero');
    return this.section('menu', 'menu',
      el('div', { class: 'scelta' }, el('div', { class: 'finestra' }, this.title), this.facts.when, this.facts.text,
        el('div', { class: 'azioni' }, this.facts.enter, this.facts.scene),
        el('div', { class: 'servizio' }, keys([[['W', 'S'], ['↑', '↓'], 'scorri il tempo'], [['Trascina', 'Maiusc + frecce'], ['Leva destra'], 'gira il pianeta']]), el('button', { type: 'button', class: 'testo', onclick: () => this.open('impostazioni') }, 'Impostazioni'), full)),
      el('footer', { class: 'licenza' }, 'Codice AGPL-3.0 · Contenuti CC BY 4.0 · ', link(CREDITS, 'Crediti'), ' · ', link(REPO, 'Sorgente')));
  }
  private voyage() {
    return this.section('viaggio', 'viaggio', el('div', { class: 'conto' }, this.descent.height, this.descent.unit, this.descent.what), this.descent.scene);
  }
  private hud() { return this.section('mondo', 'mondo', this.card, ...this.visor.nodes, this.wheel.node); }
  /** Il menu del mondo: ci si ferma noi, il mondo no. */
  private halt() {
    return this.section('sosta', 'pannello', sheet(this.place.scene, this.place.moment,
      el('button', { type: 'button', class: 'voce', onclick: () => this.on.resume() }, 'Riprendi'),
      el('button', { type: 'button', class: 'voce', onclick: () => this.open('dati') }, 'Dati dell’epoca'),
      el('button', { type: 'button', class: 'voce', onclick: () => this.open('impostazioni') }, 'Impostazioni'),
      el('button', { type: 'button', class: 'voce', onclick: () => this.on.leave() }, 'Cambia epoca'),
      keys(CONTROLS)));
  }

  private options() {
    const s = this.settings, commit = () => this.on.settings({ ...this.settings });
    const range = (label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void, show: (v: number) => string) => {
      const out = el('output', {}, show(get())), input = el('input', { type: 'range', min, max, step, value: get() });
      input.addEventListener('input', () => { set(+input.value); out.textContent = show(+input.value); input.setAttribute('aria-valuetext', show(+input.value)); commit(); });
      return el('label', { class: 'riga' }, el('span', {}, label), input, out);
    };
    const check = (label: string, key: 'invertY' | 'bob') => {
      const input = el('input', { type: 'checkbox', checked: s[key] });
      input.addEventListener('change', () => { s[key] = input.checked; commit(); });
      return el('label', { class: 'riga' }, el('span', {}, label), input);
    };
    // Azzerare non si può annullare: serve una seconda pressione, e spostandosi altrove si ricomincia.
    const reset = el('button', { type: 'button', class: 'testo', 'aria-describedby': 'punti-letti', 'aria-live': 'polite' }, 'Azzera');
    let sure = false;
    reset.addEventListener('click', () => {
      reset.focus({ preventScroll: true });
      if (sure) this.visor.forget();
      reset.textContent = sure ? 'Azzerati' : 'Confermi?';
      sure = !sure;
    });
    reset.addEventListener('blur', () => { sure = false; reset.textContent = 'Azzera'; });
    return this.section('impostazioni', 'pannello', sheet(el('h2', { class: 'titolo' }, 'Impostazioni'),
      range('Qualità grafica', 0, 3, 1, () => QUALITY_IDS.indexOf(s.quality), (v) => { s.quality = QUALITY_IDS[v]!; }, (v) => QUALITY_IDS[v]!),
      range('Campo visivo', 50, 85, 1, () => s.fov, (v) => { s.fov = v; }, (v) => `${v}°`),
      range('Sensibilità dello sguardo', 0.2, 3, 0.1, () => s.look, (v) => { s.look = v; }, (v) => `${Math.round(v * 100)} %`),
      range('Volume', 0, 1, 0.05, () => s.volume, (v) => { s.volume = v; }, (v) => `${Math.round(v * 100)} %`),
      check('Inverti l’asse verticale', 'invertY'), check('Oscillazione del passo', 'bob'),
      el('div', { class: 'riga' }, el('span', { id: 'punti-letti' }, 'Punti letti, in ogni epoca'), reset),
      el('p', { class: 'nota' }, 'La qualità grafica cambia al prossimo ingresso in un’epoca.'),
      el('button', { type: 'button', class: 'voce', onclick: () => this.close() }, 'Indietro')));
  }
  private dataSheet() { return this.section('dati', 'pannello lato', el('div', { class: 'foglio telaio' }, this.data)); }
  private failure() {
    return this.section('errore', 'pannello', sheet(el('h2', { class: 'titolo' }, 'Il viaggio non può partire'), this.errorText, el('button', { type: 'button', class: 'voce', onclick: () => location.reload() }, 'Ricarica la pagina')));
  }

  show(s: Screen) {
    const from = this.screen;
    this.screen = s;
    for (const [id, e] of this.screens) e.hidden = id !== s;
    this.root.dataset.schermata = s === 'impostazioni' && this.back === 'menu' ? 'menu' : s;
    this.core.toggleAttribute('inert', s !== 'menu');
    if (s === 'menu' && (from === 'ritorno' || from === 'sosta')) this.announce(-1);
    if (s !== 'mondo') this.first?.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur();
  }
  /** Il comando principale della schermata: riceve il fuoco quando la si apre. */
  private get first() { return this.screens.get(this.screen)!.querySelector<HTMLElement>('button, input'); }
  open(s: 'impostazioni' | 'dati') { this.back = this.screen; this.opener = document.activeElement as HTMLElement | null; this.show(s); }
  /** Chiude un pannello e torna da dove era stato aperto. */
  close() { if (this.back === 'mondo') { this.on.resume(); return; } this.show(this.back); this.opener?.focus({ preventScroll: true }); }
  fail(text: string) { this.errorText.textContent = text; this.show('errore'); }

  private pick(id: StopId) { if (this.screen === 'menu') { if (id !== this.selected) this.select(id); else if (isOpen(id)) this.on.enter(id); } }
  select(id: StopId) {
    const way = Math.sign(indexOf(id) - indexOf(this.selected));
    if (!way) return;
    this.selected = id;
    this.describe();
    if (this.core.contains(document.activeElement)) this.strata.get(id)!.focus({ preventScroll: true });
    this.announce(way);
    this.on.travel(indexOf(id));
  }
  private describe() {
    const s = stopOf(this.selected), open = isOpen(s.id), f = this.facts;
    this.root.style.setProperty('--eone', s.color); this.root.style.setProperty('--inchiostro', inkOn(s.color));
    this.title.textContent = s.name;
    this.title.style.fontStretch = `${widthOf(s)}%`;
    f.when.replaceChildren(el('strong', {}, chapterOf(s).full), `, ${span(s)}`);
    f.text.textContent = s.text;
    f.enter.textContent = open ? `Entra ${inside(s.name)}` : 'Non ancora esplorabile';
    f.enter.setAttribute('aria-disabled', String(!open));
    const c = isOpen(s.id) ? ERAS[s.id].content : null;
    f.scene.replaceChildren(...(c ? [el('strong', {}, c.scene), el('span', {}, c.moment)] : []));
    // Con Tab si raggiunge solo lo strato scelto: gli altri si scorrono con su e giù, e molti sono fuori dall'inquadratura.
    for (const [id, x] of this.strata) { x.classList.toggle('scelto', id === s.id); x.tabIndex = id === s.id ? 0 : -1; if (id === s.id) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }
    this.core.dataset.scelto = s.id;
  }
  /** Il nome entra dal lato da cui arriva il tempo: da sopra se si va verso oggi, da sotto se si scende nel passato. */
  private announce(way: number) {
    if (calm.matches) return;
    const wide = this.title.style.fontStretch, easing = 'cubic-bezier(.16, 1, .3, 1)';
    this.title.animate([{ transform: `translateY(${-way * 150}%)`, fontStretch: '62%' }, { transform: 'none', fontStretch: wide }], { duration: 1100, easing });
    [this.facts.when, this.facts.text, this.facts.enter.parentElement!].forEach((x, i) => x.animate([{ opacity: 0, transform: `translateY(${-way * 14}px)` }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 160 + i * 90, easing, fill: 'backwards' }));
  }

  /** Segue la regia del pianeta: finestra della carota, anno, quota. */
  tick(o: Orbit) {
    const z = Math.max(0, Math.min(1, (o.p - 2.15) / 0.7)), k = z * z * (3 - 2 * z), top = -70 + 44 * k, bottom = Math.exp(Math.log(AGE) + (Math.log(600) - Math.log(AGE)) * k), s = this.core.style;
    s.setProperty('--alto', top.toFixed(2)); s.setProperty('--basso', bottom.toFixed(2)); s.setProperty('--ora', o.age.toFixed(3)); s.setProperty('--zoom', k.toFixed(3));
    this.core.classList.toggle('vicino', k > 0.5);
    this.plate.textContent = years(o.age);
    if (this.screen === 'ritorno') { this.rewind.year.textContent = number(Math.round(o.age)); this.rewind.name.textContent = stopAtAge(o.age).name; }
    if (this.screen === 'viaggio') this.height(o.altitude);
  }
  private height(km: number) {
    this.descent.height.textContent = km >= 1 ? number(Math.round(km)) : number(Math.round(km * 100) * 10);
    this.descent.unit.textContent = km >= 1 ? 'chilometri di quota' : 'metri di quota';
  }

  /** Inizio della discesa: si vede ancora il pianeta. */
  startTravel(id: EraId) {
    const c = ERAS[id].content;
    this.landing.classList.remove('visibile');
    this.landing.src = picture(id);
    this.descent.what.textContent = 'Discesa';
    this.descent.scene.replaceChildren(el('p', {}, el('strong', {}, c.scene), `, ${c.moment}`), el('p', { class: 'intro' }, c.intro));
    this.show('viaggio');
  }
  /** Sotto le nuvole: il paesaggio copre il pianeta mentre l'era si carica. */
  land() { this.landing.classList.add('visibile'); }
  descend(km: number, what: string) { this.height(km); this.descent.what.textContent = what; }
  curtain(on: boolean) { this.root.classList.toggle('buio', on); }

  /** Cartello d'ingresso, poi solo il paesaggio. */
  arrive(id: EraId) {
    const c = ERAS[id].content;
    this.card.replaceChildren(el('p', { class: 'cartello-eone', style: `font-stretch:${widthOf(stopOf(id))}%` }, c.eon), el('p', {}, c.scene), el('p', {}, c.moment));
    this.card.classList.add('visibile');
    this.visor.enter(id, c.observations);
    this.fillData(id);
    this.place.scene.textContent = c.scene; this.place.moment.textContent = `${c.eon}, ${c.moment}`;
    clearTimeout(this.cardTimer);
    this.cardTimer = window.setTimeout(() => this.card.classList.remove('visibile'), 5200);
  }
  leaveWorld() { clearTimeout(this.cardTimer); this.card.classList.remove('visibile'); }

  private fillData(id: EraId) {
    const c = ERAS[id].content;
    this.data.replaceChildren(el('h2', { class: 'titolo' }, `${c.eon}, ${c.moment}`),
      el('dl', {}, ...c.facts.map((f) => el('div', {}, el('dt', {}, f.label), el('dd', {}, el('strong', {}, f.value), f.note && el('span', {}, f.note))))),
      el('h3', {}, 'Licenza artistica'), el('p', {}, c.licence), el('h3', {}, 'Fonti'), el('ul', {}, ...c.sources.map((s) => el('li', {}, s))),
      el('button', { type: 'button', class: 'voce', onclick: () => this.close() }, 'Torna indietro'));
    this.data.tabIndex = -1;
  }

  setDevice(d: Device) { this.root.dataset.comandi = d; }
  /** Sott'acqua gli stessi tasti fanno altro: legenda e menu mostrano quelli giusti. */
  setDiving(on: boolean) { this.root.classList.toggle('immerso', on); }

  /** Comandi del gamepad e della tastiera fuori dal mondo. */
  action(a: Action) {
    const s = this.screen, root = this.screens.get(s)!, f = document.activeElement as HTMLElement | null;
    if (s === 'mondo' || s === 'viaggio') return;
    if (s === 'titolo') { if (a === 'conferma') this.on.start(); return; }
    if (s === 'ritorno') { this.on.skip(); return; }
    // Un clic sullo sfondo toglie il fuoco: allora si conferma il comando principale.
    if (a === 'conferma') { (f && (root.contains(f) || this.core.contains(f)) ? f : this.first)?.click(); return; }
    if (s === 'menu') {
      const i = indexOf(this.selected);
      // Verso l'alto della colonna il tempo si avvicina a oggi.
      if (a === 'su' && i < STOPS.length - 1) this.select(STOPS[i + 1]!.id);
      if (a === 'giu' && i > 0) this.select(STOPS[i - 1]!.id);
      if (a === 'sinistra' || a === 'destra') moveFocus(root, a === 'destra' ? 1 : -1);
      return;
    }
    if (a === 'indietro' || (a === 'sosta' && s !== 'errore') || (a === 'dati' && s === 'dati')) { if (s === 'sosta') this.on.resume(); else if (s !== 'errore') this.close(); return; }
    if (a === 'su' || a === 'giu') { if (s === 'dati') this.data.scrollBy({ top: a === 'giu' ? 140 : -140, behavior: 'smooth' }); else moveFocus(root, a === 'giu' ? 1 : -1); return; }
    if (f instanceof HTMLInputElement && f.type === 'range' && (a === 'sinistra' || a === 'destra')) { if (a === 'destra') f.stepUp(); else f.stepDown(); f.dispatchEvent(new Event('input')); }
  }

  /** Tastiera nei menu: frecce, WASD, Invio ed Esc. Restituisce vero se il tasto è stato usato. */
  key(e: KeyboardEvent): boolean {
    const map: Record<string, Action> = { ArrowUp: 'su', KeyW: 'su', ArrowDown: 'giu', KeyS: 'giu', ArrowLeft: 'sinistra', KeyA: 'sinistra', ArrowRight: 'destra', KeyD: 'destra', Enter: 'conferma', NumpadEnter: 'conferma', Escape: 'indietro' };
    if (e.code === 'Tab' && this.screen === 'dati') { this.close(); return true; }
    const a = map[e.code], s = this.screen;
    // Tenuto premuto, Invio vale una volta: altrimenti dal titolo si finirebbe dritti in un'epoca.
    if (a === 'conferma' && e.repeat) return true;
    if (s === 'ritorno' && (a || e.code === 'Space')) { this.on.skip(); return true; }
    if (!a || s === 'mondo' || (s === 'titolo' && a !== 'conferma') || (s === 'menu' && a === 'indietro')) return false;
    if (s === 'menu' && a !== 'conferma') {
      if (e.shiftKey) this.turning = true; else if (!e.repeat) this.turning = false;
      if (this.turning) return true;
    }
    this.action(a);
    return true;
  }
}
