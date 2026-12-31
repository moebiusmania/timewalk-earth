import { ERA_IDS, type EraId } from './layout';

/**
 * Tutta la storia della Terra, dal più antico: tre eoni precambriani e i dodici periodi del Fanerozoico.
 * È l'elenco che il menu percorre; si può entrare solo dove esiste una scena (`EraId`).
 * Età e colori seguono la Carta cronostratigrafica internazionale (ICS/CGMW).
 */
export type StopId = EraId | 'permiano' | 'triassico' | 'giurassico' | 'cretaceo' | 'paleogene' | 'neogene' | 'quaternario';
export type Stop = {
  id: StopId; name: string; from: number; to: number; color: string;
  /** Età a cui il pianeta è mostrato dall'orbita, in milioni di anni fa. Dove c'è una scena è il suo momento esatto. */
  moment: number;
  text: string;
  /** Suddivisioni segnate sulla carota: [nome, inizio in Ma]. */
  parts?: readonly (readonly [string, number])[];
};

export const AGE = 4600;
/** Inizio del Fanerozoico: da qui in poi la carota si ingrandisce. */
export const PHANEROZOIC = 539;

export const STOPS: readonly Stop[] = [
  { id: 'adeano', name: 'Adeano', from: 4600, to: 4000, color: '#ae027e', moment: 4420, text: 'La Terra è rovente e bombardata da meteoriti. Si forma la Luna, poi la crosta si raffredda e compaiono i primi oceani.' },
  { id: 'archeano', name: 'Archeano', from: 4000, to: 2500, color: '#f0047f', moment: 3430, text: 'Nascono i primi nuclei continentali e si affermano le prime forme di vita, i microrganismi.', parts: [['Eoarcheana', 4000], ['Paleoarcheana', 3600], ['Mesoarcheana', 3200], ['Neoarcheana', 2800]] },
  { id: 'proterozoico', name: 'Proterozoico', from: 2500, to: 539, color: '#f73563', moment: 680, text: 'L’ossigeno si accumula nell’atmosfera; compaiono le cellule complesse e i primi organismi pluricellulari.', parts: [['Paleoproterozoica', 2500], ['Mesoproterozoica', 1600], ['Neoproterozoica', 1000]] },
  { id: 'cambriano', name: 'Cambriano', from: 539, to: 487, color: '#7fa056', moment: 518, text: 'È l’«esplosione» della vita animale: i mari si riempiono di forme mai viste. Le terre emerse sono ancora roccia nuda.' },
  { id: 'ordoviciano', name: 'Ordoviciano', from: 487, to: 443, color: '#009270', moment: 450, text: 'La vita marina si diffonde in tutti gli oceani. Sulla terraferma arrivano le prime piante.' },
  { id: 'siluriano', name: 'Siluriano', from: 443, to: 420, color: '#b3e1b6', moment: 422, text: 'Le piante vascolari cominciano a colonizzare la terra. In mare nuotano i primi pesci con mascelle.' },
  { id: 'devoniano', name: 'Devoniano', from: 420, to: 359, color: '#cb8c37', moment: 380, text: 'È l’età dei pesci e delle prime foreste. Da alcuni pesci discendono i primi animali a quattro zampe.' },
  { id: 'carbonifero', name: 'Carbonifero', from: 359, to: 299, color: '#67a599', moment: 310, text: 'Grandi foreste coprono i tropici: diventeranno carbone. Compaiono i primi rettili.' },
  { id: 'permiano', name: 'Permiano', from: 299, to: 252, color: '#f04028', moment: 260, text: 'Le terre emerse sono un solo continente, la Pangea. Il periodo si chiude con la più grande estinzione di massa.' },
  { id: 'triassico', name: 'Triassico', from: 252, to: 201, color: '#812b92', moment: 230, text: 'La vita si riprende sulla Pangea. Compaiono i primi dinosauri e i primi mammiferi.' },
  { id: 'giurassico', name: 'Giurassico', from: 201, to: 143, color: '#34b2c9', moment: 150, text: 'I dinosauri dominano le terre emerse e compaiono i primi uccelli.' },
  { id: 'cretaceo', name: 'Cretaceo', from: 143, to: 66, color: '#7fc64e', moment: 90, text: 'Si diffondono le piante con fiori. Alla fine del periodo si estinguono i dinosauri non aviani.' },
  { id: 'paleogene', name: 'Paleogene', from: 66, to: 23, color: '#fd9a52', moment: 50, text: 'I mammiferi si espandono. Compaiono i primi primati moderni.' },
  { id: 'neogene', name: 'Neogene', from: 23, to: 2.6, color: '#ffe619', moment: 5, text: 'Circa 7 milioni di anni fa compaiono i primi ominini, poi gli australopiteci.' },
  { id: 'quaternario', name: 'Quaternario', from: 2.6, to: 0, color: '#f9f97f', moment: 0.02, text: 'I ghiacci avanzano e si ritirano più volte, mentre evolve il genere Homo.' },
];
/** Posizione di «oggi» lungo le tappe: da qui parte il viaggio a ritroso. */
export const TODAY = STOPS.length;

