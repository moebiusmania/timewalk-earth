import { abs, clamp, cos, cross, exp, max, min, mix, PI, sin, smooth, sqrt, unit, type Anatomy, type Build, type V3 } from '../anatomy';
import { FOOT, FURROW, GREEN, LEAVES } from './carbonifero';
import { WIND } from './devoniano';
import { type Flesh, lump, muscle } from './pelle';
import { line, quadrupede, type Shape } from './quadrupedi';

/** Pianura rossa del Texas, boschi e branchi del Karoo, e chi resta dopo l'estinzione. */
const TAU = 2 * PI;

/** Passi per lunghezza del corpo: li legge anche l'epoca, perché i piedi non scivolino. */
export const BEAT = { dimetrodon: 3.4, eryops: 4.2, diplocaulus: 5, inostrancevia: 2.5, daptocephalus: 2.7, diictodon: 3.4, pareiasaurus: 2.9, lystrosaurus: 2.9 } as const;

/** Le costole che si intuiscono sotto la pelle di chi è magro: pieghe appena accennate sul fianco, inclinate all'indietro. */
const RIBS = `(.0035*(.5+.5*sin(vL.z*190.-d*3.))*smoothstep(-.8,-.3,d)*smoothstep(.55,.0,d)*(1.-leg))`;

// ————— Texas

/** Vela: le spine delle vertebre, lunghe fino a un metro, e la pelle tesa fra l'una e l'altra. */
function sail(b: Build, o: Shape, rnd: () => number) {
  const N = 23, tall = line([[0, 0.05], [0.1, 0.15], [0.26, 0.285], [0.45, 0.345], [0.62, 0.325], [0.8, 0.225], [0.92, 0.1], [1, 0.03]]), base = (u: number) => mix(0.205, 0.585, u), lean = (u: number) => mix(-0.07, 0.085, u), wob = Array.from({ length: N + 1 }, () => rnd() - 0.5);
  const at = (u: number, v: number): V3 => { const t = base(u), x = u * N, i = Math.round(x), dip = 1 - 0.055 * smooth(0, 0.5, abs(x - i)) * 2, y0 = o.y(t) + 0.82 * o.h(t), l = tall(u) * dip * (1 + 0.03 * wob[clamp(i, 0, N)]!) + 0.18 * o.h(t); return [0, y0 + l * v, t - 0.5 + lean(u) * (0.35 * v + 0.65 * v * v) * (tall(u) / 0.34)]; };
  b.sheet(N * 4, 16, at, (u, v) => [5, v, u * N, 0]);
  if (b.q > 0.5) for (let i = 0; i <= N; i++) { const u = i / N, top = 1.02 + 0.03 * wob[i]!; b.tube(12, 6, (v) => at(u, v * top), (v) => 0.0052 * (1 - 0.72 * v) * sqrt(tall(u) / 0.34) + 0.0006, (v) => [5, v, i, 1], [1, 0, 0]); }
}

/** Dimetrodon: il cranio alto e stretto, i denti di due misure, la vela. Non è un dinosauro: sta dal nostro lato dell'albero. */
const dimetrodon = quadrupede({
  axis: [[0, 0.222], [0.05, 0.226], [0.14, 0.228], [0.19, 0.216], [0.3, 0.19], [0.45, 0.183], [0.57, 0.188], [0.68, 0.168], [0.82, 0.105], [1, 0.045]],
  wide: [[0, 0.01], [0.02, 0.0165], [0.05, 0.021], [0.09, 0.027], [0.13, 0.036], [0.155, 0.037], [0.185, 0.03], [0.23, 0.041], [0.32, 0.054], [0.41, 0.055], [0.51, 0.042], [0.58, 0.036], [0.66, 0.024], [0.8, 0.011], [1, 0.002]],
  high: [[0, 0.018], [0.02, 0.032], [0.05, 0.04], [0.09, 0.047], [0.125, 0.049], [0.155, 0.044], [0.185, 0.037], [0.23, 0.048], [0.32, 0.067], [0.41, 0.068], [0.51, 0.053], [0.58, 0.046], [0.66, 0.031], [0.8, 0.015], [1, 0.0025]],
  front: { at: 0.245, hip: [0.026, 0.178], knee: [0.088, 0.118, 0.028], ankle: [0.074, 0.03, -0.006], thick: [0.034, 0.0185, 0.0125], foot: 0.056, toes: 5, claw: 0.014 },
  hind: { at: 0.555, hip: [0.022, 0.182], knee: [0.084, 0.122, -0.04], ankle: [0.07, 0.034, 0.016], thick: [0.04, 0.0205, 0.0135], foot: 0.064, toes: 5, claw: 0.015 },
  eye: [0.108, 0.52, 0.0068], neck: [0.19, 0.16], beat: BEAT.dimetrodon, lift: 0.03, sway: 0.012, mouth: [0.135, -0.28, -0.46],
  flesh: (o) => [
    // Mascella alta e convessa con la radice delle zanne, arcata sull'occhio, muscoli della mandibola e della nuca, e la cresta su cui nasce la vela.
    lump(o.on(0.044, -0.22, 1, 0.8), [0.008, 0.016, 0.018], 0.014), muscle(o.on(0.088, 0.74, 1, 0.95), o.on(0.132, 0.72, 1, 0.95), 0.0045, 0.0055, 0.009),
    muscle(o.on(0.1, -0.5, 1, 0.84), o.on(0.15, -0.1, 1, 0.84), 0.01, 0.015, 0.018), muscle(o.on(0.15, 0.3, 1, 0.7), o.on(0.24, 0.35, 1, 0.75), 0.017, 0.022, 0.03), muscle(o.on(0.15, -0.6, 1, 0.6), o.on(0.24, -0.5, 1, 0.7), 0.014, 0.02, 0.03),
    ...[0.2, 0.3, 0.42, 0.54].map((t, i, a) => { const e = a[i + 1] ?? 0.64, p = (u: number): V3 => [0, o.y(u) + 0.9 * o.h(u), u - 0.5]; return muscle(p(t), p(e), 0.013, i === 3 ? 0.006 : 0.013, 0.03); }),
  ],
  more(b, o) {
    sail(b, o, ((k) => () => (k = (k * 16807) % 2147483647) / 2147483647)(91));
    // Denti di due misure: le zanne stanno davanti, in un rialzo della mascella.
    for (const s of [-1, 1] as const) for (let i = 0; i < 13; i++) { const t = 0.008 + 0.0088 * i, e = o.on(t, -0.33 - 0.1 * (t / 0.135), s, 0.95), l = [0.009, 0.012, 0.007, 0.005, 0.019, 0.016][i] ?? 0.0075 - 0.0003 * i; b.spine(e, [e[0] * 1.01, e[1] - l, e[2] + 0.18 * l], 0.0011 + 0.11 * l, [4, 0, s, 0], [0, 0, -0.1 * l], 5, 6); }
  },
  grain: [0.009, 0.0007],
  tone: `back=mix(vec3(.15,.085,.042),vec3(.115,.082,.05),vVar.y); belly=vec3(.34,.245,.15); dust=vec3(.26,.1,.055);`,
  skin: /* glsl */ `if(vRig.x>4.5&&vRig.x<5.5){ // Vela: pelle sottile e vascolarizzata, con una fascia più accesa verso il bordo.
    float v=t, x=vRig.z, e=abs(fract(x+.5)-.5), m=vnoise(vec2(x*.55+vVar.y*30.,v*3.2)), st=vnoise(vec2(x*9.,v*2.5)), ves=smoothstep(.1,.0,abs(vnoise(vec2(x*2.6,v*9.+2.*st))-.5));
    c=mix(vec3(.13,.066,.036),vec3(.33,.105,.045),smoothstep(.18,.8,v+.35*(m-.5))); c=mix(c,vec3(.4,.24,.1),smoothstep(.62,.72,m)*smoothstep(.2,.55,v)*.55); c=mix(c,vec3(.055,.034,.026),smoothstep(.9,1.,v+.1*(st-.5))*.7); c*=.72+.4*st; c*=1.-.28*ves*smoothstep(5.*vSize,1.5*vSize,dist);
    float rib=vRig.w>.5?1.:smoothstep(.17,.03,e); c=mix(c,mix(vec3(.2,.12,.07),vec3(.1,.06,.04),v),rib*.5); h=vRig.w>.5?0.:.012*rib+.0025*ves; s.ao=mix(.6,1.,smoothstep(0.,.2,v)); s.rough=.55; thin=.55*(1.-rib); s.sss=vec3(.3,.1,.05)*(1.-rib); }
  else { float band=smoothstep(.15,.6,sin(vL.z*46.+2.2*vnoise(vec2(vL.z*14.,vL.y*20.))+vVar.y*9.))*smoothstep(-.35,.35,d); c*=1.-.42*band*smoothstep(.17,.24,t)*(1.-leg); h+=${RIBS}*smoothstep(.27,.33,t)*smoothstep(.54,.46,t); c=mix(c,c*vec3(1.25,.95,.75),smoothstep(.16,.08,t)*.6); }`,
});

