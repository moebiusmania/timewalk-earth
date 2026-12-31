import { abs, BEND, type Build, clamp, cos, curve, exp, max, mix, sin, smooth, sqrt, type Anatomy, type V3 } from '../anatomy';

/** Il costruttore dei pesci con le mascelle, comune a tutte le epoche. Parti: 0 corpo, 1 pinne, 2 occhi, 3 spine, 4 denti, 5 bocca, 6 lobi e bracci, 7 zampe. */

/** Una pinna: z d'attacco, dove sta, corda alla base, altezza, quanto è inclinata all'indietro, lunghezza della spina che la regge, quanta parte è un lobo di carne e ossa. */
export type Fin = [z: number, on: 'su' | 'giu' | 'petto' | 'ventre', base: number, tall: number, back: number, spine: number, lobe?: number];
export interface Fish {
  /** Semilarghezza e semialtezza dal muso al peduncolo; `low` è quanto scende il ventre rispetto al dorso. */
  wide: readonly number[]; high: readonly number[]; low: number;
  /** Fine del corpo; di qui parte la coda, lobo sopra e sotto. */
  end: number; /** `mid`: terzo lobo, al centro, sull'asse del corpo; `broad` quanto è largo. */ tail: [up: number, down: number, tall: number, mid?: number, broad?: number];
  eye: [t: number, height: number, r: number]; fins: readonly Fin[]; thick: number;
  /** Quanto resta del ventre sotto il capo, dove una mandibola è costruita a parte. */
  chin?: number;
  /** Sezione del corpo: 2 ellisse, di più una scatola. */
  square?: number;
  /** Dove comincia a flettersi, 0–1: una corazza resta rigida. */
  stiff?: number;
  /** Quanto il corpo sta sopra il punto d'appoggio, per chi ha le zampe. */
  lift?: number;
  more?(b: Build, o: Profile): void; skin: string; tone: string;
}
export interface Profile { /** Palato, dove la mandibola è costruita a parte. */ roof(t: number): number; z(t: number): number; w(t: number): number; h(t: number): number; y(t: number): number }
export const pesce = (o: Fish): Anatomy => ({
  grounded: false, lods: [1, 0.55, 0.3],
  build(b) {
    const sq = o.square ?? 2, box = (a: number) => (sq === 2 ? 1 : (abs(cos(a)) ** sq + abs(sin(a)) ** sq) ** (-1 / sq)), L = o.end + 0.5, at = (z: number) => clamp((z + 0.5) / L), w = (t: number) => curve(o.wide, t) * sqrt(clamp(t / 0.03 + 0.04)), h = (t: number) => curve(o.high, t) * sqrt(clamp(t / 0.03 + 0.04)), y = (t: number) => 0.03 * smooth(0.72, 1, t);
    b.tube(64, 30, (t) => [0, y(t), -0.5 + t * L], (t, a) => { const k = box(a); return [w(t) * k, h(t) * k * (sin(a) < 0 ? o.low * (o.chin ? mix(o.chin, 1, smooth(0.2, 0.25, t)) : 1) : 1)]; }, (t) => [0, t, 0, 0]);
    const [up, down, tall, mid = 0, broad = 0.17] = o.tail, peak = curve(o.high, 1);
    // Coda col lobo superiore più lungo, retto dalla fine del corpo che piega in su.
    b.sheet(14, 22, (u, v) => { const c = v * 2 - 1, k = abs(c), l = mix(0.045, c > 0 ? up : down, k ** 1.25) + mid * exp(-((c / broad) ** 2)); return [0, y(1) + c * mix(peak * 0.95, tall * (c > 0 ? 1 : 0.86), u ** 0.85) + (c > 0 ? 0.02 * u : 0), o.end - 0.012 + u * l]; }, (u, v) => [1, u, v * 9, 0]);
    for (const [z0, on, base, high, back, spine, lobe = 0] of o.fins) {
      const pair = on === 'petto' || on === 'ventre', sg = on === 'su' ? 1 : -1;
      for (const s of pair ? ([-1, 1] as const) : ([0] as const)) {
        const foot = (z: number): V3 => { const t = at(z); return pair ? [s * w(t) * (on === 'petto' ? 0.86 : 0.55), y(t) - h(t) * o.low * (on === 'petto' ? 0.5 : 0.82), z] : [0, y(t) + sg * h(t) * (sg > 0 ? 1 : o.low) * 0.93, z]; };
        const out: V3 = pair ? (on === 'petto' ? [s * 0.82, -0.42, 0] : [s * 0.55, -0.7, 0]) : [0, sg, 0];
        b.sheet(12, 12, (u, v) => { const c = base * (1 - 0.62 * u ** 1.3), p = foot(z0 + v * base), l = u * high * (1 - 0.3 * v * v * u); return [p[0] + out[0] * l, p[1] + out[1] * l - (pair ? 0.12 * u * u * high : 0), z0 + v * c + u * back]; }, (u, v) => [1, u, v * 5, s]);
        // Il lobo segue la pinna e si assottiglia fra i raggi.
        if (lobe) { const p = foot(z0 + 0.5 * base), l = lobe * high; b.tube(12, 10, (t) => [p[0] + out[0] * l * (t * 1.08 - 0.08), p[1] + out[1] * l * (t * 1.08 - 0.08) - (pair ? 0.12 * (lobe * t) ** 2 * high : 0), p[2] + back * lobe * t - 0.12 * base * t], (t) => { const r = 0.46 * base * (1 - t ** 2.2 * 0.86) * (1 - 0.18 * t); return [r, 0.4 * r]; }, (t) => [6, t * lobe, 2.5, s], pair ? [0.2 * s, 1, 0] : [1, 0, 0]); }
        if (spine) { const p = foot(z0), n = Math.hypot(high, back); b.spine([p[0], p[1], p[2] - 0.004], [p[0] + (out[0] * high * spine) / n, p[1] + (out[1] * high * spine) / n, p[2] + (back * spine) / n], o.thick, [3, 0.5, s, 0], [0, 0, -0.006], 10, 7); }
      }
    }
    const [et, ey, er] = o.eye;
    for (const s of [-1, 1]) b.ball([s * w(et) * sqrt(1 - ey * ey) * 0.93, y(et) + h(et) * ey, -0.5 + et * L], [er * 0.6, er, er], [2, 0, s, 0], 12);
    o.more?.(b, { z: (t) => -0.5 + t * L, w, h, y, roof: (t) => y(t) - (o.chin ?? 1) * o.low * h(t) });
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float t=p.z+.5, k=smoothstep(${(o.stiff ?? 0.3).toFixed(2)},1.1,t); if((rig.x>.5&&rig.x<1.5||rig.x>5.5&&rig.x<6.5)&&rig.w!=0.){ p.y+=rig.y*.022*sin(uTime*2.4+rig.w+iVar.y*30.); p.z+=rig.y*.012*sin(uTime*1.7+iVar.y*20.); }
  if(rig.x>6.5){ // Zampe: le diagonali si muovono insieme, il corpo oscilla con il passo.
    float a=iVar.z*6.2832+(rig.z*(rig.w<.5?1.:-1.)>0.?0.:3.1416), m=rig.y*rig.y*smoothstep(0.,.5,iVar.w); p.z+=m*.075*sin(a); p.y+=m*.045*max(0.,cos(a)); }
  p.y+=${(o.lift ?? 0).toFixed(3)}; p.x+=iVar.w*(.12*k*sin(iVar.z*6.2832-t*4.6)-.009*sin(iVar.z*6.2832)); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, d=sin(vT.y*6.2832), near=smoothstep(14.*vSize,2.2*vSize,dist), n=vnoise(vL.zy*30.+vVar.y*40.); s.rough=.34; s.f0=.055; s.sss=vec3(0); ${o.tone} vec3 c=mix(belly,back,smoothstep(-.55,.35,d));
  if(vRig.x<.5){ ${o.skin} }
  else if(vRig.x<1.5){ c=mix(back*1.25,belly*.62,.35)*(.6+.55*smoothstep(.25,.8,abs(sin(vRig.z*11.)))); c*=1.-.25*smoothstep(.75,1.,t); thin=.7; s.sss=c*.4; }
  else if(vRig.x<2.5){ c=vec3(.012); s.rough=.07; s.f0=.06; }
  else if(vRig.x<3.5){ c=mix(mix(back,vec3(.5,.43,.28),.75),back*.4,smoothstep(.35,1.,vT.x))*(.72+.4*step(.5,fract(vT.y*7.))); s.rough=.28; }
  else if(vRig.x<4.5){ c=vec3(.52,.47,.36); s.rough=.2; } else if(vRig.x<5.5){ c=vec3(.13,.045,.035)*(.7+.5*n); s.rough=.3; }
  else { c=mix(belly*.8,back,.72)*(.65+.6*n); vec2 lq=vec2(vT.y*11.,vT.x*13.); lq.x+=.5*floor(lq.y); c*=mix(1.,.6+.45*smoothstep(.5,.3,length(fract(lq)-.5)),near*.8); }
  s.alb=c; }`,
});
/** Scaglie a rombo in file oblique: `f` file lungo il corpo, `g` attorno. */
export const RHOMBS = (f: string, g: string) => `vec2 k=vec2(t*${f}+vT.y*${g},t*${f}-vT.y*${g}), kf=abs(fract(k)-.5); float seam=smoothstep(.5,.4,max(kf.x,kf.y));`;
/** Apertura branchiale e taglio della bocca, segnati sul fianco del capo. */
export const FACE = (gill: string, mouth: string) => `float gl=t-(${gill}-.035*(d-.1)*(d-.1)); c=mix(c,back*.25,smoothstep(.009,.0,abs(gl))*smoothstep(-.8,-.5,d)*smoothstep(.75,.5,d)); c=mix(c,vec3(.04,.02,.016),smoothstep(.06,.02,abs(d+.3+t*1.5))*smoothstep(${mouth},${mouth}-.02,t));`;

/** Scaglie tonde embricate: `f` file lungo il corpo, `g` attorno. */
export const ROUNDS = (f: string, g: string) => `vec2 rq=vec2(vT.y*${g},t*${f}); rq.x+=.5*floor(rq.y); vec2 rm=fract(rq)-vec2(.5,.2); float re=length(rm*vec2(1.,.82)), seam=mix(1.,smoothstep(.0,.13,abs(re-.56)),step(.0,rm.y)); float ray=.5+.5*sin(atan(rm.x,rm.y+.3)*26.);`;

type Jaw = { /** Dal muso a dove si articola, lungo il corpo. */ to: number; /** Quanto è aperta alla punta. */ open: number };
/** Mandibola a parte, con l'interno della bocca; restituisce il bordo su cui stanno i denti. */
export function jaw(b: Build, o: Profile, { to, open }: Jaw) {
  const T = (u: number) => mix(0.016, to, u), gap = (u: number) => open * (1 - u) ** 0.9, edge = (u: number) => o.roof(T(u)) - gap(u) - 0.002;
  b.sheet(26, 22, (u, v) => { const t = T(u), c = v * 2 - 1; return [c * o.w(t) * 0.965, edge(u) - 0.68 * o.h(t) * sqrt(max(0, 1 - c * c)), o.z(t)]; }, (u, v) => [0, T(u), v * 2 - 1, 2]);
  b.sheet(16, 10, (u, v) => { const t = T(u), c = v * 2 - 1; return [c * o.w(t) * 0.955, edge(u) - 0.014 * (1 - c * c) * smooth(0, 0.2, u), o.z(t)]; }, [5, 0, 0, 0]);
  return { T, edge };
}
/** Denti a cono sui due bordi della bocca; ogni terzo è una zanna. */
export function fangs(b: Build, o: Profile, { T, edge }: { T(u: number): number; edge(u: number): number }, n: number, len: number) {
  for (const s of [-1, 1] as const) for (let i = 0; i < n; i++) {
    const u = 0.03 + (0.82 * i) / (n - 1), t = T(u), x = s * o.w(t), z = o.z(t), l = len * (i % 3 === 1 ? 1.9 : 0.8), r = 0.0022 + l * 0.17;
    b.spine([x * 0.93, edge(u) - 0.002, z], [x * 0.88, edge(u) + l, z + 0.002], r, [4, 0, s, 0], [0, 0, 0], 4, 5); b.spine([x * 0.8, o.roof(t) + 0.006, z + 0.006], [x * 0.8, o.roof(t) - l, z + 0.009], r, [4, 0, s, 0], [0, 0, 0], 4, 5);
  }
}
