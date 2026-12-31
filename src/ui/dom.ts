type Child = Node | string | null | undefined | false;
/** Crea un elemento: attributi, gestori `on…`, figli. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k.startsWith('--')) e.style.setProperty(k, String(v));
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(...kids.filter((c): c is Node | string => !!c || c === ''));
  return e;
}

export type KeyRow = readonly [keyboard: readonly string[], pad: readonly string[], what: string, where?: 'terra' | 'mare'];
const caps = (cls: string, k: readonly string[]) => el('span', { class: cls }, ...k.map((x) => el('kbd', {}, x)));
/** Un comando con i suoi tasti: il foglio di stile mostra solo quelli del dispositivo in uso. */
export const keyLine = ([kb, pad, what]: KeyRow) => [caps('solo-tastiera', kb), caps('solo-gamepad', pad), el('span', { class: 'cosa' }, what)];
export const keyRows = (rows: readonly KeyRow[]) => rows.map((r) => el('p', { class: r[3] ? `solo-${r[3]}` : '' }, ...keyLine(r)));
export const keys = (rows: readonly KeyRow[]) => el('div', { class: 'tasti' }, ...keyRows(rows));

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]';
/** Sposta il fuoco fra i comandi visibili di una schermata. */
export function moveFocus(root: HTMLElement, step: 1 | -1) {
  const all = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
  if (!all.length) return;
  const i = all.indexOf(document.activeElement as HTMLElement), n = i < 0 ? 0 : (i + step + all.length) % all.length;
  all[n]!.focus();
  all[n]!.scrollIntoView({ block: 'nearest' });
}

const italian = new Intl.NumberFormat('it', { useGrouping: 'always', maximumFractionDigits: 1 });
/** Numeri all'italiana: punto per le migliaia anche sotto diecimila, virgola per i decimali. */
export const number = (v: number) => italian.format(v);