/** Eryops: un anfibio da due metri, tutto testa e bocca, a suo agio sulla riva. */
const eryops = quadrupede({
  axis: [[0, 0.062], [0.1, 0.078], [0.24, 0.092], [0.33, 0.096], [0.5, 0.088], [0.64, 0.086], [0.75, 0.068], [0.88, 0.042], [1, 0.022]],
  wide: [[0, 0.03], [0.015, 0.052], [0.05, 0.078], [0.11, 0.1], [0.18, 0.116], [0.245, 0.117], [0.295, 0.086], [0.36, 0.092], [0.46, 0.102], [0.56, 0.09], [0.64, 0.066], [0.74, 0.036], [0.88, 0.015], [1, 0.003]],
  high: [[0, 0.011], [0.015, 0.021], [0.05, 0.03], [0.11, 0.038], [0.18, 0.045], [0.245, 0.049], [0.295, 0.047], [0.36, 0.057], [0.46, 0.061], [0.56, 0.056], [0.64, 0.048], [0.74, 0.034], [0.88, 0.018], [1, 0.003]],
  square: 2.5,
  front: { at: 0.34, hip: [0.066, 0.085], knee: [0.142, 0.08, 0.018], ankle: [0.138, 0.026, -0.016], thick: [0.036, 0.024, 0.018], foot: 0.07, toes: 4, claw: 0.004 },
  hind: { at: 0.655, hip: [0.046, 0.08], knee: [0.124, 0.082, -0.03], ankle: [0.118, 0.026, 0.02], thick: [0.036, 0.022, 0.016], foot: 0.072, toes: 5, claw: 0.004 },
  eye: [0.165, 0.72, 0.0095], neck: [0.29, -0.1], beat: BEAT.eryops, lift: 0.024, sway: 0.016, mouth: [0.25, -0.1, -0.2],
  flesh: (o) => [
    // Le orbite rialzate sul tetto del cranio, le narici, i muscoli della mandibola larga e il collo corto e grosso.
    lump(o.on(0.168, 0.84, 1, 0.9), [0.021, 0.014, 0.024], 0.018), lump(o.on(0.03, 0.75, 1, 0.9), [0.008, 0.006, 0.009], 0.01), muscle(o.on(0.13, -0.25, 1, 0.84), o.on(0.245, -0.15, 1, 0.86), 0.016, 0.022, 0.02),
    muscle(o.on(0.22, 0.5, 1, 0.7), o.on(0.34, 0.5, 1, 0.75), 0.022, 0.026, 0.04), muscle([0, o.y(0.3) + 0.8 * o.h(0.3), -0.2], [0, o.y(0.62) + 0.86 * o.h(0.62), 0.12], 0.012, 0.01, 0.03),
  ],
  more(b, o) { for (const s of [-1, 1] as const) for (let i = 0; i < 22; i++) { const t = 0.006 + 0.0098 * i, e = o.on(t, -0.16, s, 0.955), l = i % 6 === 1 ? 0.011 : 0.0055; b.spine(e, [e[0] * 1.004, e[1] - l, e[2]], 0.0016, [4, 0, s, 0], [0, 0, 0], 4, 5); } },
  grain: [0.011, 0.0008],
  tone: `back=mix(vec3(.088,.072,.043),vec3(.07,.072,.05),vVar.y); belly=vec3(.33,.27,.18); dust=vec3(.2,.08,.045); s.rough=.44;`,
  skin: /* glsl */ `float sp=smoothstep(.5,.66,vnoise(vL.zx*21.+vVar.y*60.)+.18*(n2-.5)); c*=1.-.45*sp*smoothstep(-.3,.3,d); c=mix(c,vec3(.19,.15,.085),smoothstep(.62,.72,vnoise(vL.zx*13.+9.))*.4*smoothstep(-.1,.4,d));
  // Il tetto del cranio è osso scolpito sotto una pelle sottile.
  if(vRig.x<.5&&t<.27){ float pit=voro(vL.zx*vSize*34.,2.).z, k=smoothstep(.0,.4,d)*smoothstep(8.,2.,dist); h+=.0024*smoothstep(.1,.55,pit)*k; c*=1.-.2*k*smoothstep(.45,.1,pit); }
  float wet=smoothstep(.34,.1,vW.y); s.rough=mix(s.rough,.2,wet); c*=mix(1.,.62,wet);`,
});

