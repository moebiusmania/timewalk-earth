/**
 * Geografia condivisa fra il generatore di terreno (tools/terrain.ts) e il motore:
 * chi scava una conca e chi la riempie devono leggere gli stessi numeri.
 * Unità in metri; -z è "avanti" per chi entra nella scena.
 */
export type EraId = 'adeano' | 'archeano' | 'proterozoico' | 'cambriano' | 'ordoviciano' | 'siluriano' | 'devoniano' | 'carbonifero' | 'permiano';
export const ERA_IDS: readonly EraId[] = ['adeano', 'archeano', 'proterozoico', 'cambriano', 'ordoviciano', 'siluriano', 'devoniano', 'carbonifero', 'permiano'];

export const NEAR_RES = 2048;
export const NEAR_SIZE = 2048;
export const FAR_RES = 1024;
export const FAR_SIZE = 16384;
export const MASK_RES = 1024;
/** Raggio esplorabile a piedi. */
export const WALK_RADIUS = 860;

export type Pool = { x: number; z: number; r: number; level: number };

export const LAVA_LAKE = { x: 70, z: -250, r: 185, level: -17 };
/** Dalla bocca eruttiva al bordo del cratere: [x, z, quota della lava]. */
export const LAVA_RIVER: readonly (readonly [number, number, number])[] = [
  [-900, -820, 62], [-760, -760, 50], [-640, -640, 41], [-560, -520, 34], [-430, -470, 28],
  [-330, -400, 23], [-230, -385, 18], [-130, -345, 13], [-104, -322, 9], [-78, -300, -17], [-18, -284, -17.4],
];

/** Cratere d'impatto recente, vicino alla partenza dell'Adeano. */
export const FRESH_CRATER = { x: 176, z: 18, r: 34 };

/** Sorgenti idrotermali dell'Archeano. */
export const HOT_SPRINGS: readonly Pool[] = [
  { x: 128, z: -148, r: 10, level: 7.2 },
  { x: 150, z: -122, r: 5.5, level: 6.3 },
  { x: 108, z: -120, r: 4.5, level: 5.2 },
  { x: 163, z: -160, r: 6.5, level: 8.6 },
];
export const SEA_LEVEL = 0;
/** Scarpata di ferro a bande: strati inclinati verso l'entroterra, fronte ripido verso il mare. */
export const IRON_SCARP = { x: 128, z: 48, angle: 0.5, length: 62, height: 8.5 };

/** Pozze di fusione a crioconite sul ghiaccio marino. */
export const MELT_PONDS: readonly Pool[] = [
  { x: -14, z: -34, r: 11, level: 2.2 },
  { x: 22, z: -62, r: 7, level: 2.35 },
  { x: -48, z: -84, r: 15, level: 2.6 },
  { x: 52, z: -18, r: 6, level: 2.1 },
  { x: 8, z: -118, r: 9, level: 3.1 },
  { x: -92, z: -30, r: 9, level: 2.3 },
];

/** Secche rocciose sul fondale del Cambriano: appigli solidi in un mare di fango, è lì che la vita si affolla. */
export const KNOLLS: readonly { x: number; z: number; r: number; h: number }[] = [
  { x: 6, z: -92, r: 17, h: 1.9 },
  { x: -46, z: -118, r: 25, h: 3.4 },
  { x: 52, z: -128, r: 21, h: 2.6 },
  { x: 2, z: -168, r: 30, h: 3.6 },
  { x: 118, z: -112, r: 19, h: 2.2 },
  { x: -120, z: -190, r: 34, h: 4.6 },
];

/** Scogliere basse dell'Ordoviciano: coralli e briozoi le costruiscono da soli, sui loro stessi scheletri. */
export const REEFS: readonly { x: number; z: number; r: number; h: number }[] = [
  { x: 4, z: -74, r: 15, h: 1.3 },
  { x: -34, z: -104, r: 24, h: 2.5 },
  { x: 44, z: -112, r: 21, h: 2.1 },
  { x: 6, z: -146, r: 27, h: 3 },
  { x: 104, z: -98, r: 20, h: 1.9 },
  { x: -104, z: -156, r: 32, h: 3.6 },
  { x: 74, z: -190, r: 34, h: 3.8 },
];

/** Siluriano: distanza dalla riva della barra di stromatoliti che chiude la laguna, e varchi in cui passa la marea. */
export const BAR = { at: 109, half: 14, passes: [-34, 30, -116, 104] } as const;
/** Rialzi di corallo del Siluriano, sul pendio oltre la barra. */
export const CORAL_KNOLLS: readonly { x: number; z: number; r: number; h: number }[] = [
  { x: 10, z: -166, r: 13, h: 1.1 },
  { x: -30, z: -178, r: 19, h: 1.9 },
  { x: 42, z: -190, r: 20, h: 2.1 },
  { x: -2, z: -214, r: 25, h: 2.6 },
  { x: -92, z: -206, r: 28, h: 3 },
  { x: 96, z: -222, r: 30, h: 3.2 },
];

