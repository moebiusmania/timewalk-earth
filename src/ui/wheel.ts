import { turn } from '../game/compass';
import { el } from './dom';

export type Choice = { /** Tracciato SVG, in un quadrato di 48 centrato nell'origine. */ icon: string; /** Nome e spiegazione, letti ogni volta che si apre. */ text(): readonly [name: string, note: string]; pick(): void };

/** Quanto bisogna spingere perché valga, e quanto è larga al massimo una voce, per lato: fuori da lì si annulla. */
const PUSH = 0.5, WIDEST = Math.PI / 3.6;
const IN = 122, OUT = 196, GAP = 0.02;
const half = (n: number) => Math.min(Math.PI / n, WIDEST);

/** La voce puntata, fra `n` disposte in senso orario dall'alto; -1 se nessuna. */
export function pointed([x, y]: readonly [number, number], n: number): number {
  if (Math.hypot(x, y) < PUSH) return -1;
  const a = Math.atan2(x, -y), i = ((Math.round((a * n) / (2 * Math.PI)) % n) + n) % n;
  return Math.abs(turn(a - (i * 2 * Math.PI) / n)) <= half(n) ? i : -1;
}

const svg = (tag: string, props: Record<string, string | number>, ...kids: Element[]) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v)); e.append(...kids); return e; };
const polar = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
const wedge = (a: number, h: number) => `M${polar(a - h, OUT)}A${OUT} ${OUT} 0 ${+(h > Math.PI / 2)} 1 ${polar(a + h, OUT)}L${polar(a + h, IN)}A${IN} ${IN} 0 ${+(h > Math.PI / 2)} 0 ${polar(a - h, IN)}Z`;

/** La raggiera: si apre tenendo premuto un tasto, si punta una voce, si lascia per sceglierla. */
export class Wheel {
  private readonly parts: readonly Element[];
  private readonly name = el('p', { class: 'raggiera-nome' });
  private readonly note = el('p', { class: 'raggiera-nota' });
  readonly node: HTMLElement;
  private open = false;
  private at = -1;

  constructor(private readonly choices: readonly Choice[]) {
    const n = choices.length, step = (2 * Math.PI) / n;
    this.parts = choices.map((c, i) => svg('g', { class: 'spicchio' }, svg('path', { class: 'spicchio-fondo', d: wedge(i * step, half(n) - GAP) }), svg('path', { class: 'spicchio-segno', d: c.icon, transform: `translate(${polar(i * step, (IN + OUT) / 2)})` })));
    // Dove non ci sono voci continua la scala graduata delle lastre.
    const ticks = Array.from({ length: 72 }, (_, k) => (k * Math.PI) / 36).filter((a) => choices.every((_, i) => Math.abs(turn(a - i * step)) > half(n) + 0.03));
    const scale = svg('path', { class: 'raggiera-scala', d: ticks.map((a) => `M${polar(a, OUT)}L${polar(a, OUT - (Math.round((a * 36) / Math.PI) % 6 ? 9 : 20))}`).join('') });
    this.node = el('div', { class: 'raggiera', 'aria-hidden': 'true' }, el('div', { class: 'quadrante' }, svg('svg', { viewBox: '-200 -200 400 400' }, scale, ...this.parts),
      el('div', { class: 'raggiera-testo', 'aria-live': 'polite' }, this.name, this.note)));
  }

  /** A ogni fotogramma in cui si cammina. */
  update(held: boolean, aim: readonly [number, number]) {
    if (held) { const at = pointed(aim, this.choices.length); if (!this.open || at !== this.at) this.show(at); return; }
    if (!this.open) return;
    const chosen = this.choices[this.at];
    this.cancel();
    chosen?.pick();
  }
  /** Chiude senza scegliere. */
  cancel() { this.open = false; this.at = -1; this.node.classList.remove('visibile'); this.node.setAttribute('aria-hidden', 'true'); }

  private show(at: number) {
    this.open = true; this.at = at;
    this.parts.forEach((p, i) => p.classList.toggle('puntato', i === at));
    const [name, note] = this.choices[at]?.text() ?? ['', ''];
    this.name.textContent = name;
    this.note.replaceChildren(...(name ? [note] : [el('span', { class: 'solo-tastiera' }, 'Punta con il mouse e lascia ', el('kbd', {}, 'Q')), el('span', { class: 'solo-gamepad' }, 'Punta con una leva e lascia ', el('kbd', {}, 'LB'))]));
    this.node.classList.add('visibile'); this.node.setAttribute('aria-hidden', 'false');
  }
}