/** Diplocaulus: la testa a boomerang. Vive sul fondo delle pozze. */
const diplocaulus = quadrupede({
  axis: [[0, 0.03], [0.12, 0.033], [0.2, 0.036], [0.45, 0.034], [0.62, 0.03], [1, 0.02]],
  wide: [[0, 0.018], [0.03, 0.04], [0.08, 0.055], [0.13, 0.055], [0.19, 0.058], [0.32, 0.068], [0.46, 0.066], [0.56, 0.046], [0.7, 0.024], [0.86, 0.011], [1, 0.002]],
  high: [[0, 0.007], [0.03, 0.014], [0.08, 0.019], [0.13, 0.021], [0.19, 0.023], [0.32, 0.027], [0.46, 0.026], [0.56, 0.023], [0.7, 0.022], [0.86, 0.016], [1, 0.003]],
  front: { at: 0.245, hip: [0.046, 0.03], knee: [0.084, 0.026, 0.012], ankle: [0.096, 0.01, -0.012], thick: [0.012, 0.008, 0.0055], foot: 0.032, toes: 4, claw: 0.002 },
  hind: { at: 0.52, hip: [0.042, 0.028], knee: [0.084, 0.026, -0.012], ankle: [0.096, 0.01, 0.014], thick: [0.013, 0.008, 0.0055], foot: 0.034, toes: 5, claw: 0.002 },
  eye: [0.062, 0.82, 0.0068], neck: [0.16, -0.05], beat: BEAT.diplocaulus, lift: 0.008, sway: 0.02, mouth: [0.075, -0.05, -0.2],
  flesh(o) {
    // Le corna del cranio, larghe quanto un terzo dell'animale, e i lembi di pelle che le uniscono al collo: un corpo solo.
    const X = 0.172, thin = 0.62 * o.cell, mid = (c: number) => -0.45 + 0.118 * c ** 1.9, rise = (c: number) => 0.032 - 0.011 * c * c;
    // Una lama: a ogni larghezza una sezione ovale, e `to` dice dove finisce dietro.
    const blade = (end: number, thick: (c: number) => number, from: (c: number) => number, to: (c: number) => number, k: number): Flesh => ({
      c: [X / 2, 0.03, -0.38], r: 0.16, k,
      d(x, y, z) { const c = min(1, x / (X * end)), g = X * end, a = from(c), e = to(c), round = sqrt(max(1e-3, 1 - clamp((c - 0.88) / 0.12) ** 2)), rz = max(thin, ((e - a) / 2) * round), ry = max(thin, thick(c) * round), q = (z - (a + e) / 2) / rz, p = (y - rise(c * end)) / ry, n = Math.hypot(q, p), d = n < 1e-4 ? -ry : (n * (n - 1)) / Math.hypot(q / rz, p / ry); return x > g ? Math.hypot(max(0, d), x - g) : d * 0.85; },
    });
    return [blade(1, (c) => mix(0.018, 0.0075, c), (c) => mid(c) - mix(0.044, 0.014, c ** 0.8), (c) => mid(c) + mix(0.044, 0.014, c ** 0.8), 0.014), blade(0.86, (c) => mix(0.012, 0.0045, c), (c) => mid(c), (c) => mix(-0.25, -0.335, sqrt(c)), 0.012), lump(o.on(0.062, 0.8, 1, 0.9), [0.011, 0.007, 0.012], 0.01)];
  },
  grain: [0.007, 0.0005],
  tone: `back=mix(vec3(.1,.078,.045),vec3(.072,.07,.045),vVar.y); belly=vec3(.36,.29,.19); dust=vec3(.2,.08,.045); s.rough=.3; if(hide) d=mix(d,vL.y>.022?.9:-.6,smoothstep(.055,.08,abs(vL.x))*smoothstep(.3,.2,t));`,
  skin: /* glsl */ `float sp=smoothstep(.56,.64,vnoise(vL.zx*34.+vVar.y*60.)); c=mix(c,vec3(.24,.17,.08),sp*.55*smoothstep(-.1,.3,d)); c*=1.-.4*smoothstep(.6,.7,vnoise(vL.xz*52.+20.));`,
});

// ————— Karoo

type Cheek = { [k in 'droop' | 'tusk' | 'face' | 'snout' | 'legs' | 'belly' | 'tail' | 'foot']: number };
/** I dicinodonti: un becco, due zanne o nessuna, un corpo a botte. `droop`: quanto il muso piega in giù; `face`: quanto è lungo il capo; `snout`: quanto è largo e profondo il muso. */
const dicinodonte = (k: Cheek, beat: number, grain: readonly [number, number], tone: string, skin: string) => {
  const F = k.face, N = k.snout, B = k.belly, Y = 0.118 + k.legs, end = 1 - k.tail;
  return quadrupede({
    axis: [[0, Y - 0.03 - k.droop], [F * 0.28, Y - 0.006 - 0.72 * k.droop], [F * 0.62, Y + 0.012 - 0.2 * k.droop], [F, Y + 0.018], [F + 0.08, Y + 0.008], [0.42, Y], [0.7, Y + 0.004], [end, Y - 0.006], [1, Y - 0.07]],
    wide: [[0, 0.024 * N], [F * 0.1, 0.032 * N], [F * 0.28, 0.04 * N], [F * 0.5, 0.055], [F * 0.78, 0.075], [F * 0.95, 0.075], [F + 0.055, 0.064], [F + 0.13, 0.088 * B], [0.45, 0.112 * B], [0.62, 0.112 * B], [0.76, 0.088 * B], [end, 0.056 * B], [end + 0.3 * k.tail, 0.034], [end + 0.62 * k.tail, 0.018], [1, 0.006]],
    high: [[0, 0.036 * N], [F * 0.1, 0.049 * N], [F * 0.28, 0.06 * N], [F * 0.5, 0.069], [F * 0.78, 0.073], [F * 0.95, 0.072], [F + 0.055, 0.068], [F + 0.13, 0.092 * B], [0.45, 0.116 * B], [0.62, 0.114 * B], [0.76, 0.096 * B], [end, 0.064 * B], [end + 0.3 * k.tail, 0.038], [end + 0.62 * k.tail, 0.02], [1, 0.006]],
    square: 2.35,
    front: { at: F + 0.135, hip: [0.056, Y - 0.005], knee: [0.124, Y * 0.56, 0.03], ankle: [0.096, 0.036, -0.004], thick: [0.052, 0.033, 0.026], foot: k.foot, toes: 5, claw: 0.018 },
    hind: { at: end - 0.1, hip: [0.046, Y + 0.008], knee: [0.098, Y * 0.56, -0.034], ankle: [0.078, 0.038, 0.014], thick: [0.06, 0.036, 0.026], foot: k.foot * 1.04, toes: 5, claw: 0.016 },
    eye: [F * 0.45, 0.5, 0.0092], neck: [F + 0.03, 0.42], beat, lift: 0.032, sway: 0.006, mouth: [F * 0.46, -0.42, -0.5],
    flesh: (o) => [
      // La punta uncinata del becco, il rigonfiamento da cui scende la zanna, l'arcata sull'occhio, lo zigomo che si allarga all'indietro, la mandibola e la nuca potente.
      muscle([0, o.y(0.02) - 0.1 * o.h(0.02), -0.484], [0, o.y(0) - 0.86 * o.h(0.02), -0.491], 0.022, 0.0125, 0.02),
      muscle(o.on(F * 0.5, 0.1, 1, 0.86), o.on(F * 0.34, -0.5, 1, 0.9), 0.01, 0.013, 0.016), muscle(o.on(F * 0.34, 0.66, 1, 0.94), o.on(F * 0.6, 0.66, 1, 0.9), 0.0075, 0.009, 0.018),
      muscle(o.on(F * 0.58, 0, 1, 0.92), o.on(F * 0.98, 0.22, 1, 1), 0.011, 0.02, 0.022), muscle(o.on(F * 0.42, -0.66, 1, 0.8), o.on(F * 0.92, -0.45, 1, 0.82), 0.014, 0.024, 0.026),
      muscle([0, o.y(F * 0.9) + 0.6 * o.h(F * 0.9), F * 0.9 - 0.5], [0, o.y(F + 0.14) + 0.62 * o.h(F + 0.14), F - 0.36], 0.026, 0.04, 0.05), muscle(o.on(F, 0.1, 1, 0.62), o.on(F + 0.13, 0.1, 1, 0.66), 0.034, 0.05, 0.05),
    ],
    more(b, o) {
      for (const s of [-1, 1] as const) {
        // La zanna che scende dalla mascella.
        if (k.tusk) { const e = o.on(F * 0.36, -0.38, s, 0.92); b.spine([e[0], e[1] - 0.004, e[2] + 0.002], [e[0] * 1.04, e[1] - k.tusk, e[2] - 0.2 * k.tusk], 0.0095, [4, 0, s, 0], [0, 0, 0.07 * k.tusk], 9, 10); }
      }
    },
    grain, tone, skin: skin + BEAK(F),
  });
};
/** Il corno del becco, sopra e sotto: liscio, scuro, fin dove comincia la pelle. */
const BEAK = (F: number) => /* glsl */ `if(vRig.x<.5){ float k=smoothstep(${(F * 0.3).toFixed(4)},${(F * 0.2).toFixed(4)},t+.03*(n-.5)-.012*d); c=mix(c,mix(vec3(.105,.085,.062),vec3(.19,.155,.115),vnoise(vec2(t*120.,d*6.)))*(.8+.3*n2),k); h*=1.-.85*k; s.rough=mix(s.rough,.46,k); }`;

