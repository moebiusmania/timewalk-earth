import { abs, BEND, type Build, clamp, cos, min, mix, PI, sin, smooth, sqrt, type Anatomy, type V3 } from '../anatomy';

/**
 * Il costruttore dei grandi quadrupedi, comune a tutte le epoche. Il suolo sta a quota 0.
 * Parti: 0 corpo, 2 occhi, 3 corno (artigli, becco), 4 denti e zanne, 5 vela, 6 rilievi di pelle, 7 zampe.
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
  more?(b: Build, o: Shape): void;
  /** GLSL: `back`, `belly` e `dust`, i colori; poi `c` può essere ridipinto, `h` è il rilievo in metri. */
  tone: string; skin: string;
  /** Maglia della pelle in metri, e quanto sporge. */
  grain: readonly [cell: number, relief: number];
}
export type Shape = { w(t: number): number; h(t: number): number; y(t: number): number; /** Un punto sulla superficie: posto lungo il corpo, altezza sul fianco −1…1, lato. */ on(t: number, up: number, side: number, out?: number): V3 };

const f = (x: number) => (x < 0 ? `(${x.toFixed(4)})` : x.toFixed(4));

export const quadrupede = (o: Beast): Anatomy => {
  const W = line(o.wide), H = line(o.high), y = line(o.axis), sq = o.square ?? 2.2, box = (a: number) => (abs(cos(a)) ** sq + abs(sin(a)) ** sq) ** (-1 / sq), tip = (t: number) => sqrt(clamp(t / 0.014)) * sqrt(clamp((1 - t) / 0.004)), w = (t: number) => W(t) * tip(t), h = (t: number) => H(t) * tip(t);
  const on = (t: number, up: number, side: number, out = 1): V3 => { const a = Math.asin(up), k = box(a) * out; return [side * cos(a) * k * w(t), y(t) + up * k * h(t), t - 0.5]; };
  const [nt, nod] = o.neck, hips = [o.front, o.hind].map((l) => l.at - 0.5);
  const limb = (b: Build, l: Leg, s: number, i: number) => {
    const z = l.at - 0.5, hip: V3 = [l.hip[0], l.hip[1], z], knee: V3 = [l.knee[0], l.knee[1], z + l.knee[2]], ankle: V3 = [l.ankle[0], l.ankle[1], z + l.ankle[2]], [r0, r1, r2] = l.thick;
    // Una curva sola per le tre giunture: se piegasse di colpo, un arto grosso si ripiegherebbe su sé stesso. `m` dice quanto ogni punto segue il piede.
    const at = (t: number): V3 => { const up = t < 0.52, x = up ? t / 0.52 : (t - 0.52) / 0.48, e = x * x * (3 - 2 * x), g = x * (1 - x) * (1 - x), k = x * x * (1 - x), c = [0, 1, 2].map((n) => { const A = up ? hip[n]! : knee[n]!, B = up ? knee[n]! : ankle[n]!, bend = (ankle[n]! - hip[n]!) / 2; return mix(A, B, e) + (up ? B - A : bend) * g - (up ? bend : B - A) * k; }); return [s * c[0]!, c[1]!, c[2]!]; };
    const m = (t: number, py: number) => clamp(0.55 * clamp((hip[1] - py) / (hip[1] - ankle[1])) + 0.45 * t);
    b.tube(26, 18, at, (t) => { const r = t < 0.52 ? mix(r0, r1, smooth(0, 0.52, t)) : mix(r1, r2, smooth(0.52, 0.86, t)); const end = 1 - 0.4 * smooth(0.92, 1, t); return [r * end * (1 + 0.16 * sin(smooth(0.5, 0.8, t) * PI)) * (1 - 0.16 * smooth(0.1, 0.4, t)), r * end * (1 + 0.12 * sin(smooth(0.02, 0.46, t) * PI))]; }, (t) => [7, m(t, at(t)[1]), s, i], [0.1, 0.2, 1]);
    // La caviglia nasce dentro la zampa, così fra le due non si vede un orlo.
    const pad: V3 = [s * ankle[0], l.foot * 0.2, ankle[2] - l.foot * 0.2], shin = at(0.84);
    b.tube(10, 14, (t) => { const k = t * t * (3 - 2 * t); return [mix(shin[0], pad[0], k), mix(shin[1], pad[1] * 0.9, t), mix(shin[2], pad[2], k)]; }, (t) => r2 * mix(0.9, 1.2, t), (t) => [7, m(mix(0.84, 1, t), mix(shin[1], ankle[1], min(1, t * 1.4))), s, i], [0, 0.2, 1]);
    b.ball(pad, [l.foot * 0.43, l.foot * 0.21, l.foot * 0.5], [7, 1, s, i], 12);
    for (let k = 0; k < l.toes; k++) {
      const g = mix(-0.75, 0.85, l.toes > 1 ? k / (l.toes - 1) : 0.5), r = l.foot * (0.56 - 0.1 * abs(g - 0.1)), a: V3 = [pad[0] + s * sin(g) * l.foot * 0.26, l.foot * 0.17, pad[2] - cos(g) * l.foot * 0.28], e: V3 = [a[0] + s * sin(g) * r, l.foot * 0.085, a[2] - cos(g) * r], c: V3 = [e[0] + s * sin(g) * l.claw, 0.001, e[2] - cos(g) * l.claw];
      b.tube(7, 8, (t) => [mix(a[0], e[0], t), mix(a[1], e[1], t) + l.foot * 0.05 * sin(t * PI), mix(a[2], e[2], t)], (t) => l.foot * 0.115 * (1 - 0.25 * t) * sqrt(clamp((1.04 - t) / 0.15)), [7, 1, s, i]);
      b.spine([mix(e[0], a[0], 0.18), l.foot * 0.1, mix(e[2], a[2], 0.18)], c, l.foot * 0.068, [3, 1, s, i], [0, l.foot * 0.05, 0], 5, 6);
    }
  };
  return {
    grounded: false, lods: [1, 0.55, 0.3],
    build(b) {
      // Anelli più fitti verso il muso, dove sta il disegno del cranio.
      const T = (u: number) => mix(u, u * u, 0.5);
      b.sheet(120, 40, (u, v) => { const t = T(u), a = v * 2 * PI, k = box(a); return [-cos(a) * k * w(t), y(t) + sin(a) * k * h(t), t - 0.5]; }, (u, v) => { const t = T(u), a = v * 2 * PI; return [0, t, (((a + 0.5 * PI) % (2 * PI)) - PI) * 0.5 * (w(t) + h(t)), 0]; });
      const [et, ey, er] = o.eye;
      for (const s of [-1, 1] as const) {
        const e = on(et, ey, s, 0.97); b.ball(e, [er * 0.62, er, er], [2, et, s, 0], 12);
        // Palpebre: un arco di pelle sopra l'occhio e uno, più sottile, sotto.
        for (const k of [1, -1]) b.tube(10, 6, (t) => { const g = mix(-1.35, 1.35, t); return [e[0] + s * er * 0.34, e[1] + k * er * (k > 0 ? 0.95 : 0.8) * cos(g), e[2] + er * 1.15 * sin(g)]; }, (t) => er * (k > 0 ? 0.42 : 0.28) * sqrt(sin(mix(0.06, 0.94, t) * PI)), [6, et, s, 0]);
        for (const [i, l] of [o.front, o.hind].entries()) limb(b, l, s, i);
      }
      o.more?.(b, { w, h, y, on });
    },
    deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z, a=ph*6.2832, go=smoothstep(.14,.4,iVar.w), z=p.z; bool leg=rig.x>6.5||(rig.x>2.5&&rig.x<3.5&&rig.y>.99); float m=leg?rig.y:0., hang=1.-m;
  if(leg){ // In appoggio il piede arretra quanto il corpo avanza, anche in curva, e quindi sta fermo a terra; poi si stacca e torna avanti. Chi si ferma tiene le zampe dove sono e posa quella alzata.
    float u=fract(ph+(rig.w<.5?.25:0.)+(rig.z>0.?.5:0.)), k=max(0.,(u-.64)/.36), fore=k>0.?.5-k*k*(3.-2.*k):u/.64-.5; z=rig.w<.5?${f(hips[0]!)}:${f(hips[1]!)};
    p.z+=m*fore*${f(0.64 / o.beat)}*(1.-iVar.x*p.x); p.y+=go*sin(3.1416*k)*${f(o.lift)}*m; p.z-=go*sin(3.1416*k)*${f(o.lift * 0.9)}*4.*m*(1.-m); }
  else if(rig.x<4.5||rig.x>5.5){ // Il capo: da fermo si abbassa e si guarda attorno, in cammino accompagna il passo.
    float k=smoothstep(${f(nt - 0.5 + 0.06)},${f(nt - 0.5 - 0.06)},p.z), idle=1.-go, n=sin(uTime*.21+iVar.y*41.)+.5*sin(uTime*.53+iVar.y*17.), th=k*(idle*${f(nod)}*smoothstep(-.25,.55,n)+go*.035*sin(2.*a)), ps=k*(idle*.3*sin(uTime*.33+iVar.y*23.)*smoothstep(.3,-.3,n)+.1*iVar.x);
    vec3 d=p-vec3(0.,${f(y(nt))},${f(nt - 0.5)}); d.yz=vec2(d.y*cos(th)+d.z*sin(th),d.z*cos(th)-d.y*sin(th)); d.xz=vec2(d.x*cos(ps)+d.z*sin(ps),d.z*cos(ps)-d.x*sin(ps)); p=d+vec3(0.,${f(y(nt))},${f(nt - 0.5)}); }
  float tail=smoothstep(${f(o.hind.at - 0.5)},.5,z); p.x+=hang*(go*${f(o.sway)}*sin(a-z*5.5)*(.5+2.2*tail)+tail*tail*.03*sin(uTime*.7+iVar.y*30.)*(1.-go));
  p.y+=hang*(go*.0045*sin(2.*a+1.)+go*p.x*.05*sin(a)); if(rig.x<.5) p.x*=1.+.014*sin(uTime*1.3+iVar.y*50.)*smoothstep(.22,.05,abs(z-${f((hips[0]! + hips[1]!) / 2)})); ${BEND} return p; }`,
    surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, d=sin(vT.y*6.2832), y=vL.y*vSize, n=vnoise(vL.zy*19.+vVar.y*40.), n2=vnoise(vL.zx*61.+vL.y*40.); bool leg=vRig.x>6.5; vec2 q=(leg?vec2(vT.x*.2,vT.y*.17)+vRig.zw*3.:vec2(vL.z,vRig.z))*vSize; s.rough=.64; s.f0=.038; vec3 back, belly, dust; float h=0.; ${o.tone}
  if(vRig.x>1.5&&vRig.x<2.5){ s.alb=vec3(.02,.013,.008); s.rough=.06; s.f0=.06; return; }
  if(vRig.x>2.5&&vRig.x<3.5){ s.alb=mix(vec3(.085,.07,.055),vec3(.2,.17,.13),vnoise(vL.xz*90.))*(.75+.3*n2); s.rough=.42; s.ao=.85; return; }
  if(vRig.x>3.5&&vRig.x<4.5){ s.alb=mix(vec3(.5,.42,.28),vec3(.62,.56,.44),vT.x)*(.82+.25*n2); s.rough=.24; s.f0=.05; return; }
  vec3 c=leg?mix(back,belly,.16):mix(belly,back,smoothstep(-.75,.05,d+.25*(n-.5))); c*=.72+.56*n; c*=.86+.28*n2;
  // Maglie della pelle, solo da dove si possono vedere.
  float px=length(fwidth(q))/${f(o.grain[0])}, lod=smoothstep(.55,.16,px); if(lod>0.){ vec2 g=q/${f(o.grain[0])}; vec3 v=voro(g,1.); float pl=smoothstep(.0,.2,v.x); h+=lod*${f(o.grain[1])}*pl; c*=mix(1.,.8+.2*pl+.16*(v.y-.5),lod); s.ao*=mix(1.,.86+.14*pl,lod); }
  float ru=vnoise(vec2(q.x*34.+3.*n,q.y*88.))*.6+vnoise(q*170.)*.4; h+=.0016*ru; c*=.86+.28*ru;
  // Pieghe di traverso al collo e alle giunture.
  float fold=vnoise(vec2(q.x*64.+2.*n,q.y*11.)), crease=leg?smoothstep(.16,.02,abs(t-.45))+.25*smoothstep(.75,.95,t):smoothstep(.05,.0,abs(t-${f(nt + 0.02)})); h+=.004*fold*crease; c*=1.-.3*crease*(1.-fold);
  ${o.skin}
  if(vRig.x<.5){ float ln=d-mix(${f(o.mouth[1])},${f(o.mouth[2])},t/${f(o.mouth[0])})-.05*sin(t/${f(o.mouth[0])}*7.), cut=smoothstep(.055,.012,abs(ln))*smoothstep(${f(o.mouth[0])},${f(o.mouth[0] * 0.86)},t); c=mix(c,vec3(.035,.018,.014),cut*.92); h-=.004*cut;
    float nose=smoothstep(.0065,.003,length(vec2(vL.z+.4865,(d-.42)*.022))); c=mix(c,vec3(.02,.012,.01),nose); s.ao*=mix(.5,1.,smoothstep(-.95,-.1,d)); }
  // Polvere e fango fin dove arrivano i passi.
  float low=smoothstep(.5,.0,y+.35*(n-.5))*(leg?.75:.3); c=mix(c,dust*(.7+.5*n2),low); s.ao*=mix(.6,1.,smoothstep(.0,.16*vSize,y));
  float near=smoothstep(7.+3.*vSize,1.5,dist); s.n=bump(s.n,h/vSize,near); s.alb=c; }`,
  };
};
