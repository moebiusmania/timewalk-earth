import { STOPS, TODAY, type StopId } from './timeline';

type V3 = readonly [number, number, number];
/** Aspetto del pianeta visto dall'orbita. Colori lineari; le quote in metri, le latitudini in gradi. */
export type Look = {
  /** Punto del pianeta rivolto a chi guarda. */
  lon: number; lat: number;
  sea: V3; shelf: V3; rock: V3; dust: V3;
  /** Copertura vegetale e aridità, 0–1. */
  veg: number; arid: number;
  /** Latitudine a cui arrivano i ghiacci a nord e a sud (oltre 90 = nessun ghiaccio, sotto 0 = tutto gelato). */
  iceN: number; iceS: number;
  seaLevel: number;
  /** Spessore ottico verticale: gas, foschia che diffonde, foschia che assorbe. */
  air: V3; haze: V3; soot: V3;
  clouds: number; cloudTint: V3;
  /** Quota di terre emerse dove i continenti sono inventati. */
  land: number;
  lava: number;
  /** Diametro della Luna in cielo rispetto a oggi, e quanto si vedono i mari lunari. */
  moon: number; maria: number;
  /** Luci delle città. */
  lights: number;
  /** Quanto si vede l'anello di detriti attorno all'equatore. */
  ring: number;
};

const EARTH: Look = {
  lon: 0, lat: 10, sea: [0.005, 0.021, 0.062], shelf: [0.022, 0.13, 0.15], rock: [0.13, 0.088, 0.056], dust: [0.36, 0.235, 0.125], veg: 1, arid: 0.3, iceN: 95, iceS: 95, seaLevel: 0,
  air: [0.046, 0.108, 0.265], haze: [0.03, 0.03, 0.03], soot: [0.002, 0.002, 0.003], clouds: 0.5, cloudTint: [1, 1, 1], land: 0.3, lava: 0, moon: 1, maria: 1, lights: 0, ring: 0,
};

/**
 * Da dove vengono i valori: aria, foschie e Luna dei tre eoni precambriani dalle rispettive schede; Luna da Farhat et al. 2022;
 * anello dell'Ordoviciano dall'ipotesi di Tomkins et al. 2024; comparsa delle piante, ghiacci e livello del mare dal quadro generale dei periodi. Le tinte restano una licenza artistica.
 */
const LOOKS: Record<StopId | 'oggi', Partial<Look>> = {
  adeano: { lon: 20, lat: 6, sea: [0.016, 0.013, 0.013], shelf: [0.03, 0.022, 0.02], rock: [0.032, 0.029, 0.029], dust: [0.095, 0.07, 0.058], veg: 0, arid: 1, air: [0.03, 0.06, 0.12], haze: [0.1, 0.07, 0.05], soot: [0.02, 0.06, 0.1], clouds: 0.3, cloudTint: [0.5, 0.42, 0.38], land: 0.72, lava: 1, moon: 6, maria: 0 },
  archeano: { lon: -60, lat: 8, sea: [0.008, 0.062, 0.042], shelf: [0.05, 0.19, 0.1], rock: [0.05, 0.042, 0.038], dust: [0.13, 0.09, 0.065], veg: 0, arid: 0.5, air: [0.036, 0.084, 0.2], haze: [0.1, 0.082, 0.05], soot: [0.002, 0.024, 0.07], clouds: 0.5, cloudTint: [1, 0.95, 0.87], land: 0.24, moon: 1.31, maria: 0.55 },
  proterozoico: { lon: 60, lat: 6, sea: [0.01, 0.045, 0.085], shelf: [0.05, 0.16, 0.2], rock: [0.24, 0.085, 0.045], dust: [0.34, 0.14, 0.08], veg: 0, arid: 1, iceN: -9, iceS: -9, clouds: 0.14, moon: 1.04 },
  cambriano: { lon: 146, lat: 14, rock: [0.15, 0.08, 0.05], dust: [0.33, 0.19, 0.11], veg: 0, arid: 0.45, seaLevel: 60 },
  ordoviciano: { lon: -85, lat: -12, rock: [0.14, 0.086, 0.056], dust: [0.33, 0.21, 0.125], veg: 0.1, arid: 0.35, seaLevel: 120, ring: 0.55 },
  siluriano: { lon: -20, lat: -12, veg: 0.25, arid: 0.35, seaLevel: 80 },
  devoniano: { lon: -20, lat: -8, veg: 0.6, arid: 0.35, seaLevel: 60 },
  carbonifero: { lon: 0, lat: -14, veg: 1.1, arid: 0.12, iceS: 52, clouds: 0.55 },
  permiano: { lon: 10, lat: 2, rock: [0.19, 0.08, 0.04], dust: [0.38, 0.195, 0.095], veg: 0.65, arid: 0.7, clouds: 0.38 },
  triassico: { lon: 10, lat: 8, rock: [0.2, 0.075, 0.036], dust: [0.39, 0.185, 0.085], veg: 0.7, arid: 0.75, clouds: 0.36 },
  giurassico: { lon: -10, lat: 14, veg: 0.95, arid: 0.4, seaLevel: 40 },
  cretaceo: { lon: 0, lat: 16, veg: 1.1, arid: 0.22, seaLevel: 90, clouds: 0.54 },
  paleogene: { lon: 20, lat: 18, veg: 1.15, arid: 0.12, seaLevel: 50, clouds: 0.54 },
  neogene: { lon: 25, lat: 14, veg: 0.95, arid: 0.35, iceN: 82, iceS: 68 },
  quaternario: { lon: -4, lat: 40, veg: 0.7, arid: 0.55, iceN: 57, iceS: 62, seaLevel: -120, clouds: 0.42 },
  oggi: { lon: 14, lat: 34, veg: 0.9, arid: 0.4, iceN: 80, iceS: 66, clouds: 0.34, lights: 1 },
};
const KEYS: readonly Look[] = [...STOPS.map((s) => s.id), 'oggi' as const].map((id) => ({ ...EARTH, ...LOOKS[id] }));

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Differenza fra due longitudini per la via più breve, in gradi. */
export const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

/** Aspetto in un punto qualsiasi fra le tappe. */
export function lookAt(p: number): Look {
  const i = Math.max(0, Math.min(TODAY - 1, Math.floor(p))), x = Math.max(0, Math.min(1, p - i)), k = x * x * (3 - 2 * x), a = KEYS[i]!, b = KEYS[i + 1]!;
  const out = Object.fromEntries((Object.keys(a) as (keyof Look)[]).map((key) => {
    const u = a[key], v = b[key];
    return [key, typeof u === 'number' ? mix(u, v as number, k) : u.map((c, j) => mix(c, (v as V3)[j]!, k))];
  })) as unknown as Look;
  out.lon = a.lon + turn(a.lon, b.lon) * k;
  // Le città si spengono al primo istante del viaggio.
  out.lights = Math.max(0, 1 - (TODAY - p) * 7);
  return out;
}