/** Daptocephalus: il grande erbivoro degli ultimi boschi del Karoo. */
const daptocephalus = dicinodonte({ droop: 0.02, tusk: 0.062, face: 0.215, snout: 1, legs: 0.105, belly: 1, tail: 0.13, foot: 0.07 }, BEAT.daptocephalus, [0.012, 0.0008],
  `back=mix(vec3(.135,.108,.078),vec3(.16,.118,.075),vVar.y); belly=vec3(.27,.215,.155); dust=vec3(.21,.165,.11);`,
  /* glsl */ `c*=1.-.3*smoothstep(.5,.75,vnoise(vL.zx*9.+vVar.y*50.))*smoothstep(-.1,.5,d); c=mix(c,c*.62,smoothstep(.75,.97,d)*.8*(1.-leg));`);

/** Diictodon: mezzo metro, corpo lungo e zampe corte da scavatore. */
const diictodon = dicinodonte({ droop: 0.012, tusk: 0.03, face: 0.2, snout: 1, legs: 0.05, belly: 0.78, tail: 0.15, foot: 0.066 }, BEAT.diictodon, [0.0035, 0.00025],
  `back=mix(vec3(.17,.11,.06),vec3(.13,.095,.06),vVar.y); belly=vec3(.33,.25,.165); dust=vec3(.21,.165,.11);`,
  /* glsl */ `float band=smoothstep(.2,.7,sin(asin(clamp(d,-1.,1.))*7.5+1.))*smoothstep(-.1,.35,d); c*=1.-.35*band*smoothstep(.2,.3,t)*(1.-leg);`);

/** Lystrosaurus: il muso piegato in giù, le zampe larghe, la pelle a fossette delle mummie trovate nel 2022. */
const lystrosaurus = dicinodonte({ droop: 0.05, tusk: 0.046, face: 0.19, snout: 1.34, legs: 0.064, belly: 1, tail: 0.11, foot: 0.072 }, BEAT.lystrosaurus, [0.007, 0.0005],
  `back=mix(vec3(.19,.135,.09),vec3(.15,.115,.085),vVar.y); belly=vec3(.31,.24,.17); dust=vec3(.33,.19,.12);`,
  /* glsl */ `float wr=vnoise3(P*vec3(28.,28.,10.)+n); h+=.0022*wr; c*=.84+.26*wr; c*=1.-.22*smoothstep(.5,.72,vnoise(vL.zx*11.+vVar.y*30.))*(1.-leg);`);

