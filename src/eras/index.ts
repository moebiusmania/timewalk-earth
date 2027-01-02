import { adeano } from './adeano';
import { archeano } from './archeano';
import { cambriano } from './cambriano';
import { devoniano } from './devoniano';
import { carbonifero } from './carbonifero';
import type { EraId } from './layout';
import { ordoviciano } from './ordoviciano';
import { permiano } from './permiano';
import { proterozoico } from './proterozoico';
import { siluriano } from './siluriano';
import type { EraDef } from './types';

export const ERAS: Record<EraId, EraDef> = { adeano, archeano, proterozoico, cambriano, ordoviciano, siluriano, devoniano, carbonifero, permiano };