/** Devoniano: la foce del fiume (z), dove si passa da un'età all'altra. A monte la foresta, a valle l'estuario e poi la scogliera. */
export const MOUTH = 6;
/** Asse del fiume del Devoniano: x per ogni z. Continua sommerso nell'estuario. */
export const riverX = (z: number) => 18 * Math.sin(z / 34 + 0.5);
/** Un tratto di foresta bruciata, non da molto. */
export const BURN = { x: 66, z: 92, r: 36 };
/** Scogliere del Devoniano: più alte di tutte quelle di prima. */
export const DEVON_REEFS: readonly { x: number; z: number; r: number; h: number }[] = [
  { x: 22, z: -146, r: 15, h: 1.9 },
  { x: -24, z: -160, r: 21, h: 3.2 },
  { x: 40, z: -182, r: 24, h: 4.2 },
  { x: -66, z: -178, r: 26, h: 4 },
  { x: 2, z: -204, r: 23, h: 4.4 },
  { x: 88, z: -206, r: 30, h: 5 },
  { x: -42, z: -232, r: 31, h: 5.6 },
  { x: 38, z: -248, r: 34, h: 6 },
];

/** Carbonifero: dove comincia la baia (z), la radura fra il bosco e la riva, e il laghetto che la tiene aperta. */
export const STRAND = 2;
export const GLADE = { x: 4, z: 72, r: 34 };
export const MERE = { x: 17, z: 65, r: 13 };
/** Ceppi cavi del Carbonifero, nel bosco: è lì che si trova chi ci abita. */
export const STUMPS: readonly { x: number; z: number }[] = [
  { x: 2, z: 146 }, { x: -13, z: 134 }, { x: 17, z: 129 }, { x: -24, z: 150 }, { x: 27, z: 147 }, { x: -2, z: 119 }, { x: -33, z: 121 }, { x: 38, z: 122 },
];

/** Permiano: la pianura rossa con le sue pozze, il fiume, la radura dei branchi; oltre `LAST_WOOD` (z) è già dopo l'estinzione. */
export const RED_PONDS: readonly { x: number; z: number; r: number }[] = [
  { x: -13, z: 137, r: 12 }, { x: 21, z: 112, r: 10 }, { x: -36, z: 103, r: 9 }, { x: 40, z: 151, r: 8 },
];
export const LAST_WOOD = -56;
export const MEADOW = { x: -5, z: 3, r: 27 };
/** Asse del fiume del Permiano: z per ogni x. Oltre la soglia lo stesso fiume, `DRIED` metri più in là, è un letto asciutto. */
const FORD = 48, BENDS = [[9, 31, 0.35], [5, 13.7, 2]] as const;
export const fordZ = (x: number) => BENDS.reduce((z, [a, l, p]) => z + a * Math.sin(x / l + p), FORD);
/** Metri dall'asse del fiume, lungo z: positivi di qua, in Texas, negativi di là, nel Karoo. `FORD_GLSL` è la stessa misura per gli shader. */
export const fromFord = (x: number, z: number) => z - fordZ(x);
export const FORD_GLSL = `float fromFord(vec2 p){ return p.y-(${[FORD.toFixed(2), ...BENDS.map(([a, l, p]) => `${a.toFixed(2)}*sin(p.x/${l.toFixed(2)}+${p.toFixed(2)})`)].join('+')}); }`;
export const DRIED = 150;
/** L'ultima pozza rimasta nel letto asciutto. */
export const LAST_POOL = { x: 15, z: fordZ(15) - DRIED, r: 5.5 };

export const SPAWN: Record<EraId, { x: number; z: number; yaw: number }> = {
  adeano: { x: 58, z: -71, yaw: 0.16 },
  archeano: { x: 34, z: 40, yaw: 0.42 },
  proterozoico: { x: 2, z: 26, yaw: 0.05 },
  cambriano: { x: 30, z: 36, yaw: 0.3 },
  ordoviciano: { x: 16, z: 34, yaw: 0.12 },
  siluriano: { x: -12, z: 66, yaw: 0.26 },
  devoniano: { x: 9, z: 128, yaw: 0.2 },
  carbonifero: { x: 6, z: 162, yaw: 0.16 },
  permiano: { x: 7, z: 172, yaw: 0.2 },
};