/** Inostrancevia: il più grande dei gorgonopsi, zanne da quindici centimetri. */
const inostrancevia = quadrupede({
  axis: [[0, 0.262], [0.07, 0.272], [0.17, 0.284], [0.24, 0.276], [0.34, 0.258], [0.5, 0.25], [0.66, 0.248], [0.76, 0.222], [0.88, 0.165], [1, 0.118]],
  wide: [[0, 0.012], [0.015, 0.0175], [0.05, 0.0245], [0.09, 0.0275], [0.13, 0.036], [0.165, 0.042], [0.2, 0.039], [0.26, 0.046], [0.36, 0.062], [0.47, 0.06], [0.59, 0.045], [0.67, 0.042], [0.75, 0.026], [0.87, 0.012], [1, 0.0025]],
  high: [[0, 0.018], [0.015, 0.0275], [0.05, 0.0385], [0.09, 0.0405], [0.13, 0.043], [0.165, 0.046], [0.2, 0.047], [0.26, 0.062], [0.35, 0.082], [0.47, 0.074], [0.59, 0.056], [0.67, 0.053], [0.75, 0.033], [0.87, 0.0155], [1, 0.003]],
  square: 2.3,
  front: { at: 0.305, hip: [0.032, 0.238], knee: [0.082, 0.158, 0.032], ankle: [0.064, 0.036, -0.008], thick: [0.043, 0.024, 0.0165], foot: 0.056, toes: 5, claw: 0.017 },
  hind: { at: 0.655, hip: [0.028, 0.244], knee: [0.074, 0.156, -0.042], ankle: [0.058, 0.044, 0.026], thick: [0.048, 0.026, 0.0165], foot: 0.06, toes: 5, claw: 0.015 },
  eye: [0.118, 0.5, 0.0066], neck: [0.215, 0.2], beat: BEAT.inostrancevia, lift: 0.036, sway: 0.009, mouth: [0.145, -0.3, -0.5],
  flesh: (o) => [
    // La radice della zanna, il mento, l'arcata sull'occhio, lo zigomo e i muscoli che chiudono una bocca così; poi il collo.
    muscle(o.on(0.085, 0.3, 1, 0.82), o.on(0.048, -0.3, 1, 0.86), 0.01, 0.0105, 0.018), lump([0, o.y(0.03) - 0.72 * o.h(0.03), -0.462], [0.012, 0.011, 0.024], 0.014), muscle(o.on(0.094, 0.64, 1, 0.96), o.on(0.145, 0.66, 1, 0.96), 0.0055, 0.007, 0.01),
    muscle(o.on(0.11, 0, 1, 0.92), o.on(0.18, 0.1, 1, 0.96), 0.0075, 0.014, 0.014), muscle(o.on(0.105, -0.6, 1, 0.8), o.on(0.175, -0.25, 1, 0.84), 0.011, 0.018, 0.02),
    muscle(o.on(0.17, 0.5, 1, 0.68), o.on(0.3, 0.45, 1, 0.7), 0.018, 0.028, 0.035), muscle(o.on(0.18, -0.5, 1, 0.55), o.on(0.3, -0.55, 1, 0.62), 0.014, 0.024, 0.035), muscle([0, o.y(0.2) + 0.84 * o.h(0.2), -0.3], [0, o.y(0.64) + 0.86 * o.h(0.64), 0.14], 0.012, 0.012, 0.03),
  ],
  more(b, o) {
    for (const s of [-1, 1] as const) {
      // La zanna sta in un rigonfiamento della mascella e scende oltre il labbro.
      const e = o.on(0.052, -0.36, s, 0.97);
      b.spine([e[0], e[1] + 0.004, e[2]], [e[0] * 1.02, e[1] - 0.041, e[2] + 0.012], 0.0061, [4, 0, s, 0], [0, 0, -0.005], 10, 10);
      for (let i = 0; i < 4; i++) { const t = 0.004 + 0.0085 * i, p = o.on(t, -0.32, s, 0.95); b.spine(p, [p[0], p[1] - 0.0125, p[2] + 0.001], 0.0024, [4, 0, s, 0], [0, 0, 0], 5, 6); }
    }
  },
  grain: [0.008, 0.0005],
  tone: `back=mix(vec3(.105,.078,.058),vec3(.12,.082,.052),vVar.y); belly=vec3(.29,.22,.155); dust=vec3(.21,.165,.11); s.rough=.56;`,
  skin: /* glsl */ `float st=smoothstep(.35,.75,sin(vL.z*58.+3.*vnoise(vec2(vL.z*9.,vL.y*16.))))*smoothstep(-.25,.4,d)*smoothstep(.2,.32,t); c*=1.-.38*st*(1.-leg); if(t<.03){ c=mix(c,vec3(.03,.022,.02),smoothstep(.028,.008,t)*smoothstep(-.2,.25,d)*.85); s.rough=.35; } float wr=vnoise3(P*vec3(34.,34.,12.)); h+=.0016*wr*smoothstep(.17,.3,t)+${RIBS}*smoothstep(.33,.4,t)*smoothstep(.62,.54,t);`,
});

/** Pareiasaurus: due metri e mezzo di rettile corazzato, con il capo pieno di bozzi. */
const pareiasaurus = quadrupede({
  axis: [[0, 0.168], [0.07, 0.182], [0.15, 0.2], [0.24, 0.228], [0.42, 0.24], [0.62, 0.236], [0.76, 0.214], [0.88, 0.14], [1, 0.07]],
  wide: [[0, 0.024], [0.015, 0.038], [0.05, 0.053], [0.1, 0.078], [0.14, 0.083], [0.19, 0.077], [0.27, 0.112], [0.42, 0.146], [0.58, 0.144], [0.7, 0.108], [0.78, 0.062], [0.88, 0.027], [1, 0.005]],
  high: [[0, 0.02], [0.015, 0.035], [0.05, 0.046], [0.1, 0.06], [0.14, 0.066], [0.19, 0.072], [0.27, 0.106], [0.42, 0.134], [0.58, 0.13], [0.7, 0.1], [0.78, 0.064], [0.88, 0.032], [1, 0.006]],
  square: 2.3,
  front: { at: 0.285, hip: [0.084, 0.215], knee: [0.158, 0.132, 0.02], ankle: [0.128, 0.04, -0.008], thick: [0.06, 0.042, 0.034], foot: 0.078, toes: 5, claw: 0.015 },
  hind: { at: 0.7, hip: [0.07, 0.218], knee: [0.122, 0.128, -0.03], ankle: [0.104, 0.04, 0.012], thick: [0.066, 0.045, 0.034], foot: 0.078, toes: 4, claw: 0.014 },
  eye: [0.078, 0.5, 0.0078], neck: [0.19, 0.3], beat: BEAT.pareiasaurus, lift: 0.028, sway: 0.006, mouth: [0.085, -0.3, -0.45],
  flesh: (o) => [
    // Le guance larghe che scendono oltre la mandibola, l'arcata sull'occhio, il collo corto e la gobba delle spalle.
    muscle(o.on(0.085, -0.2, 1, 0.9), o.on(0.14, -0.55, 1, 0.94), 0.017, 0.022, 0.022), muscle(o.on(0.065, 0.66, 1, 0.94), o.on(0.1, 0.7, 1, 0.94), 0.0085, 0.01, 0.013), lump([0, o.y(0.02) + 0.5 * o.h(0.02), -0.48], [0.02, 0.014, 0.018], 0.016),
    muscle(o.on(0.15, 0.2, 1, 0.7), o.on(0.27, 0.3, 1, 0.72), 0.04, 0.055, 0.06), muscle([0, o.y(0.16) + 0.6 * o.h(0.16), -0.34], [0, o.y(0.34) + 0.66 * o.h(0.34), -0.16], 0.03, 0.046, 0.06),
    // I bozzi: in fila sul bordo delle guance, e sparsi sul muso e sotto la mandibola.
    ...[0, 1, 2, 3, 4].map((i) => { const e = o.on(mix(0.078, 0.15, i / 4), -0.5, 1, 1.02), l = 0.016 - 0.002 * abs(i - 2.5); return muscle(e, [e[0] + 0.75 * l, e[1] - 0.9 * l, e[2] + 0.2 * l], 0.0115, 0.0065, 0.008); }),
    ...([[0.02, 0.6, 0.009], [0.045, 0.66, 0.008], [0.1, 0.78, 0.01], [0.125, 0.45, 0.0095], [0.03, -0.7, 0.01], [0.06, -0.76, 0.011]] as const).map(([t, up, r]) => lump(o.on(t, up, 1, 1), [r, r, r], 0.008)),
  ],
  more(b, o) {
    for (const s of [-1, 1] as const) {
      // Ossa nella pelle del dorso, a file.
      if (b.q > 0.4) for (const [row, up] of [[0, 0.985], [1, 0.86], [2, 0.62]] as const) for (let i = 0; i < 17; i++) { const t = mix(0.22, 0.79, (i + 0.5 * (row % 2)) / 17), e = o.on(t, up, s, 0.985), r = 0.0105 * (1 - 0.2 * row) * (0.75 + 0.5 * sin(t * 5)); b.ball(e, [r * (up > 0.9 ? 1 : 0.55), r * (up > 0.9 ? 0.55 : 0.9), r * 1.05], [6, 0, s, 1], 6); }
    }
  },
  grain: [0.018, 0.0015],
  tone: `back=mix(vec3(.1,.088,.066),vec3(.12,.094,.062),vVar.y); belly=vec3(.235,.195,.14); dust=vec3(.21,.165,.11); s.rough=.72;`,
  skin: /* glsl */ `if(vRig.x>5.5&&vRig.x<6.5) c=mix(back,vec3(.25,.2,.145),vRig.w>.5?.42:.3)*(.65+.6*n2); c*=1.-.28*smoothstep(.45,.7,vnoise(vL.zx*7.+vVar.y*50.)); h+=.004*vnoise3(P*38.);`,
});

