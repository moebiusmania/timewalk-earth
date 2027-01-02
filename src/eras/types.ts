import type { Crossing } from '../game/crossing';
import type { LifeParams } from '../engine/fauna';
import type { ParticleParams } from '../engine/particles';
import type { PostParams } from '../engine/pipeline';
import type { SkyParams } from '../engine/sky';
import type { SpeciesId } from '../engine/species';
import type { LayerParams } from '../engine/terrain';
import type { PoolParams, SeaParams } from '../engine/water';
import type { HeightField } from '../engine/heightfield';
import type { EraId } from './layout';

export type Site = { x: number; z: number; h: number; slope: number; field: HeightField };
export type RockParams = {
  models: readonly string[];
  /** Massi: numero di tentativi, raggio min/max in m, esponente della distribuzione. */
  count: number; size: readonly [number, number]; power: number; sink: number; tilt: number;
  chance(s: Site): number;
  /** Pietre minute attorno al giocatore: al m². */
  pebbles: { models: readonly string[]; density: number; size: readonly [number, number]; chance(s: Site): number };
};
/** Piante che stanno dove stanno: si vedono da lontano, fanno ombra e, se `solid`, fermano chi cammina. */
export type StandParams = {
  species: SpeciesId;
  /** Tentativi, altezza in m, varianti di forma, metri fra una e l'altra. */
  count: number; size: readonly [number, number]; shapes: number; gap: number; bias: number;
  /** Quanto si inclina col pendio, 0–1. */
  align?: number;
  /** Raggio e altezza dell'ostacolo rispetto alla taglia. */
  solid?: { r: number; top: number };
  /** Solo in questo cerchio; altrimenti attorno alla partenza e poi, più radi, fino all'orizzonte. */
  within?: { x: number; z: number; r: number };
  /** Posti precisi, uno per pianta: allora il caso decide solo taglia, forma e verso. */
  at?: readonly { x: number; z: number }[];
  chance(s: Site): number;
};
export type StromatoliteParams = { count: number; size: readonly [number, number]; chance(s: Site): number };

export type Fact = { label: string; value: string; note?: string };
/** Ciò che lo sguardo incontra: il suolo, il mare visto da sopra o da sotto, oppure niente, cioè il cielo. */
export type Hit = Site & { y: number; d: number; face: 'suolo' | 'mare' | 'specchio' | 'cielo'; dir: { x: number; y: number; z: number } };
/** Cose sparse nella scena, una per una: gli animali e le alghe, le stromatoliti, i massi. */
export type Thing = SpeciesId | 'stromatolite' | 'masso';
/** Dove sta un'informazione. `reach`: da quanti metri si legge. */
export type Place =
  /** Un luogo: centro, raggio e altezza dal suolo in m. */
  | { x: number; z: number; r: number; up?: number; reach: number }
  /** Un astro: azimut, elevazione e raggio in gradi. */
  | { sky: readonly [az: number, el: number]; r: number }
  | { thing: Thing; reach: number }
  /** Una superficie, riconosciuta nel punto in cui cade lo sguardo. */
  | { on(h: Hit): boolean; reach?: number };
export type Observation = { title: string; text: string; data?: readonly Fact[]; /** Inizio di una voce di `sources`. */ source: string; place: Place };
export type SurfaceKind = 'crosta' | 'ghiaia' | 'sabbia' | 'acqua' | 'neve' | 'ghiaccio' | 'roccia';

export type EraContent = {
  eon: string; epithet: string; span: string; moment: string; scene: string;
  intro: string;
  facts: readonly Fact[];
  /** A parità di mira lo sguardo sceglie chi viene prima. */
  observations: readonly Observation[];
  /** Il giro della guida: i titoli di tutto ciò che si raggiunge a piedi, nell'ordine in cui conviene vederlo. */
  tour: readonly string[];
  /** Dove la scena si discosta dai dati, detto apertamente. */
  licence: string;
  sources: readonly string[];
};

export type EraDef = {
  id: EraId;
  content: EraContent;
  sky: SkyParams;
  layers: readonly string[];
  emissive: readonly string[];
  layer: LayerParams;
  /** GLSL d'era: pesi degli strati (vertice e frammento), superficie del suolo, superficie degli oggetti. */
  glsl: { weights: string; surface: string; prop: string };
  lavaColor: readonly [number, number, number];
  rocks: RockParams;
  stromatolites?: StromatoliteParams;
  stands?: readonly StandParams[];
  /** Dove, camminando, si passa da un'età a un'altra: in fila dalla partenza, ognuna comincia all'età in cui la precedente finisce. */
  crossings?: readonly Crossing[];
  sea?: SeaParams;
  /** Animali e alghe, solo dove c'è un mare in cui scendere. */
  life?: readonly LifeParams[];
  pools?: PoolParams;
  particles: readonly ParticleParams[];
  post: PostParams;
  storm: { lightning: number; meteors: number };
  /** `shore`: da che parte sta il mare, guardando dalla riva. */
  audio: { wind: number; windTone: number; sea: number; shore?: readonly [number, number]; lava: number; bubbling: number; thunder: number; creak: number };
  surfaceAt(s: Site): SurfaceKind;
  /** Quota oltre la quale non si entra (acqua profonda, lava). */
  blocked(s: Site): boolean;
};
