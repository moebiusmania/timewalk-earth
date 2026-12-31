import type { QualityId } from '../engine/pipeline';

export type Settings = { quality: QualityId; fov: number; look: number; volume: number; invertY: boolean; bob: boolean };
export const QUALITY_IDS: readonly QualityId[] = ['bassa', 'media', 'alta', 'ultra'];
const DEFAULTS: Settings = { quality: 'alta', fov: 62, look: 1, volume: 0.8, invertY: false, bob: true };
const KEY = 'timewalk.impostazioni';

const within = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
/** Accetta qualunque cosa sia finita in localStorage e ne ricava impostazioni valide. */
export function sanitize(x: unknown): Settings {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  return {
    // Un tablet ha meno memoria grafica: finché non si sceglie, si parte più leggeri.
    quality: QUALITY_IDS.includes(o.quality as QualityId) ? (o.quality as QualityId) : matches('(pointer: coarse)') ? 'media' : DEFAULTS.quality,
    fov: within(o.fov, 50, 85, DEFAULTS.fov), look: within(o.look, 0.2, 3, DEFAULTS.look), volume: within(o.volume, 0, 1, DEFAULTS.volume),
    invertY: typeof o.invertY === 'boolean' ? o.invertY : DEFAULTS.invertY,
    bob: typeof o.bob === 'boolean' ? o.bob : !matches('(prefers-reduced-motion: reduce)'),
  };
}
const matches = (query: string) => typeof matchMedia === 'function' && matchMedia(query).matches;

export function loadSettings(): Settings {
  try { return sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return sanitize(null); }
}
export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* Navigazione privata: le impostazioni valgono solo per questa visita. */ }
}