// ————— Piante

/** Le chiome, bucando un foglio: `tongues`, foglie a lingua fitte ai lati di un rametto; `twigs`, rametti coperti di aghi. Da lontano, dove una foglia è meno di un pixel, resta una grana irregolare. */
const CROWN = LEAVES + /* glsl */ `bool speck(vec2 p, float w, float id, float cover){ float s=.03*exp2(max(0.,ceil(log2(w*1.5/.03)))); vec2 q=p/s, c=floor(q); float h=hash12(c+id*17.), k=hash12(c+id*5.+40.); return h>cover||length(q-c-.5-(vec2(k,fract(k*7.3))-.5)*.4)>.66; }
bool tongues(vec2 t, float id, vec2 px){ vec2 p=vec2(t.x*1.7,t.y-.5); float a=abs(p.y), w=max(px.x*1.7,px.y), odd=p.y<0.?.5:0., s=.118, X=(p.x-a*1.05)/s+odd, i=floor(X), u=clamp((i+.5-odd)*s/1.35,0.,1.), h=hash12(vec2(i,odd*9.+id)), l=(.3+.2*h)*(.6+.4*sin(3.1416*min(1.,u+.2))), k=a/l; if(a<.008+w*.3&&p.x<1.4) return false; if(u<=0.||u>=1.||k>1.) return true;
  if(w>.03) return speck(p,w,id,.74-.3*k*k); return abs(X-i-.5)>.46*min(1.,2.2*sqrt(1.-k))*(.4+.6*smoothstep(0.,.45,k)); }
bool twigs(vec2 t, float id, vec2 px){ vec2 p=vec2(t.x*2.3,t.y-.5); float a=abs(p.y), w=max(px.x*2.3,px.y), odd=p.y<0.?.5:0., s=.06, X=(p.x-a*.8)/s+odd, i=floor(X), u=clamp((i+.5-odd)*s/2.3,.001,.999), h=hash12(vec2(i,odd*7.+id)), k=a/(.5*pow(sin(3.1416*pow(u,.52)),.6)*(.72+.34*h)); if(a<.007+w*.35) return false; if(k>1.) return true;
  if(w>.018) return speck(p,w,id,.8-.2*k); float e=.4*(1.-.5*k*k), f=abs(X-i-.5); return f>e||(w<.006&&f>e*.35&&fract(a/.02-f*1.6)>.6); }`;

/** Glossopteris: tronco dritto, chioma a cono, foglie a lingua raccolte in ciuffi. Perdeva le foglie, e a fine stagione ingialliva. */
const glossopteris: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.18],
  build(b, rnd) {
    const far = b.q < 0.3, near = b.q > 0.8, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.06, lz = (rnd() - 0.5) * 0.06, trunk = (t: number): V3 => [lx * t * t, t * 0.97 - 0.01, lz * t * t], low = 0.26 + 0.12 * rnd(), n = far ? 26 : near ? 46 : 36;
    b.tube(40, 20, trunk, (t, a) => mix(0.0158, 0.0022, t ** 0.9) * (1 + (0.8 + 0.45 * cos(a * 5 + ph)) * exp(-t / 0.014)), (t) => [0, t * 0.97, 0, 0], [1, 0, 0.01]);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5 * rnd()) / n, t0 = mix(low, 0.985, k ** 0.9), c = trunk(t0), g = i * 2.39996 + 0.5 * rnd(), rise = mix(0.12, 1.05, k ** 1.5) + 0.2 * (rnd() - 0.5), l = (0.205 * (1 - k) ** 0.72 * smooth(-0.12, 0.16, k) + 0.035) * (0.78 + 0.4 * rnd()), out: V3 = [cos(g), 0, sin(g)], side: V3 = [-sin(g), 0, cos(g)];
      const arm = (t: number): V3 => { const h = l * t * cos(rise), v = l * (t * sin(rise) + 0.32 * t * t - 0.1 * t); return [c[0] + out[0] * h, c[1] + v, c[2] + out[2] * h]; };
      b.tube(far ? 5 : 6, far ? 12 : 6, arm, (t) => 0.0046 * (0.45 + 1.1 * l / 0.2) * (1 - 0.78 * t), (t) => [1, 0.3 * t, 0, i], [0.2, 0.3, 1]);
      const m = far ? 2 : Math.round((near ? 11 : 7) * (0.5 + l / 0.24));
      for (let j = 0; j < m; j++) {
        const u = far ? 0.55 + 0.45 * j : mix(0.34, 1, (j + 0.5) / m), e = arm(u), s = j % 2 ? 1 : -1, a = j === m - 1 ? 0.1 : s * (0.75 + 0.35 * rnd()), tilt = (rnd() - 0.5) * 1.5, fl = (far ? 0.1 + 0.25 * l : near ? 0.05 : 0.06) * (0.8 + 0.45 * rnd()), d = unit([out[0] * cos(a) + side[0] * sin(a), 0.28 + 0.3 * rnd() + sin(rise) * 0.3, out[2] * cos(a) + side[2] * sin(a)]), w0 = unit(cross(d, [0, 1, 0])), nn = cross(w0, d), fx: V3 = [w0[0] * cos(tilt) + nn[0] * sin(tilt), w0[1] * cos(tilt) + nn[1] * sin(tilt), w0[2] * cos(tilt) + nn[2] * sin(tilt)], fw = fl * (far ? 0.85 : 0.72), dip = 0.35 + 0.3 * rnd();
        b.sheet(far ? 12 : 4, far ? 12 : 2, (x, v) => { const q = (v - 0.5) * fw; return [e[0] + d[0] * fl * x + fx[0] * q, e[1] + d[1] * fl * x + fx[1] * q - dip * fl * x * x - 0.3 * abs(q), e[2] + d[2] * fl * x + fx[2] * q]; }, (x) => [2, min(1, 0.45 + 0.35 * u + 0.2 * x), 0, i * 16 + j]);
      }
    }
  },
  deform: WIND(1.2), hollow: CROWN + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&tongues(t,r.w,px); }`,
  surface: FURROW + FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x<1.5){ if(vRig.x>.5){ s.alb=vec3(.13,.105,.075)*(.6+.6*vnoise(vT*vec2(30.,12.))); s.rough=.88; return; } s.alb=furrow(s,dist,mix(vec3(.145,.12,.092),vec3(.12,.105,.085),vVar.y),25.); s.alb=mix(s.alb,vec3(.115,.098,.076),.35); foot(s); return; }
  // Da un albero all’altro l’autunno è più o meno avanti.
  leaf(s,vec3(.05,.08,.02),vec3(.088,.115,.03),.1+.5*smoothstep(.62,.95,vVar.y)); float h=hash12(vec2(vRig.w,3.)); s.alb=mix(s.alb,vec3(.28,.2,.045)*(.7+.5*vnoise(vT*40.)),smoothstep(.55,1.,vVar.y+.5*(h-.5))*.75); s.sss=s.alb*2.6; s.rough=.55; s.f0=.03; s.ao=mix(.5,1.,vRig.y); }`,
};

