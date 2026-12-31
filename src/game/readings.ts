import type { EraId } from '../eras/layout';
import type { Observation } from '../eras/types';

const KEY = 'timewalk.letture';

/** Come si ricorda un'informazione: il titolo è unico solo dentro la sua epoca. */
export const readingId = (era: EraId, o: Observation) => `${era}/${o.title}`;

/** Le informazioni già lette, in questa visita e nelle precedenti. Da dati corrotti si tiene solo ciò che ha senso. */
export function loadReadings(): Set<string> {
  try { const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return new Set(Array.isArray(x) ? x.filter((v) => typeof v === 'string') : []); } catch { return new Set(); }
}
/** Aggiunge una sola lettura a ciò che è salvato: un'altra finestra aperta può aver letto altro, o azzerato tutto, nel frattempo. */
export function saveReading(id: string) {
  try { localStorage.setItem(KEY, JSON.stringify([...loadReadings().add(id)])); } catch { /* Navigazione privata: il conto vale solo per questa visita. */ }
}
export function clearReadings() {
  try { localStorage.removeItem(KEY); } catch { /* Se non si può scrivere, non c'è nulla di salvato. */ }
}
