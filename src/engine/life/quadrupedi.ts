import { abs, BEND, type Build, clamp, cos, max, min, mix, PI, sin, smooth, sqrt, type Anatomy, type V3 } from '../anatomy';
import { axis, cover, type Field, type Flesh, fuse, lump, muscle } from './pelle';

/**
 * Il costruttore dei grandi quadrupedi, comune a tutte le epoche. Il suolo sta a quota 0.
 * Tronco, capo, zampe e dita sono una pelle sola, tesa su muscoli e ossa (vedi `pelle.ts`): le zampe nascono da spalle e cosce vere.
 * Parti: 0 pelle, 2 occhi, 3 corno (artigli), 4 denti e zanne, 5 vela, 6 palpebre e placche.
 * `rig` della pelle: luce nelle pieghe (negativa), quanto segue il piede, altezza sul fianco −1…1, quanto è zampa. Nel corno la seconda voce dice se segue il piede; altrove, tranne che nella vela, è 0.
 */

type Knots = readonly (readonly [t: number, v: number])[];
/** Curva liscia per punti dati, senza gobbe fra l'uno e l'altro (Hermite monotona). */
export function line(k: Knots) {
  const n = k.length, s = k.slice(1).map(([t, v], i) => (v - k[i]![1]) / (t - k[i]![0])), m = k.map((_, i) => (i === 0 ? s[0]! : i === n - 1 ? s[n - 2]! : s[i - 1]! * s[i]! <= 0 ? 0 : (2 * s[i - 1]! * s[i]!) / (s[i - 1]! + s[i]!)));
  return (t: number) => {
    let i = 0; while (i < n - 2 && t > k[i + 1]![0]) i++;
    const [a, va] = k[i]!, [b, vb] = k[i + 1]!, h = b - a, x = clamp((t - a) / h), x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * va + (x3 - 2 * x2 + x) * h * m[i]! + (3 * x2 - 2 * x3) * vb + (x3 - x2) * h * m[i + 1]!;
  };
}

/** Una zampa: attacco, ginocchio (o gomito) e caviglia, con x verso l'esterno e z a partire da `at`. */
export type Leg = { /** Dove si attacca, lungo il corpo 0–1. */ at: number; hip: readonly [x: number, y: number]; knee: V3; ankle: V3; /** Spessore ad anca, ginocchio e caviglia. */ thick: V3; foot: number; toes: number; claw: number };
export interface Beast {
  /** Dal muso (0) alla punta della coda (1): quota dell'asse, semilarghezza, semialtezza. */
  axis: Knots; wide: Knots; high: Knots;
  /** Sezione del corpo: 2 ellisse, di più una scatola. */
  square?: number;
  /** Quanto il ventre è più largo del dorso. */
  pear?: number;
  front: Leg; hind: Leg;
  /** Occhio: posto lungo il corpo, altezza sul fianco −1…1, raggio. */
  eye: readonly [t: number, height: number, r: number];
  /** Dove si piega il collo, e quanto si abbassa il capo da fermo, in radianti. */
  neck: readonly [t: number, nod: number];
  /** Passi per lunghezza del corpo: lo stesso numero con cui l'epoca lo fa camminare, così i piedi non scivolano. */
  beat: number;
  /** Quanto si alza il piede, e quanto il tronco serpeggia camminando. */
  lift: number; sway: number;
  /** Taglio della bocca: fin dove arriva lungo il corpo, a che altezza del fianco comincia e finisce. */
  mouth: readonly [to: number, from: number, end: number];
  /** Muscoli e ossa in più, sul fianco destro: mascelle, zigomi, creste. */
  flesh?(o: Shape): Flesh[];
  /** Ciò che non è pelle: denti, zanne, vela, placche. Qui `on` segue la pelle finita. */
  more?(b: Build, o: Shape): void;
  /** GLSL: `back`, `belly` e `dust`, i colori; poi `c` può essere ridipinto, `h` è il rilievo in metri, `leg` quanto si è su una zampa. */
  tone: string; skin: string;
  /** Maglia della pelle in metri, e quanto sporge. */
  grain: readonly [cell: number, relief: number];
}
export type Shape = { /** La maglia della pelle: niente può essere più sottile. */ cell: number; w(t: number): number; h(t: number): number; y(t: number): number; /** Un punto sulla superficie: posto lungo il corpo, altezza sul fianco −1…1, lato. */ on(t: number, up: number, side: number, out?: number): V3 };