/** Conifera walchiana: rami piatti a palchi, come un’araucaria di oggi. */
const walchia: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.26],
  build(b, rnd) {
    const far = b.q < 0.35, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.08, lz = (rnd() - 0.5) * 0.08, trunk = (t: number): V3 => [lx * t * t, t * 0.985 - 0.012, lz * t * t], tiers = far ? 9 : 15, low = 0.12 + 0.1 * rnd();
    b.tube(30, 16, trunk, (t, a) => mix(0.02, 0.0025, t ** 0.85) * (1 + (0.55 + 0.35 * cos(a * 4 + ph)) * exp(-t / 0.02)), (t) => [0, t * 0.985, 0, 0], [1, 0, 0.01]);
    for (let i = 0; i < tiers; i++) {
      const k = i / (tiers - 1), t0 = mix(low, 0.965, k ** 0.86), c = trunk(t0), l0 = 0.3 * (1 - k) ** 0.75 * (0.72 + 0.28 * smooth(0, 0.16, k)) + 0.035;
      for (let j = 0; j < 5; j++) {
        if (rnd() < 0.1 && !far) continue;
        const g = ph + (j / 5) * TAU + i * 0.63 + 0.25 * (rnd() - 0.5), l = l0 * (0.78 + 0.36 * rnd()), rise = mix(0.02, 0.85, k ** 2.2) + 0.12 * (rnd() - 0.5), wide = l * (far ? 0.5 : 0.44) + 0.012, tw = (rnd() - 0.5) * 0.35, at = (t: number): V3 => { const h = 0.006 + l * t * cos(rise); return [c[0] + cos(g) * h, c[1] + l * (t * sin(rise) - 0.34 * t * t + 0.26 * t ** 3.2), c[2] + sin(g) * h]; };
        if (!far) b.tube(7, 5, at, (t) => 0.0052 * (0.4 + l / 0.3) * (1 - 0.85 * t), (t) => [1, 0.5 * t, 0, i * 5 + j], [0.2, 0.3, 1]);
        b.sheet(far ? 16 : 10, far ? 10 : 4, (u, v) => { const p = at(u), q = (v - 0.5) * wide; return [p[0] - sin(g) * cos(tw) * q, p[1] + sin(tw) * q - 0.35 * abs(q) * (0.4 + u), p[2] + cos(g) * cos(tw) * q]; }, (u) => [2, 0.3 + 0.7 * u, 0, i * 5 + j]);
      }
    }
  },
  deform: WIND(1.8), hollow: CROWN + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&twigs(t,r.w,px); }`,
  surface: FURROW + FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x>1.5){ leaf(s,vec3(.034,.062,.022),vec3(.06,.088,.03),.16); s.ao=mix(.45,1.,vRig.y); return; } if(vRig.x>.5){ s.alb=mix(vec3(.12,.08,.05),vec3(.07,.08,.03),vRig.y*2.); s.rough=.85; return; } s.alb=furrow(s,dist,mix(vec3(.17,.1,.065),vec3(.14,.1,.075),vVar.y),24.); foot(s); }`,
};