/** Suddivisioni maggiori, segnate a fianco della carota. */
export const CHAPTERS: readonly { name: string; full: string; from: number; to: number; color: string }[] = [
  { name: 'Precambriano', full: 'Precambriano', from: 4600, to: 539, color: '#f74370' },
  { name: 'Paleozoica', full: 'Era Paleozoica', from: 539, to: 252, color: '#99c08d' },
  { name: 'Mesozoica', full: 'Era Mesozoica', from: 252, to: 66, color: '#67c5ca' },
  { name: 'Cenozoica', full: 'Era Cenozoica', from: 66, to: 0, color: '#f2f91d' },
];
export const chapterOf = (s: Stop) => CHAPTERS.find((c) => s.from <= c.from && s.to >= c.to)!;

export const indexOf = (id: StopId) => STOPS.findIndex((s) => s.id === id);
export const stopOf = (id: StopId) => STOPS[indexOf(id)]!;
/** Luminanza relativa di un colore `#rrggbb`, da 0 a 1 (WCAG). */
export const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, w, i) => { const c = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255; return sum + w * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); }, 0);
/** Colore del testo sopra il colore di una tappa: bianco, finché si legge. */
export const inkOn = (hex: string) => (luminance(hex) > 0.31 ? '#000000' : '#ffffff');
export const isOpen = (id: StopId): id is EraId => (ERA_IDS as readonly string[]).includes(id);

/** Larghezza del carattere proporzionale alla durata, fra tappe dello stesso rango: 62–125 % è l'intero asse di Archivo. */
export const widthOf = (s: Stop) => {
  const peers = STOPS.filter((x) => (x.from > PHANEROZOIC) === (s.from > PHANEROZOIC)).map((x) => x.from - x.to), lo = Math.min(...peers), hi = Math.max(...peers);
  return Math.round(62 + (63 * (s.from - s.to - lo)) / (hi - lo));
};

/** Età (Ma) in un punto qualsiasi fra le tappe: 0 = Adeano, `TODAY` = oggi. */
export function ageAt(p: number) {
  const i = Math.max(0, Math.min(TODAY - 1, Math.floor(p))), k = Math.max(0, Math.min(1, p - i)), a = STOPS[i]!.moment, b = STOPS[i + 1]?.moment ?? 0;
  return a + (b - a) * k;
}
/** La tappa a cui appartiene un'età. */
export const stopAtAge = (ma: number) => STOPS.find((s) => ma <= s.from && ma > s.to) ?? STOPS.at(ma > 0 ? 0 : -1)!;

/** Età delle mappe dei continenti in public/assets/planet (vedi tools/planet.ts). */
export const MAP_AGES: readonly number[] = [0, 5, ...Array.from({ length: 54 }, (_, i) => (i + 1) * 10), 422, 518, 600, 680, 750, 850, 1000].sort((a, b) => a - b);
/** Prima di questa età nessuna ricostruzione è affidabile e i continenti sono inventati. */
export const OLDEST_MAP = MAP_AGES.at(-1)!;