const f = (x: number) => (x < 0 ? `(${x.toFixed(4)})` : x.toFixed(4));

const at = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const plus = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];

/** Le giunture di una zampa, nello spazio del corpo. */
const joints = (l: Leg) => { const z = l.at - 0.5; return { hip: [l.hip[0], l.hip[1], z] as V3, knee: [l.knee[0], l.knee[1], z + l.knee[2]] as V3, ankle: [l.ankle[0], l.ankle[1], z + l.ankle[2]] as V3, pad: [l.ankle[0], l.foot * 0.2, z + l.ankle[2] - l.foot * 0.2] as V3 }; };
/** Le dita, a ventaglio: attacco, punta e punta dell'artiglio. */
const digits = (l: Leg) => { const { pad } = joints(l); return Array.from({ length: l.toes }, (_, k) => { const g = mix(-0.75, 0.85, l.toes > 1 ? k / (l.toes - 1) : 0.5), r = l.foot * (0.56 - 0.1 * abs(g - 0.1)), a: V3 = [pad[0] + sin(g) * l.foot * 0.24, l.foot * 0.17, pad[2] - cos(g) * l.foot * 0.26], e: V3 = [a[0] + sin(g) * r, l.foot * 0.088, a[2] - cos(g) * r]; return { a, e, tip: [e[0] + sin(g) * l.claw, 0.001, e[2] - cos(g) * l.claw] as V3 }; }); };

/** I muscoli di una zampa. `cell` è la maglia: da lontano niente è più sottile di così, o sparirebbe. */
function limb(l: Leg, o: Shape, front: boolean, cell: number): Flesh[] {
  const { hip, knee, ankle, pad } = joints(l), [r0, r1, r2] = l.thick, fat = (r: number) => max(r, 0.62 * cell), W = o.w(l.at), H = o.h(l.at), Y = o.y(l.at), z = hip[2], mid = at(hip, knee, 0.5), soft = min(0.034, 0.9 * r0);
  const trunk = front
    ? [ // Scapola e deltoide, petto, tricipite.
      muscle([0.62 * W, Y + 0.42 * H, z + 0.35 * r0], at(hip, knee, 0.35), min(0.46 * r0, 0.36 * H), 0.74 * r0, soft, 0.06 * r0),
      muscle([0.4 * W, Y - 0.62 * H, z + 0.1 * r0], mid, 0.5 * r0, 0.5 * r0, soft),
      muscle(plus(hip, 0, 0, 0.5 * r0), plus(knee, 0, 0.1 * r1, 0.35 * r1), 0.6 * r0, 0.62 * r1, 0.5 * soft, 0.12 * r0),
    ]
    : [ // Gluteo, coscia dietro e il muscolo che viene dalla coda.
      muscle([0.62 * W, Y + 0.24 * H, z - 0.1 * r0], at(hip, knee, 0.4), min(0.5 * r0, 0.36 * H), 0.78 * r0, 1.5 * soft),
      muscle([0.5 * o.w(l.at + 0.085), o.y(l.at + 0.085) - 0.15 * o.h(l.at + 0.085), z + 0.085], at(hip, knee, 0.55), 0.36 * r0, 0.5 * r0, soft, 0.06 * r0),
      muscle(plus(hip, 0, 0, -0.4 * r0), plus(knee, 0, 0, -0.1 * r1), 0.62 * r0, 0.5 * r1, 0.5 * soft, 0.08 * r0),
    ];
  return [
    ...trunk,
    muscle(hip, knee, 0.84 * r0, 0.94 * r1, soft, 0.06 * r0),
    muscle(knee, ankle, fat(0.96 * r1), fat(r2), 0.6 * r1),
    // Polpaccio, o i muscoli dell'avambraccio.
    muscle(plus(at(knee, ankle, 0.06), 0.1 * r1, 0, 0.3 * r1), at(knee, ankle, 0.62), 0.62 * r1, 0.55 * r2, 0.8 * r1, 0.26 * r1),
    muscle(ankle, pad, fat(1.02 * r2), fat(1.1 * r2), r2),
    lump(plus(pad, 0, 0, -0.05 * l.foot), [l.foot * 0.36, max(l.foot * 0.2, 0.62 * cell), l.foot * 0.38], 0.9 * r2),
    ...digits(l).map(({ a, e }) => muscle(a, e, fat(l.foot * 0.12), fat(l.foot * 0.088), l.foot * 0.1, l.foot * 0.006)),
  ];
}