/** Un ramo di walchia caduto intero: l'albero se ne liberava staccandolo alla base. */
const ramo: Anatomy = {
  grounded: true, lods: [1, 0.7, 0.45],
  build(b, rnd) { for (let i = 0; i < 2; i++) { const g = rnd() * TAU, bow = (rnd() - 0.5) * 0.3, x0 = 0.3 * i, z0 = 0.25 * i, l = 0.95 - 0.3 * i, w = 0.3 * l, at = (t: number): V3 => { const p = (t - 0.5) * l, q = bow * l * (t - 0.5) ** 2; return [x0 + cos(g) * p - sin(g) * q, 0.022 + 0.01 * i + 0.014 * sin(t * 7 + i), z0 + sin(g) * p + cos(g) * q]; }; b.tube(10, 5, at, (t) => 0.0075 * (1 - 0.8 * t), [1, 0.3, 0, i], [0, 1, 0.01]); b.sheet(10, 4, (u, v) => { const p = at(u), q = (v - 0.5) * w; return [p[0] - sin(g) * q, p[1] + 0.12 * abs(q) * (0.5 + 0.5 * sin(u * 9 + v * 5)), p[2] + cos(g) * q]; }, [2, 0.8, 0, i * 7 + 1]); } },
  deform: `vec3 deform(vec3 p){ return p; }`, hollow: CROWN + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&twigs(t,r.w,px); }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float h=hash12(vec2(vRig.w,floor(vVar.y*50.))); s.alb=vRig.x<1.5?vec3(.13,.085,.05):mix(vec3(.2,.1,.045),vec3(.11,.085,.035),h)*(.65+.7*vnoise(vT*vec2(40.,20.))); s.rough=.85; s.f0=.03; s.ao=.8; }`,
};

/** Un albero morto, in piedi o a terra: senza foglie, scortecciato e sbiancato dal sole, con i rami spezzati. */
const morto = (fallen: boolean): Anatomy => ({
  grounded: false, lods: [1, 0.5, 0.25],
  build(b, rnd) {
    // A terra è lo stesso tronco, coricato; i rami di sotto restano nel suolo.
    const lay = ([x, y, z]: V3): V3 => (fallen ? [x, 0.015 + z, y - 0.5] : [x, y, z]), up: V3 = fallen ? [0.2, 1, 0.3] : [0.2, 0.3, 1];
    const ph = rnd() * TAU, g0 = rnd() * TAU, lean = 0.13 * rnd() ** 1.6, top = 0.62 + 0.36 * rnd(), at = (t: number): V3 => [cos(g0) * lean * t * t, t * top - 0.012, sin(g0) * lean * t * t], torn = (a: number) => 0.07 * (0.5 + 0.3 * sin(a * 2 + ph) + 0.25 * abs(sin(a * 5.5 + ph * 3))), rad = (t: number, a: number) => mix(0.0185, 0.0062, t ** 0.9) * (1 + 0.06 * sin(3 * a + ph + 3 * t)) * (1 + (0.9 + 0.5 * cos(a * 5 + ph)) * exp(-t / 0.016));
    b.sheet(38, 18, (u, v) => { const a = v * TAU, t = u * (1 - torn(a)), c = at(t), r = rad(t, a); return lay([c[0] + cos(a) * r, c[1], c[2] + sin(a) * r]); }, (u) => [0, u * top, 0, 0]);
    b.sheet(6, 12, (u, v) => { const a = v * TAU, t = (1 - torn(a)) * mix(1, 0.9, u), c = at(t), r = rad(t, a) * mix(0.96, 0.3, u); return lay([c[0] + cos(a) * r, c[1], c[2] + sin(a) * r]); }, () => [1, top, 0, 0]);
    const n = b.q < 0.3 ? 12 : 22;
    for (let i = 0; i < n; i++) {
      const k = (i + rnd()) / n, t0 = mix(0.3, 0.97, k), c = at(t0), g = i * 2.39996 + 0.5 * rnd(), l = (0.15 * (1 - k) ** 0.6 + 0.02) * (0.25 + 0.75 * rnd()), rise = mix(0.1, 0.85, k) + 0.25 * (rnd() - 0.5), crook = (rnd() - 0.5) * 0.05, arm = (t: number): V3 => { const h = l * t * cos(rise), q = crook * sin(t * 4); return [c[0] + cos(g) * h - sin(g) * q, c[1] + l * (t * sin(rise) + 0.22 * t * t) + 0.3 * q, c[2] + sin(g) * h + cos(g) * q]; }, r = 0.0048 * (0.4 + l / 0.13);
      b.tube(8, 6, (t) => lay(arm(t)), (t) => r * (1 - 0.6 * t), (t) => [0, t0 * top, t, 1], up);
      if (b.q > 0.4 && l > 0.06) for (const s of [-1, 1]) { const u = 0.45 + 0.35 * rnd(), e = arm(u), m = l * (0.2 + 0.35 * rnd()), h = g + s * (0.6 + 0.5 * rnd()); b.tube(5, 5, (t) => lay([e[0] + cos(h) * m * t, e[1] + m * (0.35 * t + 0.2 * t * t), e[2] + sin(h) * m * t]), (t) => r * 0.5 * (1 - 0.7 * t), [0, t0 * top, 0.6, 1], up); }
    }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: FURROW + /* glsl */ `void liveSurface(inout Surf s, float dist){ float y=vRig.y*vSize, near=smoothstep(16.,3.,dist); vec3 n0=s.n, bk=furrow(s,dist,vec3(.14,.115,.09),15.), n1=s.n; float f=vnoise(vec2(vT.y*42.,y*1.3+vRig.w*9.))*.6+vnoise(vec2(vT.y*110.,y*4.))*.4, off=vRig.w>.5?1.:smoothstep(.36,.5,vnoise(vec2(vT.y*4.,y*.6)+vVar.y*31.)+.25*vRig.y+.1*(f-.5)), chk=smoothstep(.72,.9,f);
  vec3 wood=mix(vec3(.3,.265,.215),vec3(.205,.17,.13),smoothstep(.25,.7,f))*(.62+.55*f)*(1.-.6*chk); s.alb=mix(bk,wood,off); s.n=normalize(mix(n1,bump(n0,(f*.004-chk*.006)/vSize,near),off)); s.rough=.9; s.f0=.03; if(vRig.x>.5) s.alb*=.45; s.alb=mix(s.alb,vec3(.27,.14,.085)*(.6+.5*f),smoothstep(.7,.0,y)*.6); s.ao=mix(.55,1.,smoothstep(.0,.5,y)); }`,
});
const secco = morto(false), schianto = morto(true);

/** Foglie di Glossopteris cadute, intere, con la nervatura al centro: in certe rocce sono un tappeto. */
const fogliame: Anatomy = {
  grounded: true, lods: [1, 0.7, 0.45],
  build(b, rnd) { for (let i = 0; i < 70; i++) { const g = rnd() * TAU, x = (rnd() - 0.5) * 0.95, z = (rnd() - 0.5) * 0.95, l = 0.075 + 0.085 * rnd(), w = l * (0.26 + 0.1 * rnd()), up = 0.5 * rnd(), c = (rnd() - 0.5) * 2; b.sheet(4, 2, (u, v) => { const p = (u - 0.5) * l, q = (v - 0.5) * w; return [x + cos(g) * p - sin(g) * q, 0.012 + 0.0012 * i * 0.5 + 0.14 * l * (up * u * u + 0.5 * abs(v - 0.5) * (1 + c) + 0.4 * sin(u * 5 + i)), z + sin(g) * p + cos(g) * q]; }, [2, 0, 0, i]); } },
  deform: `vec3 deform(vec3 p){ return p; }`,
  hollow: /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ float u=t.x; return abs(t.y-.5)>.5*pow(sin(3.1416*pow(u*.94+.04,.72)),.62); }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float h=hash12(vec2(vRig.w,floor(vVar.y*50.))), a=abs(vT.y-.5), mid=smoothstep(.045,.015,a), net=smoothstep(.35,.0,abs(fract((vT.x-a*1.3)*26.)-.5))*smoothstep(3.,.8,dist); vec3 c=mix(vec3(.2,.125,.05),vec3(.105,.062,.032),h); c=mix(c,vec3(.3,.215,.055),step(.72,h)); c=mix(c,vec3(.1,.115,.035),step(.93,h));
  s.alb=c*(.7+.5*vnoise(vT*vec2(14.,9.)+vRig.w))*(1.-.22*net)*(1.+.35*mid); s.rough=.62; s.f0=.035; s.ao=.85; thin=.15; }`,
};

export const PERMIANO = { glossopteris, walchia, ramo, secco, schianto, fogliame, dimetrodon, eryops, diplocaulus, inostrancevia, daptocephalus, diictodon, pareiasaurus, lystrosaurus } satisfies Record<string, Anatomy>;
