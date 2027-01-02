import { Build, type Anatomy } from './anatomy';
import { CAMBRIANO } from './life/cambriano';
import { CARBONIFERO } from './life/carbonifero';
import { DEVONIANO } from './life/devoniano';
import { ORDOVICIANO } from './life/ordoviciano';
import { PERMIANO } from './life/permiano';
import { SILURIANO } from './life/siluriano';
import { mulberry, type PropModel } from './props';

/** Tutte le specie, epoca per epoca. Un'epoca può riprendere quelle di un'altra. */
const ANATOMY = { ...CAMBRIANO, ...ORDOVICIANO, ...SILURIANO, ...DEVONIANO, ...CARBONIFERO, ...PERMIANO };
export type SpeciesId = keyof typeof ANATOMY;
export const SPECIES = Object.keys(ANATOMY) as SpeciesId[];

/** Costruisce i tre livelli di dettaglio: stessa forma, meno facce. */
export function creature(id: SpeciesId, seed = 7): PropModel {
  const { build, lods, ...live }: Anatomy = ANATOMY[id];
  return { lods: lods.map((q) => { const b = new Build(q); build(b, mulberry(seed)); return b.done(); }), color: null, normal: null, live };
}