/** Una funzione letta da una tabella: la pelle la interroga centinaia di migliaia di volte. */
const table = (g: (t: number) => number) => { const N = 4096, v = Float64Array.from({ length: N + 2 }, (_, i) => g(min(1, i / N))); return (t: number) => { const x = clamp(t) * N, i = x | 0; return v[i]! + (v[i + 1]! - v[i]!) * (x - i); }; };

export const quadrupede = (o: Beast): Anatomy => {
  const W = line(o.wide), H = line(o.high), y = line(o.axis), sq = o.square ?? 2.2, pear = o.pear ?? 0.1, blunt = max(0.014, 0.55 * W(0.03)), tip = (t: number) => sqrt(1 - (1 - clamp(t / blunt)) ** 2) * sqrt(clamp((1 - t) / 0.035)), w = (t: number) => W(t) * tip(t), h = (t: number) => H(t) * tip(t);
  const [nt, nod] = o.neck, hips = [o.front, o.hind].map((l) => l.at - 0.5), mid = (hips[0]! + hips[1]!) / 2;
  /** Un punto a una certa altezza del fianco, dove la pelle incontra la sezione del corpo. */
  const on = (reach: (x: number, y: number, z: number) => number) => (t: number, up: number, side: number, out = 1): V3 => { const a = Math.asin(up), r = reach(cos(a) * w(t), sin(a) * h(t), t) * out; return [side * cos(a) * w(t) * r, y(t) + sin(a) * h(t) * r, t - 0.5]; };
  const body = (b: Build) => {
    // Una maglia grande in proporzione al corpo: un animale massiccio non deve costare più di uno snello.
    const cell = (0.022 * sqrt(Array.from({ length: 50 }, (_, i) => W(i / 50) + H(i / 50)).reduce((a, c) => a + c) / 50)) / b.q, w1 = table((t) => max(w(t), cell * tip(t))), h1 = table((t) => max(h(t), cell * tip(t))), y1 = table(y);
    // La sezione del tronco, e quanto un punto ne è lontano lungo il raggio.
    const ratio = (x: number, Y: number, t: number) => { const b = Y / h1(t), a = x / (w1(t) * (1 - pear * clamp(b, -1, 1))); return (abs(a) ** sq + abs(b) ** sq) ** (1 / sq); };
    const trunk: Field = (x, Y, z) => { const t = clamp(z + 0.5, 0.0004, 0.9996), q = Y - y1(t), r = Math.hypot(x, q), k = ratio(x, q, t), d = k < 1e-5 ? -min(w1(t), h1(t)) : r * (1 - 1 / k), over = abs(z + 0.5 - t); return over > 0 ? Math.hypot(max(0, d), over) : d; };
    const shape: Shape = { cell, w, h, y, on: on((a, c, t) => 1 / ratio(a, c, t)) }, extra = o.flesh?.(shape) ?? [], trunkAll = fuse(trunk, extra), legs = [limb(o.front, shape, true, cell), limb(o.hind, shape, false, cell)] as const, field = fuse(trunkAll, legs.flat());
    return { cell, y1, h1, w1, extra, trunkAll, legs, field };
  };
  return {
    grounded: false, lods: [1, 0.58, 0.34],
    build(b) {
      const { cell, y1, h1, w1, extra, trunkAll, legs, field } = body(b), J = [joints(o.front), joints(o.hind)] as const, span = J.map(({ hip, knee, ankle, pad }, i) => { const l = [o.front, o.hind][i]!, z = [hip[2], knee[2], ankle[2], pad[2] - l.foot * 0.9 - l.claw]; return [min(...z) - l.thick[0], max(...z) + l.thick[0]] as const; }), feet = max(o.front.foot, o.hind.foot);
      const Y = axis(-0.03 - 2 * cell, /* Le piante dei piedi affondano un poco nel suolo. */ max(...Array.from({ length: 60 }, (_, i) => y(i / 60) + h(i / 60))) + 0.045, (v) => cell * (v < 0.3 * feet ? 0.75 : 1)), Z = axis(-0.5 - 2.5 * cell, 0.5 + 2 * cell, (z) => cell * (z < nt - 0.5 ? 0.85 : span.some(([a, c]) => z > a && z < c) ? 1 : z > hips[1]! ? 1.3 : 1.4)), wide = max(...J.map(({ knee, pad }, i) => max(knee[0] + 0.03, pad[0] + [o.front, o.hind][i]!.foot)), ...Array.from({ length: 60 }, (_, i) => w(i / 60) * 1.2 + 0.03), ...extra.map((e) => e.c[0] + e.r)) + 2 * cell;
      // Entro quanto spazio dal tronco la pelle comincia a seguire la zampa.
      const room = J.map(({ pad }, i) => min(0.055, 0.6 * max(0.01, trunkAll(pad[0] - 0.3 * [o.front, o.hind][i]!.foot, pad[1], pad[2]))));
      cover(b, field, cell, Y, Z, wide, (p, n) => {
        const [x, py, z] = [abs(p[0]), p[1], p[2]], t = clamp(z + 0.5, 0.001, 0.999), i = z < mid ? 0 : 1, { hip, knee, ankle } = J[i]!, far = trunkAll(x, py, z); let near = 1; for (const e of legs[i]!) near = min(near, e.d(x, py, z));
        // Quanto il punto è zampa, e quanto ne segue il piede: la spalla quasi niente, il piede del tutto.
        const leg = smooth(-0.014, 0.026, far - near), on1 = (a: V3, c: V3) => { const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], u = clamp(((x - a[0]) * v[0]! + (py - a[1]) * v[1]! + (z - a[2]) * v[2]!) / (v[0]! ** 2 + v[1]! ** 2 + v[2]! ** 2)); return [u, Math.hypot(x - a[0] - u * v[0]!, py - a[1] - u * v[1]!, z - a[2] - u * v[2]!)] as const; }, [u0, d0] = on1(hip, knee), [u1, d1] = on1(knee, ankle), r = 1.2 * [o.front, o.hind][i]!.thick[1], a0 = (d0 + r) ** -2, a1 = (d1 + r) ** -2, down = clamp((hip[1] - py) / (hip[1] - ankle[1])), free = smooth(0, room[i]!, far);
        // Il passaggio è graduale ovunque: se due punti vicini seguissero il piede in modo diverso, a ogni passo la pelle si ripiegherebbe su sé stessa.
        const m = free * mix(clamp(0.55 * down + 0.45 * ((a0 * 0.5 * u0 + a1 * (0.5 + 0.5 * u1)) / (a0 + a1))), 1, smooth(0.8, 1, down)), q = (py - y1(t)) / h1(t), a = x / w1(t);
        return { uv: [abs(n[0]), abs(n[2])], rig: [0, m, q / max(1e-4, Math.hypot(a, q)), leg] };
      });
      // Da qui in poi `on` è sulla pelle finita, muscoli compresi.
      const skin = on((a, c, t) => { const g = (r: number) => field(a * r, y(t) + c * r, t - 0.5); let r = 0.1; while (r < 2.5 && g(r) < 0) r += 0.04; let lo = r - 0.04, hi = r; for (let i = 0; i < 12; i++) { const r = (lo + hi) / 2; if (g(r) < 0) lo = r; else hi = r; } return lo; });
      const [et, ey, er] = o.eye;
      for (const s of [-1, 1] as const) {
        const e = skin(et, ey, s, 0.965); b.ball(e, [er * 0.62, er, er], [2, 0, s, 0], 12);
        // Palpebre: un arco di pelle sopra l'occhio e uno, più sottile, sotto.
        for (const k of [1, -1]) b.tube(10, 6, (t) => { const g = mix(-1.35, 1.35, t); return [e[0] + s * er * 0.34, e[1] + k * er * (k > 0 ? 0.95 : 0.8) * cos(g), e[2] + er * 1.15 * sin(g)]; }, (t) => er * (k > 0 ? 0.42 : 0.28) * sqrt(sin(mix(0.06, 0.94, t) * PI)), [6, 0, s, 0]);
        // Gli artigli escono dalla punta delle dita.
        for (const l of [o.front, o.hind]) for (const { a, e, tip: c } of digits(l)) { const r = at(e, a, 0.16); b.spine([s * r[0], l.foot * 0.1, r[2]], [s * c[0], c[1], c[2]], l.foot * 0.07, [3, 1, s, 0], [0, l.foot * 0.05, 0], 5, 6); }
      }
      o.more?.(b, { cell, w, h, y, on: skin });
    },
    deform: /* glsl */ `vec3 deform(vec3 p){ bool hide=rig.x<.5; float ph=iVar.z, a=ph*6.2832, go=smoothstep(.14,.4,iVar.w), z=p.z, m=hide||(rig.x>2.5&&rig.x<3.5)?rig.y:0., leg=hide?rig.w:m, hang=1.-m;
  if(rig.x<4.5||rig.x>5.5){ // Il capo: da fermo si abbassa e si guarda attorno, in cammino accompagna il passo.
    float k=smoothstep(${f(nt - 0.5 + 0.06)},${f(nt - 0.5 - 0.06)},p.z)*(1.-leg), idle=1.-go, n=sin(uTime*.21+iVar.y*41.)+.5*sin(uTime*.53+iVar.y*17.), th=k*(idle*${f(nod)}*smoothstep(-.25,.55,n)+go*.035*sin(2.*a)), ps=k*(idle*.3*sin(uTime*.33+iVar.y*23.)*smoothstep(.3,-.3,n)+.1*iVar.x);
    vec3 d=p-vec3(0.,${f(y(nt))},${f(nt - 0.5)}); d.yz=vec2(d.y*cos(th)+d.z*sin(th),d.z*cos(th)-d.y*sin(th)); d.xz=vec2(d.x*cos(ps)+d.z*sin(ps),d.z*cos(ps)-d.x*sin(ps)); p=d+vec3(0.,${f(y(nt))},${f(nt - 0.5)}); }
  if(m>0.||leg>0.){ // In appoggio il piede arretra quanto il corpo avanza, anche in curva, e quindi sta fermo a terra; poi si stacca e torna avanti. Chi si ferma tiene le zampe dove sono e posa quella alzata.
    bool front=z<${f(mid)}; float u=fract(ph+(front?.25:0.)+(p.x>0.?.5:0.)), k=max(0.,(u-.64)/.36), fore=k>0.?.5-k*k*(3.-2.*k):u/.64-.5; z=mix(z,front?${f(hips[0]!)}:${f(hips[1]!)},leg);
    p.z+=m*fore*${f(0.64 / o.beat)}*(1.-iVar.x*p.x); p.y+=go*sin(3.1416*k)*${f(o.lift)}*m; p.z-=go*sin(3.1416*k)*${f(o.lift * 0.9)}*4.*m*(1.-m); }
  float tail=smoothstep(${f(o.hind.at - 0.5)},.5,z); p.x+=hang*(go*${f(o.sway)}*sin(a-z*5.5)*(.5+2.2*tail)+tail*tail*.03*sin(uTime*.7+iVar.y*30.)*(1.-go));
  p.y+=hang*(go*.0045*sin(2.*a+1.)+go*p.x*.05*sin(a)); if(hide) p.x*=1.+(1.-leg)*.014*sin(uTime*1.3+iVar.y*50.)*smoothstep(.22,.05,abs(z-${f(mid)})); ${BEND} return p; }`,
    surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ bool hide=vRig.x<.5; vec3 P=vL*vSize; float t=vRig.x>4.5&&vRig.x<5.5?vRig.y:vL.z+.5, d=hide?vRig.z:.45, leg=hide?vRig.w:0., m=hide?vRig.y:0., y=P.y, n=vnoise(vL.zy*19.+vVar.y*40.), n2=vnoise(vL.zx*61.+vL.y*40.); s.rough=.64; s.f0=.038; if(hide) s.ao=sat(-vRig.x); vec3 back, belly, dust; float h=0.; ${o.tone}
  if(vRig.x>1.5&&vRig.x<2.5){ s.alb=vec3(.02,.013,.008); s.rough=.06; s.f0=.06; return; }
  if(vRig.x>2.5&&vRig.x<3.5){ s.alb=mix(vec3(.085,.07,.055),vec3(.2,.17,.13),vnoise(vL.xz*90.))*(.75+.3*n2); s.rough=.42; s.ao=.85; return; }
  if(vRig.x>3.5&&vRig.x<4.5){ s.alb=mix(vec3(.5,.42,.28),vec3(.62,.56,.44),vT.x)*(.82+.25*n2); s.rough=.24; s.f0=.05; return; }
  vec3 c=mix(mix(belly,back,smoothstep(-.75,.05,d+.25*(n-.5))),mix(back,belly,.16),leg); c*=.72+.56*n; c*=.86+.28*n2;
  // Maglie della pelle, solo da dove si possono vedere, proiettate lungo gli assi del corpo: così non hanno cuciture.
  vec3 bw=hide?vec3(vT.x,sqrt(max(0.,1.-dot(vT,vT))),vT.y):vec3(.3,1.,.3); bw=max(pow(bw,vec3(3.))-.07,0.); bw/=bw.x+bw.y+bw.z;
  float px=length(fwidth(P))/${f(o.grain[0])}, lod=smoothstep(.55,.16,px); if(lod>0.){ float pl=0., id=0.; for(int i=0;i<3;i++){ if(bw[i]<=0.) continue; vec2 g=(i==0?P.zy:i==1?P.zx:P.xy)/${f(o.grain[0])}+float(i)*7.3; vec3 v=voro(g,1.); pl+=bw[i]*smoothstep(.0,.2,v.x); id+=bw[i]*v.y; } h+=lod*${f(o.grain[1])}*pl; c*=mix(1.,.8+.2*pl+.16*(id-.5),lod); s.ao*=mix(1.,.86+.14*pl,lod); }
  float ru=vnoise3(P*62.)*.6+vnoise3(P*170.)*.4; h+=.0016*ru; c*=.86+.28*ru;
  // Pieghe di traverso al collo e alle giunture.
  float fold=vnoise3(P*mix(vec3(11.,11.,64.),vec3(11.,64.,11.),leg)+2.*n), crease=mix(smoothstep(.05,.0,abs(t-${f(nt + 0.02)})),smoothstep(.13,.02,abs(m-.44))+.25*smoothstep(.75,.95,m),leg); h+=.003*fold*crease; c*=1.-.24*crease*(1.-fold);
  ${o.skin}
  if(hide&&leg<.5){ float ln=d-mix(${f(o.mouth[1])},${f(o.mouth[2])},t/${f(o.mouth[0])})-.05*sin(t/${f(o.mouth[0])}*7.), cut=smoothstep(.055,.012,abs(ln))*smoothstep(${f(o.mouth[0])},${f(o.mouth[0] * 0.86)},t); c=mix(c,vec3(.035,.018,.014),cut*.92); h-=.004*cut;
    float nose=smoothstep(.0065,.003,length(vec2(vL.z+.4865,(d-.42)*.022))); c=mix(c,vec3(.02,.012,.01),nose); }
  // Polvere e fango fin dove arrivano i passi.
  float low=smoothstep(.5,.0,y+.35*(n-.5))*mix(.3,.55,leg); c=mix(c,dust*(.7+.5*n2),low); s.ao*=mix(.6,1.,smoothstep(.0,.16*vSize,y));
  float near=smoothstep(7.+3.*vSize,1.5,dist); s.n=bump(s.n,h/vSize,near); s.alb=c; }`,
  };
};
