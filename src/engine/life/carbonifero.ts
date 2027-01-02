import { abs, BEND, cos, cross, curve, exp, max, min, mix, PI, sin, smooth, sqrt, SWAY, unit, type Anatomy, type Build, type V3 } from '../anatomy';
import { WIND } from './devoniano';
import { pesce } from './pesci';

/** Foresta di carbone, radura e baia: Joggins in Nuova Scozia, Commentry in Francia, Mazon Creek nell'Illinois. */
const TAU = 2 * PI;

// ————— Foglie disegnate bucando un foglio

/**
 * Tre modi di stare insieme: a ciuffo come l'erba, a rametti fitti di aghi, a fronda di felce.
 * Quando il dettaglio scende sotto il pixel si dirada raddoppiando la misura, così la chioma non perde peso da lontano.
 */
export const LEAVES = /* glsl */ `
float coarse(float s, float w){ return s*exp2(max(0.,ceil(log2(w*2.6/s)))); }
bool blades(vec2 t, float n, float id, vec2 px){ n=max(1.,floor(n/max(1.,px.y*n*1.8))); float x=t.y*n, i=floor(x), l=.6+.4*hash12(vec2(i,id)), c=t.x/l; return c>1.||abs(x-i-.5)>.4*(1.-c*c*c)+.03; }
bool spray(vec2 t, vec2 px){ vec2 p=vec2(t.x*2.1,t.y-.5); float a=abs(p.y), w=max(px.x*2.1,px.y), odd=p.y<0.?.5:0., s=coarse(.17,w*.5), X=(p.x-a*.95)/s+odd, i=floor(X), f=abs(X-i-.5), u=clamp((i+.5-odd)*s/1.75,.001,.999); if(a<.014+w*.4&&p.x<1.9) return false;
  float o=.5*pow(sin(PI*pow(u,.55)),.55)*(.72+.36*hash12(vec2(i,odd*9.+3.))), tip=1.-a/o; if(tip<0.) return true; float env=min(1.,2.6*pow(tip,.5)); if(w>.022) return f>.36*env;
  return f>.05&&(f>.47*env||fract(a/.034-f*1.5)>.62); }
bool fern(vec2 t, float n, float asp, float k, vec2 px){ vec2 p=vec2(t.x*asp,t.y-.5); float a=abs(p.y), w=max(px.x*asp,px.y), s=asp/n, odd=p.y<0.?.5:0.; if(a<.007+w*.4) return false;
  float X=(p.x-a*.4)/s+odd, i=floor(X), f=X-i-.5, u=clamp((i+.5-odd)/n,.001,.999), o=.5*pow(sin(PI*pow(u,.62)),.62)*(.9+.2*hash12(vec2(i,odd*7.+1.))), tip=1.-a/o; if(tip<0.) return true; float env=min(1.,2.4*pow(tip,.55));
  if(w>s*.32) return false; if(w>s*.11) return abs(f)>.34*env; float h=abs(f)*2./(env*.95), c=abs(fract(a/(s*.4)-.3*h+(f<0.?.5:0.))-.5); return h>.1&&(h>1.||c>k*sqrt(1.-h*h*h)); }`;

/** Verde vivo o ingiallito, foglio per foglio; `vRig.w` li distingue. */
export const GREEN = /* glsl */ `void leaf(inout Surf s, vec3 a, vec3 b, float old){ float h=hash12(vec2(vRig.w,floor(vVar.y*99.))), n=vnoise(vT*vec2(50.,24.)+vRig.w); vec3 g=mix(a,b,.55*h+.45*vVar.y); g=mix(g,vec3(.17,.115,.04),smoothstep(1.-old,1.-.4*old,h)*.85); s.alb=g*(.68+.6*n); s.rough=.72; s.f0=.022; s.sss=g*3.; thin=.9; }`;

/** Corteccia vecchia, spaccata per il lungo in placche irregolari. `cols`: placche lungo la circonferenza. */
export const FURROW = /* glsl */ `vec3 furrow(inout Surf s, float dist, vec3 tint, float cols){ float y=vRig.y*vSize, x=vT.y*cols, near=smoothstep(22.,4.,dist); x+=.9*(vnoise(vec2(x*.7,y*1.1))-.5)+.35*(vnoise(vec2(x*2.3,y*4.))-.5); float i=floor(x), f=abs(fract(x)-.5)*2., br=fract(y*.9+hash12(vec2(i,3.))*7.+.3*vnoise(vec2(x*2.,y*3.))), gr=max(smoothstep(.62,.98,f),smoothstep(.07,.0,min(br,1.-br))*.7), lod=smoothstep(.6,.2,fwidth(vT.y)*cols);
  float fib=vnoise(vec2(x*7.,y*3.)), h=hash12(vec2(i,floor(y*.9+hash12(vec2(i,3.))*7.))); vec3 c=tint*mix(.82,(.72+.35*fib+.22*h)*(1.-.62*gr),lod); s.n=bump(s.n,((1.-gr)*.018+fib*.003)/vSize,near*lod); s.ao*=mix(1.,1.-.45*gr,lod); s.rough=.93; return c; }
vec3 gnarl(inout Surf s){ s.rough=.95; vec2 q=vT*vec2(5.,6.); return vec3(.082,.066,.047)*(.55+.55*vnoise(q)+.35*vnoise(q*4.3)); }`;

/**
 * Corteccia dei licopodi arborei: in basso si spacca in solchi, più su restano i cuscinetti delle foglie cadute, a rombi disposti a spirale.
 * `scales`: rombi lungo la circonferenza; `up`: metri a cui i solchi lasciano il posto ai rombi.
 */
const SCALES = FURROW + /* glsl */ `vec3 scales(inout Surf s, float dist, vec3 tint, float cols, float len, float up){ float y=vRig.y*vSize, near=smoothstep(26.,5.,dist), fine=smoothstep(9.,2.,dist), k=smoothstep(up*.55,up*1.25,y+1.4*(vnoise(vec2(vT.y*9.,y*.6))-.5));
  vec3 n0=s.n, low=furrow(s,dist,tint*.92,18.); vec3 n1=s.n; float ao=s.ao; s.n=n0; vec2 d=vec2(vT.y*cols+y/len,vT.y*cols-y/len), f=abs(fract(d)-.5), id=floor(d); float edge=.5-max(f.x,f.y), body=smoothstep(.0,.2,edge), scar=smoothstep(.16,.08,length((fract(d)-.5)*vec2(1.,1.)-vec2(.08,-.08))), h=hash12(id);
  float lod=smoothstep(.5,.2,max(fwidth(d.x),fwidth(d.y))); vec3 c=tint*mix(.86,(.52+.62*body)*(.86+.28*h)*(1.-.45*scar),lod)*(.8+.4*vnoise(vec2(vT.y*21.,y*3.)));
  s.n=normalize(mix(n1,bump(n0,(sqrt(body)*.013-scar*.004)/vSize,near*lod),k)); s.ao=mix(ao,mix(1.,mix(.55,1.,body),near*lod),k); return mix(low,c,k); }`;

/** Muschi e fango ai piedi dei tronchi, più scuro dove sta l'acqua. */
export const FOOT = /* glsl */ `void foot(inout Surf s){ float y=vRig.y*vSize; float ms=smoothstep(.5,.8,vnoise(vec2(vT.y*7.,y*.8)+vVar.y*9.)*.75+.42*exp(-y*.8)); s.alb=mix(s.alb,vec3(.05,.066,.02)*(.4+1.1*vnoise(vec2(vT.y*80.,y*19.))),ms*.62); s.ao*=mix(.5,1.,smoothstep(.0,.8,y)); float wet=smoothstep(.16,.0,vW.y); s.alb*=mix(1.,.45,wet); s.rough=mix(s.rough,.35,wet); }`;

// ————— Alberi

/** Stigmaria: quattro assi bassi che si biforcano, larghi più che profondi. */
function roots(b: Build, rnd: () => number, r: number, reach: number) {
  const g0 = rnd() * TAU;
  for (let i = 0; i < 4; i++) {
    const g = g0 + (i / 4) * TAU + 0.35 * (rnd() - 0.5), l = reach * (0.8 + 0.4 * rnd()), at = (t: number, k: number, off: number): V3 => { const e = r * 0.7 + l * t; return [cos(g) * e - sin(g) * k, 0.42 * r * (1 - t) ** 1.5 - 0.42 * r * t + off, sin(g) * e + cos(g) * k]; };
    b.tube(7, 8, (t) => at(t * 0.5, 0, 0), (t) => r * (0.62 - 0.2 * t), (t) => [0, 0.01 * t, 0, 1]);
    for (const s of [-1, 1]) b.tube(7, 7, (t) => at(0.46 + 0.54 * t, s * l * 0.3 * t ** 1.2, 0), (t) => r * (0.4 - 0.24 * t), [0, 0.008, 0, 1]);
  }
}

/** Il più alto: un palo senza rami per due terzi, poi una chioma che si divide sempre in due. */
const lepidodendro: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.16],
  build(b, rnd) {
    const far = b.q < 0.3, near = b.q > 0.8, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.05, lz = (rnd() - 0.5) * 0.05, top = 0.69 + 0.06 * rnd(), trunk = (t: number): V3 => [lx * t * t, t * top - 0.008, lz * t * t];
    b.tube(36, 24, trunk, (t, a) => mix(0.0168, 0.0098, t ** 0.8) * (1 + (0.75 + 0.45 * cos(a * 4 + ph)) * exp(-t / 0.018)), (t) => [0, t * top, 0, 0], [1, 0, 0.01]);
    if (!far) roots(b, rnd, 0.018, 0.075);
    let id = 0;
    /** Un ramo, i suoi rametti, e i due in cui finisce. */
    const fork = (p: V3, d: V3, l: number, r: number, level: number, turn: number) => {
      const me = id++, bow = 0.12 * l, end: V3 = [p[0] + d[0] * l, p[1] + d[1] * l + bow, p[2] + d[2] * l], at = (t: number): V3 => [mix(p[0], end[0], t), mix(p[1], end[1], t) - bow * (1 - t) * t, mix(p[2], end[2], t)], y = 0.2 * level, last = far ? 2 : 4;
      b.tube(far ? 6 : 5, far ? 12 : level < 2 ? 9 : 6, at, (t) => r * (1 - 0.3 * t), (t) => [1, min(1, y + 0.2 * t), 0, me], [0.3, 0.1, 1]);
      const side = unit(cross(d, [cos(turn), 0.2, sin(turn)])), n = unit(cross(side, d));
      if (level >= last - 1) for (let j = 0, m = far ? 2 : level === last ? 4 : 2; j < m; j++) {
        const t = (j + 0.7) / m, f = at(min(1, t)), a = (j % 2 ? 1 : -1) * (j === m - 1 && level === last ? 0.12 : 0.75) + 0.3 * (rnd() - 0.5), tilt = (rnd() - 0.5) * 1.4, fl = (far ? 0.105 : near ? 0.05 : 0.058) * (0.8 + 0.4 * rnd());
        const out = unit([d[0] * cos(a) + side[0] * sin(a), d[1] * cos(a) + side[1] * sin(a) + 0.12, d[2] * cos(a) + side[2] * sin(a)]), flat = unit(cross(out, [n[0] + side[0] * tilt, n[1] + side[1] * tilt, n[2] + side[2] * tilt])), fw = fl * (far ? 0.8 : 0.52), dip = 0.25 + 0.3 * rnd();
        b.sheet(far ? 12 : 4, far ? 12 : 2, (u, v) => { const w = (v - 0.5) * fw; return [f[0] + out[0] * fl * u + flat[0] * w, f[1] + out[1] * fl * u + flat[1] * w - dip * fl * u * u - 0.25 * abs(w), f[2] + out[2] * fl * u + flat[2] * w]; }, (u) => [2, min(1, y + 0.2 * t + 0.1 * u), 0, me * 4 + j]);
      }
      if (level === last) return;
      const open = 0.42 - 0.03 * level + 0.12 * rnd();
      for (const s of [-1, 1]) { const k = open * (s > 0 ? 1 : 0.8 + 0.35 * rnd()); fork(end, unit([d[0] * cos(k) + s * side[0] * sin(k), d[1] * cos(k) + s * side[1] * sin(k) + 0.1, d[2] * cos(k) + s * side[2] * sin(k)]), l * (0.76 + 0.1 * rnd()), r * 0.68, level + 1, turn + 1.35 + 0.5 * rnd()); }
    };
    fork(trunk(0.995), unit([lx, 1, lz]), far ? 0.085 : 0.07, 0.0097, 0, ph);
  },
  deform: WIND(1), hollow: LEAVES + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&spray(t,px); }`,
  surface: SCALES + FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x<1.5){ vec3 c=mix(vec3(.15,.122,.092),vec3(.125,.12,.094),vVar.y); if(vRig.x<.5){ s.alb=vRig.w>.5?gnarl(s):scales(s,dist,c,44.,.13,4.5); foot(s); } else { s.alb=mix(c,vec3(.11,.125,.05),vRig.y)*(.7+.5*vnoise(vT*vec2(30.,12.))); s.rough=.88; } return; }
  leaf(s,vec3(.045,.082,.02),vec3(.082,.115,.03),.12); s.ao=mix(.55,1.,vRig.y); }`,
};

/** Un ciuffo di foglie lunghe e strette attorno a un fusto: la chioma di Sigillaria e i licopodi giovani. */
function plume(b: Build, rnd: () => number, axis: (t: number) => V3, from: number, to: number, n: number, len: number, r: number, id0: number, stiff = 1) {
  const far = b.q < 0.3;
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n, c = axis(mix(from, to, k)), g = i * 2.39996 + 0.5 * rnd(), rise = mix(0.15, 1.25, k ** 1.6) * stiff + 0.25 * (rnd() - 0.5), l = len * (0.8 + 0.4 * rnd()), w = l * (far ? 0.6 : 0.34), droop = (0.95 - 0.45 * k) * (0.7 + 0.6 * rnd());
    b.sheet(far ? 18 : 7, far ? 12 : 3, (u, v) => { const q = (v - 0.5) * (0.35 + 0.95 * u), e = l * (u * cos(rise) + 0.12 * u * u), x = cos(g) * (r + e) - sin(g) * q * w, z = sin(g) * (r + e) + cos(g) * q * w; return [c[0] + x, c[1] + l * (u * sin(rise) - droop * u * u) - 0.5 * l * q * q, c[2] + z]; }, (u) => [2, 0.4 + 0.6 * u, 0, id0 + i]);
  }
}

/** Fusto a costole, spesso senza alcun ramo, e in cima un pennacchio di foglie lunghe fino a un metro. */
const sigillaria: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.2],
  build(b, rnd) {
    const far = b.q < 0.3, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.07, lz = (rnd() - 0.5) * 0.07, split = rnd() < 0.6, top = split ? 0.74 : 0.9, trunk = (t: number): V3 => [lx * t * t, t * top - 0.012, lz * t * t];
    b.tube(32, 26, trunk, (t, a) => mix(0.0265, 0.0195, t) * (1 + (0.7 + 0.4 * cos(a * 4 + ph)) * exp(-t / 0.022)), (t) => [0, t * top, 0, 0], [1, 0, 0.01]);
    if (!far) roots(b, rnd, 0.028, 0.1);
    const crown = (axis: (t: number) => V3, r: number, id: number) => { plume(b, rnd, axis, 0.45, 1, far ? 9 : b.q > 0.8 ? 46 : 26, far ? 0.11 : 0.085, r * 0.7, id);
      // Coni appesi sotto il pennacchio.
      if (b.q > 0.4) for (let i = 0; i < 7; i++) { const c = axis(0.3 + 0.12 * rnd()), g = rnd() * TAU, l = 0.016 + 0.006 * rnd(); b.tube(7, 6, (t) => [c[0] + cos(g) * (r + 0.011 * smooth(0, 0.5, t)), c[1] - l * 1.6 * t, c[2] + sin(g) * (r + 0.011 * smooth(0, 0.5, t))], (t) => 0.0032 * curve([0.2, 0.25, 0.9, 1, 0.8, 0.2], t), [3, 0.5, 0, i]); } };
    if (!split) { const c = trunk(1); crown((t) => [c[0] + lx * 0.2 * t, c[1] - 0.08 + 0.14 * t, c[2] + lz * 0.2 * t], 0.019, 0); b.tube(6, 16, (t) => [c[0], c[1] + 0.06 * t, c[2]], (t) => 0.0195 * (1 - 0.7 * t * t), (t) => [0, top + 0.06 * t, 0, 0], [1, 0, 0.01]); return; }
    const c = trunk(0.985), g = rnd() * TAU;
    for (const s of [-1, 1]) { const l = 0.17 * (0.85 + 0.3 * rnd()), at = (t: number): V3 => [c[0] + s * cos(g) * l * (0.55 * t - 0.12 * t * t), c[1] + l * (0.85 * t + 0.2 * t * t), c[2] + s * sin(g) * l * (0.55 * t - 0.12 * t * t)]; b.tube(12, 16, at, (t) => 0.0165 * (1 - 0.25 * t) * (1 - 0.6 * smooth(0.9, 1, t)), (t) => [0, top + 0.18 * t, 0, 0], [0.2, 0.1, 1]); crown(at, 0.013, s > 0 ? 100 : 0); }
  },
  deform: WIND(1.4), hollow: LEAVES + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&r.x<2.5&&blades(t,11.,r.w,px); }`,
  surface: FURROW + FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x>2.5){ s.alb=vec3(.19,.12,.05)*(.5+.7*step(.35,fract(vT.x*13.+.5*floor(vT.y*7.)))); s.rough=.8; return; } if(vRig.x>1.5){ leaf(s,vec3(.052,.088,.026),vec3(.098,.128,.036),.14); s.ao=mix(.45,1.,vRig.y); return; }
  // Costole verticali; su ognuna una fila di cicatrici esagonali, sfalsate da una costola all'altra.
  vec3 tint=mix(vec3(.142,.128,.098),vec3(.12,.122,.088),vVar.y); if(vRig.w>.5){ s.alb=gnarl(s); s.rough=.95; foot(s); return; } float y=vRig.y*vSize, near=smoothstep(24.,5.,dist), x=vT.y*34., i=floor(x), f=x-i-.5, up=smoothstep(1.2,3.2,y+vnoise(vec2(vT.y*8.,y))); float lod=smoothstep(.55,.2,fwidth(vT.y)*34.);
  float rib=sqrt(max(0.,1.-4.*f*f)), row=y/.075+.5*mod(i,2.), g=fract(row)-.5, sc=smoothstep(.36,.24,max(abs(f)*1.25,abs(g)*.9+abs(f)*.6)), pit=smoothstep(.1,.05,length(vec2(f,g*.8)));
  vec3 nb=bump(s.n,(rib*.011+sc*.003-pit*.003)/vSize,near*lod); float h=hash12(vec2(i,floor(row))); vec3 cu=tint*mix(.9,(.5+.6*rib)*(1.-.28*sc+.12*h)*(1.-.5*pit),lod)*(.78+.45*vnoise(vec2(vT.y*17.,y*2.))), lo=furrow(s,dist,tint*.9,22.); s.n=normalize(mix(s.n,nb,up)); s.alb=mix(lo,cu,up); s.ao=mix(s.ao,mix(1.,.55+.45*rib,near*lod),up); foot(s); }`,
};

/** Un licopodio arboreo da giovane: un palo coperto di foglie da cima a fondo, senza un ramo. */
const palo: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.28],
  build(b, rnd) {
    const far = b.q < 0.4, lx = (rnd() - 0.5) * 0.14, lz = (rnd() - 0.5) * 0.14, at = (t: number): V3 => [lx * t * t, t * 0.9 - 0.012, lz * t * t];
    b.tube(20, 12, at, (t) => 0.019 * (1 - 0.55 * t) * (1 + 0.9 * exp(-t / 0.02)) * (1 - 0.7 * smooth(0.95, 1, t)), (t) => [0, t * 0.9, 0, 0], [1, 0, 0.01]);
    plume(b, rnd, at, 0.3 + 0.12 * rnd(), 1, far ? 16 : b.q > 0.8 ? 64 : 34, far ? 0.17 : 0.14, 0.012, 0, 1);
  },
  deform: WIND(4), hollow: LEAVES + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&blades(t,7.,r.w,px); }`,
  surface: SCALES + FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x<1.5){ s.alb=scales(s,dist,vec3(.115,.115,.068),20.,.085,.2); foot(s); return; } leaf(s,vec3(.055,.098,.024),vec3(.105,.14,.036),.12); s.ao=mix(.45,1.,vRig.y); }`,
};

/** L'equiseto gigante: fusto a canne con nodi, e a ogni nodo un giro di rami con le foglie a stella. */
const calamite: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.22],
  build(b, rnd) {
    const far = b.q < 0.3, near = b.q > 0.8, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.16, lz = (rnd() - 0.5) * 0.16, at = (t: number): V3 => [lx * t * t, t * 0.985 - 0.012, lz * t * t], N = 17, node = (i: number) => (i / N) ** 0.92;
    b.tube(far ? 60 : N * 4, 14, at, (t) => { const x = t ** (1 / 0.92) * N, f = abs(x - Math.round(x)); return 0.0155 * (1 - t) ** 0.7 * (1 + 0.13 * exp(-((f / 0.07) ** 2))) * smooth(0, 0.03, t + 0.012) + 0.0012; }, (t) => [0, t, t ** (1 / 0.92) * N, 0], [1, 0, 0.01]);
    for (let i = far ? 5 : 4; i < N; i++) {
      const t0 = node(i), c = at(t0), n = far ? 4 : near ? 11 : 8, up = smooth(0.18, 1, t0), l = 0.235 * (1 - up) ** 0.55 * (0.45 + 0.55 * smooth(0.2, 0.42, t0)) + 0.04;
      for (let j = 0; j < n; j++) {
        const g = ph + (j / n) * TAU + i * 0.4 + 0.18 * rnd(), rise = mix(0.4, 1.1, up) + 0.16 * (rnd() - 0.5), ll = l * (0.85 + 0.3 * rnd()), w = far ? 0.1 : 0.043 + 0.05 * ll, tw = (rnd() - 0.5) * 0.8, ax: V3 = [-sin(g) * cos(tw), sin(tw), cos(g) * cos(tw)];
        b.sheet(far ? 14 : 6, far ? 10 : 2, (u, v) => { const h = 0.012 + ll * u * cos(rise), q = (v - 0.5) * w; return [c[0] + cos(g) * h + ax[0] * q, c[1] + ll * (u * sin(rise) + 0.28 * u * u - 0.32 * u * u * u) + ax[1] * q, c[2] + sin(g) * h + ax[2] * q]; }, (u) => [2, 0.3 + 0.7 * u, 0, i * 16 + j]);
      }
    }
  },
  deform: WIND(3),
  hollow: LEAVES + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ if(r.x<1.5) return false; vec2 p=vec2(t.x*4.2,t.y-.5); float a=abs(p.y), w=max(px.x*4.2,px.y), o=.46*(1.-.72*t.x*t.x); if(a<.025+w*.35) return false; if(w>.1) return a>o*.62;
    // Dal nodo partono i raggi della stella, piegati in avanti; quelli del nodo prima arrivano fin qui.
    for(int k=0;k<2;k++){ float x=mod(p.x,.34)+float(k)*.34; vec2 q=vec2(x,a); float l=length(q), g=atan(a,x)/.36; if(l<o&&abs(fract(g)-.5)*.36*l<(.017+w*.3)*(1.-.6*l/o)&&g<4.) return false; } return true; }`,
  surface: FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x>1.5){ leaf(s,vec3(.05,.092,.03),vec3(.092,.13,.034),.08); s.ao=mix(.5,1.,vRig.y); return; } float y=vRig.y*vSize, near=smoothstep(16.,3.,dist), j=fract(vRig.z+.5), nd=smoothstep(.07,.02,abs(j-.5)), x=vT.y*26.+13.*step(.5,fract(vRig.z*.5)), rib=.5+.5*cos(x*6.2832), lod=smoothstep(.5,.2,fwidth(vT.y)*26.);
    vec3 c=mix(vec3(.105,.125,.045),vec3(.15,.13,.06),smoothstep(.3,.75,vnoise(vec2(vT.y*4.,y*.8)+vVar.y*20.))); s.alb=c*mix(1.,.68+.42*rib,lod)*(1.-.5*nd)*(.8+.4*vnoise(vec2(vT.y*40.,y*8.))); s.n=bump(s.n,rib*.0026/vSize,near*lod); s.rough=.6; foot(s); }`,
};

/** Una corona di fronde di felce attorno a un punto. */
function crown(b: Build, rnd: () => number, c: V3, n: number, len: number, wide: number, up: readonly [number, number], id0 = 0, forked = false) {
  const far = b.q < 0.35;
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n, g = i * 2.39996 + 0.4 * rnd(), rise = mix(up[0], up[1], k) + 0.14 * (rnd() - 0.5), l = len * (0.82 + 0.3 * rnd()) * (1 - 0.25 * k), bow = 0.85 + 0.4 * rnd() - 0.35 * k, tw = (rnd() - 0.5) * 0.5;
    const rib = (t: number, side: number, spread: number): V3 => { const e = rise - bow * t * 1.05, h = 0.02 + l * t * cos(mix(rise, e, 0.6)), a = g + side * spread * smooth(0.12, 0.7, t); return [c[0] + cos(a) * h, c[1] + l * t * sin(mix(rise, e, 0.6)), c[2] + sin(a) * h]; };
    for (const s of forked ? [-1, 1] : [0]) {
      const spread = forked ? 0.34 : 0, at = (t: number) => rib(t, s, spread), a0 = g + s * spread, across: V3 = [-sin(a0) * cos(tw), sin(tw), cos(a0) * cos(tw)], w = wide * l * (forked ? 0.72 : 1);
      if (!far) b.tube(9, 5, at, (t) => 0.0125 * len * (1 - 0.86 * t), (t) => [1, 0.6 * t, 0, i], [0.2, 0.3, 1]);
      b.sheet(far ? 24 : 12, far ? 12 : 4, (u, v) => { const p = at(mix(forked ? 0.2 : 0.1, 1, u)), q = (v - 0.5) * w; return [p[0] + across[0] * q, p[1] + across[1] * q - 0.55 * abs(q) * (0.5 + 0.8 * abs(v - 0.5)), p[2] + across[2] * q]; }, (u) => [2, 0.2 + 0.8 * u, s, id0 + i * 2 + (s > 0 ? 1 : 0)]);
    }
  }
}

/** Felce arborea: il fusto vero è sottile, lo tiene in piedi un manto di radici che si allarga fino a terra. */
const psaronius: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.3],
  build(b, rnd) {
    const far = b.q < 0.35, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.12, lz = (rnd() - 0.5) * 0.12, top = 0.7, at = (t: number): V3 => [lx * t * t, t * top - 0.012, lz * t * t];
    b.tube(26, 22, at, (t, a) => (0.018 + 0.036 * (1 - t) ** 2.2) * (1 + 0.08 * sin(a * 5 + ph + 3 * t) + 0.05 * sin(a * 11 + 7 * t)) * (1 + 0.6 * exp(-t / 0.03)), (t) => [0, t * top, 0, 0], [1, 0, 0.01]);
    const c = at(1);
    crown(b, rnd, c, far ? 9 : b.q > 0.8 ? 17 : 13, 0.42, 0.4, [0.35, 1.35]);
    // Fronde morte, ancora appese al fusto, e germogli arrotolati in cima.
    if (!far) crown(b, rnd, [c[0], c[1] - 0.03, c[2]], 6, 0.3, 0.26, [-0.75, -0.35], 200);
    if (b.q > 0.8) for (let i = 0; i < 4; i++) { const g = rnd() * TAU, h = 0.05 + 0.05 * rnd(); b.tube(16, 6, (t) => { const s = max(0, t - 0.55) / 0.45, a = s * 8, r = 0.012 * (1 - 0.75 * s); return [c[0] + cos(g) * (0.012 + 0.012 * t + (s ? r * sin(a) : 0)), c[1] + h * min(1, t / 0.55) + (s ? 0.012 - r * cos(a) : 0), c[2] + sin(g) * (0.012 + 0.012 * t + (s ? r * sin(a) : 0))]; }, (t) => 0.0042 * (1 - 0.5 * t), [1, 0.4, 0, 90 + i], [0.3, 0.1, 1]); }
  },
  deform: WIND(2.6), hollow: LEAVES + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&fern(t,26.,2.5,.4,px); }`,
  surface: FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x>1.5){ if(vRig.w>=200.){ leaf(s,vec3(.15,.095,.045),vec3(.1,.066,.035),0.); thin=.3; s.ao=.7; return; } leaf(s,vec3(.044,.094,.02),vec3(.085,.135,.03),.07); s.ao=mix(.45,1.,vRig.y); return; } if(vRig.x>.5){ s.alb=mix(vec3(.12,.085,.04),vec3(.085,.1,.03),vRig.y); s.rough=.75; return; }
  // Corde di radici intrecciate; in cima le cicatrici ovali delle fronde cadute.
  float y=vRig.y*vSize, near=smoothstep(16.,3.,dist), a=vT.y*30.+3.4*vnoise(vec2(vT.y*11.,y*2.3))+1.3*vnoise(vec2(vT.y*31.,y*5.)), r=mix(.6,sqrt(abs(sin(a*3.1416)))*(.7+.3*hash12(vec2(floor(a),floor(y*1.3)))),smoothstep(.6,.2,fwidth(vT.y)*30.)), f=vnoise(vec2(vT.y*130.,y*9.)), up=smoothstep(.5,.66,vRig.y); vec2 q=vec2(vT.y*7.+.5*mod(floor(y/.22),2.),y/.22); q=fract(q)-.5; float ov=smoothstep(.36,.28,length(q*vec2(1.2,.95)));
  s.alb=vec3(.088,.062,.041)*(.5+.45*r+.4*f); s.alb=mix(s.alb,vec3(.15,.1,.055)*(.6+.5*ov),up*.8); s.n=bump(s.n,mix(r*.008+f*.002,ov*.01,up)/vSize,near); s.rough=.95; s.ao=.5+.5*r; foot(s); }`,
};

/** Felce con i semi: poche fronde enormi, divise in due alla base, su un fusto sottile rivestito di vecchi piccioli. */
const medullosa: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.3],
  build(b, rnd) {
    const far = b.q < 0.35, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.2, lz = (rnd() - 0.5) * 0.2, top = 0.5 + 0.1 * rnd(), at = (t: number): V3 => [lx * t * t, t * top - 0.014, lz * t * t];
    b.tube(18, 14, at, (t, a) => 0.026 * (1 - 0.25 * t) * (1 + 0.14 * sin(a * 3 + 9 * t + ph)) * (1 + 0.5 * exp(-t / 0.03)), (t) => [0, t * top, 0, 0], [1, 0, 0.01]);
    if (b.q > 0.4) for (let i = 0; i < 14; i++) { const t = 0.12 + 0.8 * rnd(), g = i * 2.4, c = at(t), l = 0.035 + 0.05 * rnd(); b.tube(4, 5, (u) => [c[0] + cos(g) * (0.018 + 0.55 * l * u), c[1] + l * u, c[2] + sin(g) * (0.018 + 0.55 * l * u)], (u) => 0.0085 * (1 - 0.35 * u), [0, t * top, 1, 2]); }
    const c = at(1);
    crown(b, rnd, c, far ? 7 : b.q > 0.8 ? 12 : 9, 0.62, 0.36, [0.45, 1.3], 0, !far);
    if (b.q > 0.8) for (let i = 0; i < 5; i++) { const g = rnd() * TAU, h = 0.06 + 0.1 * rnd(); b.ball([c[0] + cos(g) * h, c[1] + 0.04 * rnd() - 0.01, c[2] + sin(g) * h], [0.008, 0.014, 0.008], [3, 0.5, 0, i], 8); }
  },
  deform: WIND(5), hollow: LEAVES + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&r.x<2.5&&fern(t,17.,2.4,.44,px); }`,
  surface: FOOT + GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x>2.5){ s.alb=vec3(.12,.13,.04)*(.8+.4*step(.5,fract(vT.y*3.))); s.rough=.6; return; } if(vRig.x>1.5){ leaf(s,vec3(.035,.078,.022),vec3(.07,.112,.03),.06); s.rough=.72; s.ao=mix(.42,1.,vRig.y); return; } if(vRig.x>.5){ s.alb=mix(vec3(.105,.09,.038),vec3(.07,.09,.03),vRig.y); s.rough=.7; return; }
  float y=vRig.y*vSize, r=.5+.5*cos(vT.y*6.2832*17.+2.*vnoise(vec2(vT.y*7.,y*6.))); s.alb=vec3(.105,.075,.045)*(.55+.5*r)*(.75+.5*vnoise(vec2(vT.y*50.,y*12.))); s.n=bump(s.n,r*.003/vSize,smoothstep(12.,2.,dist)); s.rough=.9; s.ao*=vRig.z>.5?.8:.7; foot(s); }`,
};

/** Felci basse e piantine: il verde che arriva al ginocchio. */
const felce: Anatomy = {
  grounded: false, lods: [1, 0.6, 0.34],
  build(b, rnd) { crown(b, rnd, [0, -0.02, 0], b.q > 0.8 ? 11 : b.q > 0.5 ? 8 : 6, 0.62, 0.34 + 0.1 * rnd(), [0.35, 1.25]); },
  deform: WIND(9), hollow: LEAVES + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ return r.x>1.5&&fern(t,19.,2.6,.36,px); }`,
  surface: GREEN + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x<1.5){ s.alb=mix(vec3(.085,.06,.03),vec3(.075,.1,.03),vRig.y); s.rough=.8; return; } leaf(s,vec3(.05,.105,.024),vec3(.1,.15,.036),.1); s.ao=mix(.35,1.,smoothstep(.0,.5,vL.y+.25*vRig.y)); }`,
};

// ————— Ciò che resta degli alberi

/** Orlo strappato di un tronco spezzato, 0–1. */
const TORN = (a: number, ph: number) => 0.5 + 0.28 * sin(a * 2 + ph) + 0.22 * abs(sin(a * 5.5 + ph * 3));

/** Un ceppo cavo: fuori la corteccia dura, dentro il tessuto molle è marcito e in fondo c'è carbone di vecchi incendi. */
const ceppo: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.3],
  build(b, rnd) {
    const ph = rnd() * TAU, rad = (t: number, a: number) => 0.37 * (1 + 0.05 * sin(3 * a + ph) + 0.025 * sin(7 * a)) * (1 - 0.1 * t) * (1 + (0.22 + 0.12 * cos(4 * a + ph)) * exp(-t / 0.1)), rim = (a: number) => 0.78 + 0.22 * TORN(a, ph), at = (t: number, a: number, k = 1): V3 => { const r = rad(t, a) * k; return [cos(a) * r, t - 0.03, sin(a) * r]; };
    b.sheet(22, 44, (u, v) => { const a = v * TAU; return at(u * rim(a), a); }, (u, v) => [0, u * rim(v * TAU), 0, 0]);
    b.sheet(3, 44, (u, v) => { const a = v * TAU; return at(rim(a) + 0.012 * sin(u * PI), a, mix(1, 0.83, u)); }, [1, 1, 0, 0]);
    b.sheet(16, 44, (u, v) => { const a = v * TAU; return at(mix(rim(a), 0.42, u), a, 0.83 - 0.03 * u); }, (u, v) => [1, mix(rim(v * TAU), 0.42, u), 0, 0]);
    b.sheet(10, 30, (u, v) => { const a = v * TAU, p = at(0.42, a, 0.82 * (1 - u)); return [p[0], p[1] + 0.05 * sin(u * 2.6) + 0.02 * sin(a * 3 + u * 8), p[2]]; }, (u) => [2, u, 0, 0]);
    roots(b, rnd, 0.34, 0.62);
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: FURROW + FOOT + /* glsl */ `void liveSurface(inout Surf s, float dist){ float y=vL.y*vSize; if(vRig.x>1.5){ float n=vnoise(vW.xz*31.), c=vnoise(vW.xz*13.); s.alb=mix(vec3(.055,.038,.024),vec3(.014,.013,.013),smoothstep(.35,.6,c))*(.6+.8*n); s.rough=.9; s.ao=.32; return; }
  if(vRig.x>.5){ float f=vnoise(vec2(vT.y*90.,y*9.)), k=smoothstep(.95,.5,vL.y); s.alb=mix(vec3(.17,.115,.065),vec3(.035,.026,.02),k)*(.55+.8*f); s.n=bump(s.n,f*.006/vSize,smoothstep(7.,1.5,dist)); s.rough=.92; s.ao=mix(1.,.28,k); return; }
  vec3 t=vec3(.118,.1,.074); float x=vT.y*30., f=fract(x)-.5, rib=sqrt(max(0.,1.-4.*f*f)), lod=smoothstep(.5,.2,fwidth(x)); vec3 c=vRig.w>.5?gnarl(s):furrow(s,dist,t*.95,26.); s.alb=c*mix(1.,.62+.5*rib,lod); s.n=bump(s.n,rib*.012/vSize,smoothstep(18.,4.,dist)*lod); if(vRig.w<.5) s.alb=mix(s.alb,vec3(.05,.07,.02)*(.5+vnoise(vW.xz*40.)),smoothstep(.55,.75,vnoise(vec2(vT.y*7.,y*2.5)+3.))*.6); foot(s); }`,
};

/** Un tronco morto rimasto in piedi nell'acqua salata: senza chioma, scorticato a chiazze, scuro fin dove arriva la marea. */
const affogato: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.25],
  build(b, rnd) {
    const ph = rnd() * TAU, g = rnd() * TAU, lean = 0.16 * rnd() ** 1.5, split = rnd() < 0.35, at = (t: number): V3 => [cos(g) * lean * t, t * 0.94 - 0.012, sin(g) * lean * t], rad = (t: number, a: number) => mix(0.034, 0.022, t) * (1 + 0.07 * sin(3 * a + ph) + 0.03 * sin(7 * a + t * 9)) * (1 + (0.8 + 0.4 * cos(4 * a + ph)) * exp(-t / 0.02)), torn = (a: number) => 0.07 * TORN(a, ph);
    b.sheet(38, 22, (u, v) => { const a = v * TAU, t = u * (1 - torn(a)), c = at(t), r = rad(t, a); return [c[0] + cos(a) * r, c[1], c[2] + sin(a) * r]; }, (u) => [0, u, 0, 0]);
    b.sheet(8, 14, (u, v) => { const a = v * TAU, t = (1 - torn(a)) * mix(1, 0.86, u), c = at(t), r = rad(t, a) * mix(0.97, 0.4, u); return [c[0] + cos(a) * r, c[1], c[2] + sin(a) * r]; }, (u) => [1, 1 - 0.14 * u, 0, 0]);
    if (split) { const c = at(0.8), k = rnd() * TAU, l = 0.1 + 0.1 * rnd(); b.tube(9, 9, (t) => [c[0] + cos(k) * (0.012 + 0.5 * l * t), c[1] + l * t, c[2] + sin(k) * (0.012 + 0.5 * l * t)], (t) => 0.015 * (1 - 0.45 * t), (t) => [0, 0.8 + 0.1 * t, 0, 0], [0.3, 0.1, 1]); }
    if (b.q > 0.4) roots(b, rnd, 0.036, 0.13);
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: SCALES + /* glsl */ `void liveSurface(inout Surf s, float dist){ float y=vRig.y*vSize; if(vRig.x>.5){ s.alb=vec3(.1,.075,.05)*(.5+.8*vnoise(vec2(vT.y*40.,y*7.))); s.ao=.5; s.rough=.95; return; }
  vec3 n0=s.n, b0=scales(s,dist,vec3(.15,.135,.115),30.,.12,1.); vec3 n1=s.n; float f=vnoise(vec2(vT.y*46.,y*1.6))*.6+vnoise(vec2(vT.y*120.,y*4.))*.4, off=smoothstep(.42,.56,vnoise(vec2(vT.y*4.,y*.55)+vVar.y*31.)+.12*(f-.5)); vec3 wood=mix(vec3(.23,.205,.17),vec3(.16,.135,.105),smoothstep(.3,.7,f))*(.6+.6*f);
  s.alb=mix(b0,wood,off); s.n=normalize(mix(n1,bump(n0,f*.004/vSize,smoothstep(16.,3.,dist)),off)); s.ao=mix(s.ao,1.,off*.7); s.rough=.9;
  // La riga della marea: sopra il legno è sbiancato, sotto è nero e coperto di film.
  float w=vW.y+.12*(vnoise(vec2(vT.y*9.,3.))-.5), tide=smoothstep(.5,.18,w), sub=smoothstep(.05,-.2,w); s.alb*=mix(1.,.34,tide); s.rough=mix(s.rough,.32,tide*(1.-sub)); s.alb=mix(s.alb,vec3(.075,.07,.035)*(.5+.9*f),sub*.75); }`,
};

/** Un tronco caduto di licopodio, schiacciato: la corteccia dura più del legno. */
const caduto: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.3],
  build(b, rnd) {
    const ph = rnd() * TAU, bow = (rnd() - 0.5) * 0.1, at = (t: number): V3 => [bow * sin(t * PI), 0.03 + 0.008 * sin(t * 4 + ph), t - 0.5], rad = (t: number): [number, number] => { const r = mix(0.058, 0.044, t) * (1 - 0.3 * smooth(0.97, 1, t) - 0.2 * smooth(0.02, 0, t)); return [r * 1.12, r * 0.72]; };
    b.tube(38, 22, at, rad, (t) => [0, t, 0, 0]);
    for (const e of [0, 1]) b.sheet(5, 22, (u, v) => { const a = v * TAU, c = at(e), [rx, ry] = rad(e), k = 1 - u; return [c[0] + cos(a) * rx * k * (e ? 1 : -1), c[1] + sin(a) * ry * k, c[2] + (e ? -1 : 1) * 0.07 * smooth(0, 0.6, u)]; }, (u) => [1, u, e, 0]);
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: SCALES + /* glsl */ `void liveSurface(inout Surf s, float dist){ float sub=smoothstep(.1,-.3,vW.y), up=smoothstep(.1,.8,s.n.y), n=vnoise(vW.xz*7.+vW.y*5.), n2=vnoise(vW.xz*33.); if(vRig.x<.5) s.alb=scales(s,dist,vec3(.105,.085,.064),26.,.12,-2.); else { s.alb=vec3(.07,.05,.034)*(.6+.8*n); s.rough=.92; s.ao=mix(.9,.3,vT.x); }
  s.alb=mix(s.alb,vec3(.045,.072,.018)*(.5+.9*n2),up*smoothstep(.3,.62,n)*.85*(1.-sub)); s.alb=mix(s.alb,vec3(.1,.088,.055)*(.5+.8*n),up*sub*.8); s.ao*=mix(.45,1.,smoothstep(.0,.05,vL.y)); }`,
};

/** Foglie di licopodio cadute: strisce lunghe e secche, a mucchi. */
const paglia: Anatomy = {
  grounded: true, lods: [1, 0.7, 0.45],
  build(b, rnd) { for (let i = 0; i < 16; i++) { const g = rnd() * TAU, x = (rnd() - 0.5) * 0.9, z = (rnd() - 0.5) * 0.9, k = 0.3 + 0.5 * rnd() ** 1.5; b.sheet(4, 2, (u, v) => { const l = (u - 0.35) * k, w = (v - 0.5) * 0.13; return [x + cos(g) * l - sin(g) * w, 0.02 + 0.004 * i + 0.022 * sin(u * 5 + v * 2 + i), z + sin(g) * l + cos(g) * w]; }, [2, 0, 0, i]); } },
  deform: `vec3 deform(vec3 p){ return p; }`, hollow: /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ float x=t.y*2.+.35*sin(t.x*2.6+r.w*1.7), i=floor(x), h=hash12(vec2(i,r.w*7.+1.)), a=.35*h, b=1.-.4*fract(h*7.3), u=(t.x-a)/(b-a); return h>.8||u<0.||u>1.||abs(x-i-.5)>.16*sqrt(sin(3.1416*u))+px.y; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float i=floor(vT.y*2.+.35*sin(vT.x*2.6+vRig.w*1.7)), h=hash12(vec2(i,vRig.w+floor(vVar.y*50.))); s.alb=mix(vec3(.13,.085,.042),vec3(.055,.038,.024),h)*(.7+.5*vnoise(vT*vec2(30.,40.))); s.alb=mix(s.alb,vec3(.1,.115,.035),step(.88,h)); s.rough=.8; s.f0=.03; s.ao=.8; thin=.1; }`,
};

// ————— Animali di terra

/** Hylonomus: lungo e sottile, più di metà è coda. */
const hylonomus: Anatomy = {
  grounded: false, lods: [1, 0.6, 0.35],
  build(b) {
    const Y = 0.05, w = (t: number) => sqrt(min(1, t / 0.02)) * curve([0.013, 0.029, 0.033, 0.02, 0.03, 0.036, 0.036, 0.031, 0.022, 0.0165, 0.013, 0.0105, 0.0085, 0.0065, 0.0045, 0.0025], t), h = (t: number) => sqrt(min(1, t / 0.02)) * curve([0.01, 0.019, 0.024, 0.019, 0.026, 0.03, 0.031, 0.028, 0.021, 0.0155, 0.0125, 0.01, 0.008, 0.006, 0.004, 0.002], t), y = (t: number) => Y + 0.012 * smooth(0.22, 0.04, t) - 0.034 * smooth(0.42, 0.8, t);
    b.tube(84, 22, (t) => [0, y(t), t - 0.5], (t) => [w(t), h(t)], (t) => [0, t, 0, 0]);
    for (const s of [-1, 1] as const) {
      b.ball([s * 0.0235, y(0.09) + 0.01, -0.41], [0.0055, 0.0075, 0.0085], [2, 0, s, 0], 10);
      for (const i of [0, 1]) {
        const z = i ? -0.03 : -0.265, x0 = i ? 0.024 : 0.026, up = i ? 0.06 : 0.055, lo = i ? 0.058 : 0.05, knee: V3 = [s * (x0 + up), Y + 0.006, z + (i ? -0.03 : 0.026)], foot: V3 = [s * (x0 + up + lo * 0.35), 0.006, z + (i ? 0.02 : -0.02)];
        b.spine([s * x0 * 0.6, Y - 0.006, z], knee, i ? 0.019 : 0.0155, (t) => [7, 0.45 * t, s, i], [0, 0.004, 0], 7, 8); b.ball(knee, 0.0068, [7, 0.45, s, i], 8);
        b.tube(6, 7, (t) => [mix(knee[0], foot[0], t), mix(knee[1], foot[1], t), mix(knee[2], foot[2], t)], (t) => 0.0084 - 0.0026 * t, (t) => [7, 0.45 + 0.5 * t, s, i]);
        for (let k = 0; k < 5; k++) { const g = mix(-1.35, 0.75, k / 4), r = [0.02, 0.03, 0.038, 0.042, 0.026][k]! * (i ? 1.15 : 0.95); b.spine(foot, [foot[0] + s * cos(g) * r, 0.0025, foot[2] + sin(g) * r], 0.0034, [7, 1, s, i], [0, 0.006, 0], 5, 5); }
      }
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float t=p.z+.5, ph=iVar.z*6.2832; if(rig.x>6.5){ float a=ph+(rig.z*(rig.w<.5?1.:-1.)>0.?0.:3.1416), m=rig.y*smoothstep(.15,.5,iVar.w); p.z+=rig.y*.045*sin(a); p.y+=m*.026*max(0.,cos(a)); }
  p.x+=(.25+.75*iVar.w)*(.012*sin(ph-t*5.)+.055*smoothstep(.45,1.1,t)*sin(ph*.5-t*7.+iVar.y*9.)); p.y+=.0025*sin(uTime*5.+iVar.y*30.)*smoothstep(.12,.0,abs(t-.3)); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, d=sin(vT.y*6.2832), near=smoothstep(1.6,.35,dist), n=vnoise(vL.xz*60.); if(vRig.x>1.5&&vRig.x<2.5){ s.alb=vec3(.02,.014,.01); s.rough=.05; s.f0=.06; return; }
  vec3 back=mix(vec3(.15,.095,.05),vec3(.105,.095,.045),smoothstep(.3,.7,vVar.y)), belly=vec3(.42,.34,.22); if(vRig.x>6.5){ s.alb=mix(back,belly,.06)*(.75+.5*vnoise(vT*vec2(30.,9.)))*mix(1.,.55,step(.99,vRig.y)); s.rough=.5; return; }
  // Scagliette in file, più minute sul capo; bande scure di traverso.
  float body=smoothstep(.17,.2,t); vec2 q=vec2(vT.y*mix(26.,34.,body),t*mix(90.,150.,body)); q.x+=.5*floor(q.y); vec2 f=fract(q)-vec2(.5,.35); float sc=smoothstep(.62,.38,length(f*vec2(1.,.85))), lod=smoothstep(.7,.2,max(fwidth(q.x),fwidth(q.y))*.5);
  float band=smoothstep(.1,.5,sin(t*62.+1.6*vnoise(vec2(vT.y*6.,t*20.))))*smoothstep(-.2,.4,d)*smoothstep(.95,.5,t); vec3 c=mix(belly,back*(1.-.52*band),smoothstep(-.6,-.05,d)); c*=mix(.95,.68+.42*sc,lod*near)*(.85+.3*n);
  float mouth=smoothstep(.05,.0,abs(d+.22))*smoothstep(.115,.1,t); c=mix(c,vec3(.03,.02,.015),mouth*.8); s.alb=c; s.n=bump(s.n,sc*.0016,near*lod); s.rough=.42; s.f0=.045; s.ao=mix(.55,1.,smoothstep(.0,.05,vL.y)); }`,
};

/** Arthropleura: trenta anelli a tre lobi, due paia di zampe per anello, la testa tonda descritta nel 2024. */
const ANELLI = 30;
const arthropleura: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.3],
  build(b) {
    const N = ANELLI, Z0 = -0.448, Z1 = 0.475, wide = (t: number) => 0.106 * curve([0.52, 0.86, 0.97, 1, 1, 1, 1, 0.98, 0.9, 0.72, 0.36], t), len = (Z1 - Z0) / N;
    // Ogni anello è una piastra che copre l'inizio della successiva: gobba al centro, falde ai lati con la punta all'indietro.
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N, W = wide(t), z0 = Z0 + i * len, tall = 0.041 * (0.55 + 0.45 * (W / 0.106));
      b.sheet(5, 24, (u, v) => { const c = v * 2 - 1, k = abs(c), lobe = smooth(0.42, 0.5, k), arch = (1 - (k / 0.48) ** 2 * 0.42) * (1 - lobe) + lobe * (0.5 - 0.62 * max(0, (k - 0.46) / 0.54) ** 1.6), lip = 0.0085 * u - 0.0095 * smooth(0.86, 1, u); return [c * W * (1 + 0.035 * u * lobe), 0.03 + tall * arch + lip + 0.0032 * sin(u * PI) * lobe, z0 + len * (-0.12 + 1.3 * u) + 0.55 * len * k ** 3 * (0.3 + u)]; }, (u, v) => [0, u, v * 2 - 1, i]);
      if (b.q > 0.5 || i % 2 === 0) for (const s of [-1, 1] as const) for (const j of [0, 1]) {
        const z = z0 + len * (0.25 + 0.5 * j), x = W * 0.36, l = W * 0.68;
        b.tube(7, 6, (u) => [s * (x + l * (1 - (1 - u) ** 1.5)), 0.031 + 0.012 * sin(u * 2.6) - 0.03 * u ** 1.7, z + 0.006 * u], (u) => 0.0062 * (1 - 0.72 * u) * (1 + 0.14 * cos(u * 44)), (u) => [3, u, s, i * 2 + j]);
      }
    }
    b.tube(60, 10, (t) => [0, 0.032, mix(Z0, Z1, t)], (t) => [wide(t) * 0.5, 0.016], (t) => [1, t, 0, 0]);
    // Testa tonda sotto il primo anello, occhi su peduncoli, antenne sottili.
    b.sheet(20, 26, (u, v) => { const g = v * TAU, r = sin(u * PI) ** 0.85; return [cos(g) * 0.037 * r, 0.027 + sin(g) * 0.016 * r, -0.456 - 0.026 * cos(u * PI)]; }, (u, v) => [2, u, 0, v]);
    for (const s of [-1, 1] as const) {
      b.tube(5, 6, (t) => [s * (0.028 + 0.016 * t), 0.031 + 0.007 * t, -0.466 - 0.006 * t], () => 0.003, [2, 0.5, s, 0]); b.ball([s * 0.0455, 0.0385, -0.473], 0.005, [4, 0, s, 0], 10);
      b.tube(21, 7, (t) => [s * (0.014 + 0.05 * t), 0.03 + 0.018 * sin(t * 2.4), -0.476 - 0.08 * t], (t) => 0.0036 * (1 - 0.45 * t) * (1 + 0.16 * cos(t * 44)), (t) => [5, t, s, 0]);
      b.ball([s * 0.007, 0.015, -0.478], [0.006, 0.004, 0.007], [2, 0.9, s, 0], 8);
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832; if(rig.x>2.5&&rig.x<3.5){ float a=ph+rig.w*.42+(rig.z>0.?0.:.6); p.z+=rig.y*.019*sin(a); p.y+=rig.y*.013*max(0.,cos(a)); }
  if(rig.x>4.5){ p.x+=rig.y*.014*sin(uTime*1.9+rig.z*2.+iVar.y*20.); p.y+=rig.y*.014*sin(uTime*2.7+rig.z+iVar.y*30.); } p.y+=.0016*sin(ph-p.z*22.)*iVar.w; p.x+=.006*sin(ph*.13-p.z*9.)*iVar.w; ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(9.,1.6,dist), n=vnoise(vL.xz*42.), n2=vnoise(vL.xz*160.); vec3 a=mix(vec3(.085,.036,.02),vec3(.06,.042,.026),smoothstep(.3,.7,vVar.y)), rim=vec3(.27,.155,.05); s.rough=.38; s.f0=.045; vec3 c=a;
  if(vRig.x<.5){ float k=abs(vRig.z), u=vRig.y, side=smoothstep(.43,.5,k); // Fila di bozzi sul bordo posteriore e grana fitta; il bordo laterale è più chiaro.
    c*=.65+.7*n; float g1=smoothstep(.36,.14,length(vec2(fract(vRig.z*13.)-.5,(u-.78)*3.))), vq=voro(vec2(vRig.z*26.,u*4.+vRig.w*7.),1.).z, grain=smoothstep(.3,.05,vq)*.45; c=mix(c,rim*(.6+.6*n),smoothstep(.72,.98,k)*.85+.3*g1*near); c*=1.-.5*smoothstep(.05,.0,abs(k-.46)); c*=mix(.16,1.,smoothstep(.2,.44,u)); c=mix(c,rim*(.5+.6*n),smoothstep(.86,.95,u)*.45); s.ao=mix(.45,1.,smoothstep(.2,.4,u)); s.n=bump(s.n,(grain*.0016+g1*.0032)/1.,near); s.rough=mix(.46,.66,n2); }
  else if(vRig.x<1.5) c=vec3(.03,.02,.014); else if(vRig.x<2.5) c=mix(a*1.35,rim*.6,.25)*(.8+.4*n2); else if(vRig.x<3.5){ c=mix(rim*.75,a*.9,vRig.y)*(.75+.5*n2); c*=1.-.35*smoothstep(.6,1.,cos(vRig.y*44.)); s.ao=.6; }
  else if(vRig.x<4.5){ c=vec3(.012,.01,.012); s.rough=.08; s.f0=.06; } else c=mix(a*1.4,rim,.4);
  s.alb=c; s.ao*=mix(.42,1.,smoothstep(.0,.045,vL.y)); }`,
};

// ————— Insetti

/**
 * Membrana trasparente disegnata con una retinatura che cambia a ogni fotogramma: l'antialiasing nel tempo la media in un velo.
 * `keep` è quanta membrana si vede; le nervature sono sempre piene.
 */
const VEIL = /* glsl */ `bool veil(float keep){ vec2 p=gl_FragCoord.xy+5.588238*float(uFrame%32); return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))>keep; }`;
/** Nervature: longitudinali che divergono verso il bordo, e una rete fitta di traverse. */
const VEINS = /* glsl */ `float veins(vec2 t, float n, float m, vec2 px){ float c=t.y, w=max(px.y*n*.8,.05), x=c*n+.5*n*.16*sin(t.x*2.4+c*3.), lon=smoothstep(w,.0,abs(fract(x)-.5)*(.7+.6*t.x)); vec2 q=vec2(t.x*m+.5*mod(floor(x),2.)+.8*hash12(vec2(floor(x),2.)),x); float w2=px.x*m*.9+.05, tr=smoothstep(w2,.0,abs(fract(q.x)-.5)-.0)*.8*step(px.x*m,.5); float edge=smoothstep(.055+px.y,.02,min(c,1.-c)); return max(max(lon,tr),edge); }`;

/** Un'ala piatta: `lead` e `trail` sono i due bordi, avanti e dietro, lungo l'apertura. */
function wing(b: Build, s: number, at: V3, span: number, lead: (u: number) => number, trail: (u: number) => number, rig: number, sweep = 0) {
  b.sheet(26, 7, (u, v) => { const x = at[0] + span * u; return [s * x, at[1] + 0.004 * sin(v * PI * 3) + 0.012 * u, at[2] + sweep * u + mix(lead(u), trail(u), v)]; }, (u) => [1, u, s, rig]);
}
/** Le ali battono attorno alla cerniera; in planata restano aperte, un po' alzate. */
const FLAP = (hinge: string, amp: string, lag: string, pivot: string) => /* glsl */ `if(rig.x>.5&&rig.x<1.5){ float a=.1+iVar.w*${amp}*sin(iVar.z*6.2832+rig.w*${lag}), tw=iVar.w*.45*cos(iVar.z*6.2832+rig.w*${lag})*rig.y; vec2 h=${hinge}; float x=abs(p.x)-h.x, y=p.y-h.y+tw*(p.z-(${pivot})); p.x=rig.z*(h.x+x*cos(a)-y*sin(a)); p.y=h.y+x*sin(a)+y*cos(a); }`;

/** Meganeura: corpo da libellula, 65–70 centimetri d'ali. Lungo 1 = 40 centimetri. */
const meganeura: Anatomy = {
  grounded: false, lods: [1, 0.6, 0.35],
  build(b) {
    // Capo con gli occhi che si toccano in cima, torace alto, addome lungo e sottile.
    b.ball([0, 0, -0.455], [0.04, 0.036, 0.034], [0, 0, 0, 0], 14);
    for (const s of [-1, 1] as const) { b.ball([s * 0.026, 0.013, -0.462], [0.031, 0.036, 0.035], [2, 0, s, 0], 16); b.spine([s * 0.012, 0.012, -0.495], [s * 0.03, 0.03, -0.53], 0.002, [3, 0.5, s, 0]); b.spine([s * 0.006, -0.028, -0.482], [s * 0.002, -0.05, -0.488], 0.008, [3, 0.9, s, 0]); }
    b.tube(8, 12, (t) => [0, -0.002, -0.43 + 0.035 * t], () => 0.018, [0, 0.1, 0, 0]);
    b.sheet(22, 22, (u, v) => { const g = v * TAU, r = sin(PI * (0.06 + 0.9 * u)) ** 0.6; return [cos(g) * 0.043 * r, 0.004 + sin(g) * 0.058 * r, mix(-0.405, -0.19, u)]; }, (u) => [0, 0.15 + 0.2 * u, 1, 0]);
    b.tube(66, 14, (t) => [0, -0.004 - 0.018 * t * t, mix(-0.205, 0.47, t)], (t) => { const f = (t * 10) % 1; return curve([0.03, 0.026, 0.02, 0.0185, 0.018, 0.018, 0.0185, 0.02, 0.019, 0.013], t) * (0.94 + 0.08 * sin(f * PI)); }, (t) => [0, 0.4 + 0.6 * t, 2, 0]);
    for (const s of [-1, 1] as const) {
      b.spine([s * 0.006, -0.02, 0.465], [s * 0.016, -0.016, 0.505], 0.005, [3, 0.7, s, 0]);
      const chord = (u: number, k: number) => 0.012 + k * sin(PI * min(1, 0.09 + 0.86 * u ** 0.8)) ** 0.62;
      wing(b, s, [0.026, 0.05, -0.335], 0.83, (u) => -0.01 - 0.022 * smooth(0, 0.3, u) + 0.05 * u * u * u, (u) => -0.01 + chord(u, 0.128) + 0.03 * u * u, 0, -0.045);
      wing(b, s, [0.026, 0.046, -0.245], 0.78, (u) => -0.008 - 0.012 * smooth(0, 0.3, u) + 0.05 * u * u * u, (u) => -0.008 + chord(u, 0.165) * (1 + 0.24 * exp(-(((u - 0.2) / 0.2) ** 2))) + 0.02 * u * u, 1, 0.03);
      // Zampe raccolte in avanti, a cestino, con file di spine.
      for (let i = 0; i < 3; i++) { const a: V3 = [s * 0.022, -0.042, -0.375 + 0.045 * i], k: V3 = [s * (0.062 + 0.012 * i), -0.066, -0.42 + 0.055 * i], f: V3 = [s * (0.026 + 0.008 * i), -0.115 - 0.012 * i, -0.475 + 0.06 * i]; b.tube(5, 6, (t) => [mix(a[0], k[0], t), mix(a[1], k[1], t), mix(a[2], k[2], t)], () => 0.0052, [3, 0.3, s, i]); b.spine(k, f, 0.0046, [3, 0.6, s, i], [0, 0, 0], 7, 6); if (b.q > 0.5) for (let j = 0; j < 6; j++) { const t = 0.1 + 0.13 * j, p: V3 = [mix(k[0], f[0], t), mix(k[1], f[1], t), mix(k[2], f[2], t)]; b.spine(p, [p[0] - s * 0.012, p[1] - 0.004, p[2] - 0.012], 0.0013, [3, 1, s, i], [0, 0, 0], 2, 4); } }
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ ${FLAP('vec2(.026,.048)', '.62', '1.35', 'rig.w<.5?-.335:-.245')} else p.y+=iVar.w*.008*sin(iVar.z*6.2832+2.6); p.y+=smoothstep(-.1,.5,p.z)*.02*sin(uTime*1.3+iVar.y*30.); ${BEND} return p; }`,
  hollow: VEIL + VEINS + /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ if(r.x<.5||r.x>1.5) return false; if(t.x>.72&&t.x<.8&&t.y<.13) return false; float v=veins(t,13.,46.,px); return veil(max(v,.24+.12*(1.-t.x))); }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*60.+vL.y*30.); s.rough=.35; s.f0=.05; vec3 dark=mix(vec3(.035,.045,.028),vec3(.05,.032,.022),smoothstep(.3,.7,vVar.y)), pale=vec3(.32,.24,.07);
  if(vRig.x>.5&&vRig.x<1.5){ float v=veins(vT,13.,46.,fwidth(vT)); s.alb=mix(vec3(.2,.15,.075),vec3(.045,.028,.016),v); if(vT.x>.72&&vT.x<.8&&vT.y<.13) s.alb=vec3(.05,.02,.012); s.sss=s.alb*1.4; thin=.8; s.rough=.25; return; }
  if(vRig.x>1.5&&vRig.x<2.5){ vec2 q=vL.xz*620.; float f=smoothstep(.5,.2,length(fract(q)-.5)); s.alb=mix(vec3(.035,.05,.03),vec3(.07,.035,.02),smoothstep(-.01,.035,vL.y))*(.8+.35*f*smoothstep(1.4,.4,dist)); s.rough=.12; s.f0=.07; return; }
  if(vRig.x>2.5){ s.alb=vec3(.028,.022,.018); return; } vec3 c=dark*(.8+.5*n); if(vRig.z<.5) c*=1.2; else if(vRig.z<1.5){ float st=smoothstep(.12,.0,abs(fract(vL.z*13.+vL.y*7.)-.5)-.1); c=mix(c,pale,st*.7*smoothstep(-.05,.02,vL.y)); s.rough=.6; }
  else { float t=(vRig.y-.4)/.6*10., f=fract(t); c=mix(c,pale*(.8+.3*n),smoothstep(.12,.18,f)*smoothstep(.42,.36,f)*smoothstep(-.012,.004,vL.y+.012)); c*=1.-.6*smoothstep(.06,.0,min(f,1.-f)); } s.alb=c; }`,
};

/** Stenodictya: quattro ali tenute aperte, due lobi davanti, un becco e due fili. Lungo 1 = il corpo senza i fili. */
const stenodictya: Anatomy = {
  grounded: false, lods: [1, 0.6, 0.35],
  build(b) {
    b.ball([0, 0, -0.455], [0.045, 0.04, 0.045], [0, 0, 0, 0], 12);
    b.spine([0, -0.02, -0.48], [0, -0.27, -0.5], 0.02, [3, 0.4, 0, 0], [0, 0, 0.012], 12, 8);
    b.tube(56, 16, (t) => [0, -0.01 * t, mix(-0.43, 0.5, t)], (t) => { const f = (t * 14) % 1, r = curve([0.045, 0.075, 0.085, 0.078, 0.066, 0.062, 0.058, 0.05, 0.04, 0.026, 0.01], t); return [r, r * 0.72 * (0.93 + 0.09 * sin(f * PI))]; }, (t) => [0, t, 0, 0]);
    for (const s of [-1, 1] as const) {
      b.ball([s * 0.042, 0.012, -0.47], [0.018, 0.022, 0.022], [2, 0, s, 0], 10);
      b.tube(24, 5, (t) => [s * (0.012 + 0.16 * t), 0.02 + 0.05 * sin(t * 2), -0.49 - 0.24 * t], (t) => 0.0045 * (1 - 0.7 * t), [3, 0.4, s, 0]);
      b.tube(40, 5, (t) => [s * (0.012 + 0.24 * t ** 1.4), -0.01 + 0.05 * sin(t * 2.2), 0.48 + 0.82 * t], (t) => 0.007 * (1 - 0.75 * t), (t) => [4, t, s, 0]);
      // Il lobo del protorace, a cuore, con le sue nervature.
      b.sheet(9, 9, (u, v) => { const g = mix(-1.35, 1.45, v), r = 0.155 * (0.72 + 0.28 * cos(g * 1.2)) * u; return [s * (0.055 + r * cos(g)), 0.035 + 0.02 * sin(u * 2.4), -0.34 + r * sin(g) * 0.92]; }, (u) => [1, u * 0.2, s, 2]);
      const chord = (u: number, k: number) => 0.05 + k * sin(PI * min(1, 0.12 + 0.82 * u ** 0.85)) ** 0.7;
      wing(b, s, [0.055, 0.045, -0.24], 1.03, (u) => -0.05 - 0.02 * smooth(0, 0.3, u) + 0.09 * u ** 3, (u) => -0.05 + chord(u, 0.23) + 0.05 * u * u, 0, -0.03);
      wing(b, s, [0.055, 0.04, -0.06], 0.95, (u) => -0.05 + 0.1 * u ** 3, (u) => -0.05 + chord(u, 0.27) * (1 + 0.25 * exp(-(((u - 0.18) / 0.2) ** 2))) + 0.03 * u * u, 1, 0.06);
      // Falde ai lati dell'addome e zampe corte.
      for (let i = 0; i < 9; i++) { const z = 0.03 + 0.048 * i, w = 0.062 - 0.0042 * i; b.sheet(3, 4, (u, v) => [s * (w * 0.85 + 0.028 * u), -0.008 - 0.006 * u, z + 0.045 * (v - 0.5) * (1 - 0.6 * u) + 0.016 * u], [0, 0.6, 1, i]); }
      for (let i = 0; i < 3; i++) { const z = -0.34 + 0.14 * i, k: V3 = [s * 0.12, -0.05, z - 0.03]; b.spine([s * 0.04, -0.03, z], k, 0.012, [3, 0.3, s, i], [0, 0, 0], 4, 5); b.spine(k, [s * 0.13, -0.15, z + 0.03], 0.0085, [3, 0.6, s, i], [0, 0, 0], 4, 5); }
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ if(rig.w<1.5||rig.x<.5||rig.x>1.5){ ${FLAP('vec2(.055,.04)', '.7', '.7', 'rig.w<.5?-.24:-.06')} else p.y+=iVar.w*.012*sin(iVar.z*6.2832+2.6); } if(rig.x>3.5){ p.x+=rig.y*.05*sin(uTime*3.1+rig.y*3.+iVar.y*30.); p.y+=rig.y*.05*sin(uTime*2.3+rig.y*4.+rig.z); } ${BEND} return p; }`,
  hollow: VEIL + VEINS + /* glsl */ `float spots(vec2 t){ vec2 q=vec2(t.x*7.,t.y*3.5+.5*mod(floor(t.x*7.),2.)); float h=hash12(floor(q)+3.); return smoothstep(.34*h+.08,.34*h,length((fract(q)-.5)*vec2(1.,1.25)))*step(.12,t.x); }
  bool hollow(vec2 t, vec4 r, vec2 px){ if(r.x<.5||r.x>1.5) return false; if(r.w>1.5) return veil(.9); return veil(max(max(veins(t,9.,30.,px),spots(t)),.42)); }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*40.); s.rough=.5; if(vRig.x>.5&&vRig.x<1.5){ float v=vRig.w>1.5?.7*step(.7,fract(vT.y*9.)):veins(vT,9.,30.,fwidth(vT)), sp=vRig.w>1.5?.0:spots(vT); s.alb=mix(vec3(.3,.2,.09),vec3(.06,.028,.016),max(v*.8,sp)); s.sss=s.alb; thin=.7; return; }
  if(vRig.x>1.5&&vRig.x<2.5){ s.alb=vec3(.03,.012,.01); s.rough=.1; s.f0=.06; return; } vec3 c=mix(vec3(.13,.075,.035),vec3(.09,.07,.04),vVar.y)*(.75+.5*n); if(vRig.x<.5&&vRig.z<.5) c*=1.-.55*smoothstep(.12,.0,abs(fract(vRig.y*14.)-.02)); if(vRig.x>2.5) c*=.7; s.alb=c; }`,
};

/** Necymylacris: scudo tondo sul capo, ali coriacee piegate sul dorso, e dietro il lungo tubo per deporre le uova. */
const necymylacris: Anatomy = {
  grounded: true, lods: [1, 0.6, 0.35],
  build(b) {
    b.tube(24, 16, (t) => [0, 0.075, mix(-0.4, 0.3, t)], (t) => { const r = curve([0.05, 0.13, 0.16, 0.165, 0.15, 0.115, 0.05], t); return [r, 0.045 * sin(PI * (0.1 + 0.8 * t))]; }, (t) => [0, t, 0, 0]);
    b.sheet(12, 24, (u, v) => { const g = v * TAU, r = u; return [cos(g) * 0.175 * r, 0.088 + 0.045 * (1 - r * r) - 0.012 * r ** 4, -0.31 + sin(g) * 0.135 * r]; }, (u, v) => [2, u, 0, v]);
    b.ball([0, 0.07, -0.43], [0.045, 0.028, 0.035], [0, 0, 0, 0], 10);
    b.spine([0, 0.06, 0.28], [0, 0.045, 0.6], 0.016, [3, 0.3, 0, 0], [0, 0, 0], 8, 6);
    for (const s of [-1, 1] as const) {
      // Le due ali si accavallano sulla linea di mezzo.
      b.sheet(22, 10, (u, v) => { const half = 0.19 * sin(PI * min(1, 0.2 + 0.74 * u)) ** 0.6, x = mix(-0.035, half, v); return [s * x, 0.104 + (s > 0 ? 0.006 : 0) + 0.03 * sin(PI * (0.15 + 0.7 * u)) * (1 - (x / 0.2) ** 2) - 0.018 * smooth(0.6, 1, u) - 0.034 * v ** 4, mix(-0.25, 0.5, u) - 0.06 * v * v * (1 - u)]; }, (u, v) => [1, u, s, v]);
      b.tube(34, 5, (t) => [s * (0.022 + 0.3 * sin(t * 1.5)), 0.075 + 0.09 * sin(t * 2.6), -0.45 - 0.4 * t], (t) => 0.0055 * (1 - 0.7 * t), (t) => [4, t, s, 0]);
      for (let i = 0; i < 3; i++) { const z = -0.22 + 0.15 * i, dz = [-0.13, 0.03, 0.2][i]!, k: V3 = [s * 0.225, 0.105, z + dz * 0.45], f: V3 = [s * (0.31 + 0.02 * i), 0.006, z + dz]; b.tube(4, 6, (t) => [mix(s * 0.08, k[0], t), mix(0.06, k[1], t), mix(z, k[2], t)], (t) => 0.02 - 0.007 * t, (t) => [3, 0.4 * t, s, i]); b.spine(k, f, 0.0115, (t) => [3, 0.4 + 0.6 * t, s, i], [0, 0, 0], 5, 5); }
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ if(rig.x>2.5&&rig.x<3.5&&rig.z!=0.){ float a=iVar.z*6.2832*2.+(mod(rig.w+(rig.z>0.?0.:1.),2.))*3.1416; p.z+=rig.y*.06*sin(a); p.y+=rig.y*.05*max(0.,cos(a)); } if(rig.x>3.5){ p.x+=rig.y*.06*sin(uTime*3.7+rig.z*2.+iVar.y*40.); p.y+=rig.y*.05*sin(uTime*4.9+rig.z+iVar.y*20.); } return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*50.); vec3 a=mix(vec3(.12,.05,.022),vec3(.09,.055,.026),vVar.y); s.rough=.32; s.f0=.05; vec3 c=a*(.7+.6*n);
  if(vRig.x>.5&&vRig.x<1.5){ float x=vRig.w*8.+vRig.y*2.6*vRig.w, v=smoothstep(.16,.02,abs(fract(x)-.5)), t=smoothstep(.2,.02,abs(fract(vRig.y*26.+.5*floor(x))-.5))*.5; c=mix(a*1.5,a*.45,max(v,t)); c=mix(c,a*.55,smoothstep(.55,.8,n)*.5); s.n=bump(s.n,v*.004,smoothstep(.9,.25,dist)); s.sss=c*.3; }
  else if(vRig.x>1.5&&vRig.x<2.5) c=mix(a*.55,vec3(.24,.14,.06),smoothstep(.72,.95,vRig.y)); else if(vRig.x>2.5) c=a*.8; s.alb=c; s.ao=mix(.45,1.,smoothstep(.0,.07,vL.y)); }`,
};

// ————— La baia

/** Euproops: scudo a mezzaluna con le punte all'indietro, addome tondo orlato di spine, coda a spillo. */
const euproops: Anatomy = {
  grounded: true, lods: [1, 0.6, 0.35],
  build(b) {
    b.sheet(18, 34, (u, v) => { const g = mix(-0.32, 1.32, v) * PI, back = max(0, -sin(g)), r = u, x = cos(g) * 0.3 * r * (1 - 0.25 * back), z = -0.17 - sin(g) * (sin(g) > 0 ? 0.29 : 0.1) * r; return [x, 0.018 + 0.105 * (1 - r * r) ** 0.8 + 0.012 * exp(-(((abs(x) - 0.13) / 0.022) ** 2)) * (1 - r), z + 0.1 * smooth(0.8, 1, abs(x) / 0.3)]; }, (u, v) => [0, u, 0, v]);
    b.sheet(16, 30, (u, v) => { const g = v * TAU, r = u; return [cos(g) * 0.215 * r, 0.02 + 0.075 * (1 - r * r) ** 0.8 + 0.02 * exp(-((cos(g) * r) ** 2) / 0.02) * (1 - r), 0.06 + sin(g) * 0.2 * r]; }, (u, v) => [1, u, 0, v]);
    b.spine([0, 0.03, 0.22], [0, 0.022, 0.62], 0.018, [2, 0.5, 0, 0], [0, 0, 0], 8, 7);
    for (const s of [-1, 1] as const) {
      b.spine([s * 0.27, 0.022, -0.1], [s * 0.345, 0.012, 0.16], 0.02, [2, 0.5, s, 0], [s * 0.02, 0, 0], 8, 6);
      for (let i = 0; i < 6; i++) { const g = mix(-0.25, 1.2, i / 5), x = cos(g) * 0.205, z = 0.06 + sin(g) * 0.19; b.spine([s * x, 0.022, z], [s * (x + 0.075 * cos(g)), 0.012, z + 0.075 * sin(g) + 0.05], 0.011, [2, 0.7, s, i], [0, 0, 0], 4, 5); }
      b.ball([s * 0.13, 0.085, -0.17], [0.012, 0.012, 0.02], [3, 0, s, 0], 8);
      for (let i = 0; i < 5; i++) b.spine([s * 0.09, 0.03, -0.27 + 0.055 * i], [s * (0.215 + 0.012 * i), 0.0, -0.3 + 0.075 * i], 0.01, (t) => [4, t, s, i], [0, 0.03, 0], 5, 5);
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ if(rig.x>3.5){ float a=iVar.z*6.2832+rig.w*1.3+(rig.z>0.?0.:3.1416); p.z+=rig.y*.03*sin(a); p.y+=rig.y*.02*max(0.,cos(a)); } p.x+=smoothstep(.2,.7,p.z)*.03*sin(uTime*1.1+iVar.y*30.); return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*40.), near=smoothstep(.9,.25,dist); vec3 a=mix(vec3(.16,.115,.055),vec3(.12,.11,.06),vVar.y), c=a*(.7+.6*n); s.rough=.4; s.f0=.045; if(vRig.x<.5) c=mix(c,a*.45,smoothstep(.03,.0,abs(abs(vL.x)-.13))*.6*step(vRig.y,.85)); else if(vRig.x<1.5){ float g=abs(fract(atan(vL.z-.02,abs(vL.x))*3.4)-.5); c*=.65+.6*smoothstep(.02,.14,g); s.n=bump(s.n,smoothstep(.0,.2,g)*.004,near); } else if(vRig.x<2.5) c*=1.25; else if(vRig.x<3.5){ c=vec3(.015); s.rough=.12; }
  c=mix(c,vec3(.13,.11,.06),smoothstep(.55,.75,vnoise(vL.xz*14.+vVar.y*9.))*.5); s.alb=c; s.ao=mix(.5,1.,smoothstep(.0,.05,vL.y)); }`,
};

/** Tullimonstrum: corpo a siluro, occhi su un'asta di traverso, proboscide con la pinza. Il muso della proboscide è a -z. */
const tullimonstrum: Anatomy = {
  grounded: false, lods: [1, 0.6, 0.35],
  build(b) {
    const Z0 = -0.2, Z1 = 0.42, r = (t: number) => smooth(-0.012, 0.05, t) ** 0.7 * curve([0.034, 0.052, 0.064, 0.068, 0.066, 0.058, 0.044, 0.028, 0.012], t);
    b.tube(70, 22, (t) => [0, 0, mix(Z0, Z1, t)], (t) => [r(t) * 0.86, r(t)], (t) => [0, t, 0, 0]);
    // Proboscide: esce davanti, scende, e in fondo si apre in due ganasce con i denti.
    const nose = (t: number): V3 => [0, 0.004 - 0.085 * sin(t * PI * 0.62) + 0.045 * t * t, mix(Z0 + 0.02, -0.455, t)];
    b.tube(34, 12, nose, (t) => mix(0.0175, 0.0088, smooth(0, 0.35, t)), (t) => [1, t, 0, 0]);
    const e = nose(1);
    for (const s of [-1, 1] as const) {
      const at = (t: number): V3 => [0, e[1] + s * (0.004 + 0.021 * sin(t * PI * 0.82)), e[2] - 0.062 * t + 0.004];
      b.tube(12, 9, at, (t) => [0.0105 * (1 - 0.7 * t), 0.0072 * (1 - 0.6 * t)], (t) => [1, 1, s, t], [1, 0, 0]);
      for (let i = 0; i < 7; i++) { const p = at(0.2 + 0.11 * i); b.spine(p, [p[0], p[1] - s * 0.0105, p[2] + 0.001], 0.0019, [4, 0, s, 0], [0, 0, 0], 3, 4); }
      b.tube(8, 7, (t) => [s * 0.098 * t, r(0.18) * 0.93 + 0.016 * t, -0.105 - 0.008 * t], (t) => 0.0058 * (1 + 0.3 * t), (t) => [2, t, s, 0]); b.ball([s * 0.103, r(0.18) * 0.93 + 0.017, -0.115], [0.0145, 0.0135, 0.0155], [3, 0, s, 0], 12);
      // Coda: due falde diseguali, sopra e sotto.
      b.sheet(12, 12, (u, v) => { const l = (s > 0 ? 0.112 : 0.09) * u, z = mix(0.235, 0.43, v) + (0.075 + 0.05 * v) * u; return [0.002 * sin(v * 9), s * (r((mix(0.235, 0.43, v) - Z0) / (Z1 - Z0)) * 0.85 + l * sin(PI * (0.22 + 0.7 * v)) ** 0.7), z]; }, (u, v) => [5, u, s, v]);
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float t=p.z+.5, ph=iVar.z*6.2832; if(rig.x>.5&&rig.x<1.5||rig.x>3.5&&rig.x<4.5){ float k=rig.x<1.5?rig.y:1.; k*=k; p.x+=k*.05*sin(uTime*.9+iVar.y*40.); p.y+=k*(.03*sin(uTime*.63+iVar.y*25.)+rig.z*.0*k); if(rig.z!=0.){ float o=.5+.5*sin(uTime*.8+iVar.y*60.); p.y+=rig.z*.007*o*(rig.x<1.5?rig.w:.6); } }
  p.x+=iVar.w*.075*smoothstep(.3,1.05,t)*sin(ph-t*5.); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, d=sin(vT.y*6.2832), n=vnoise(vL.zy*36.+vVar.y*30.), near=smoothstep(1.6,.35,dist); vec3 back=mix(vec3(.15,.09,.075),vec3(.1,.095,.08),smoothstep(.3,.7,vVar.y)), belly=vec3(.36,.27,.21), c=mix(belly,back,smoothstep(-.6,.4,d)); s.rough=.3; s.f0=.045; s.sss=c*.35;
  if(vRig.x<.5){ float f=fract(t*24.); c*=(.8+.4*n)*(1.-.32*smoothstep(.2,.0,min(f,1.-f))); c=mix(c,back*.45,smoothstep(.6,.72,n)*smoothstep(.0,.5,d)*.6); s.n=bump(s.n,sin(f*3.1416)*.004,near); }
  else if(vRig.x<1.5) c=mix(back*1.2,belly,.35)*(.8+.35*step(.4,fract(t*22.))); else if(vRig.x<2.5) c=back*.9; else if(vRig.x<3.5){ c=vec3(.014,.012,.016); s.rough=.07; s.f0=.06; } else if(vRig.x<4.5) c=vec3(.5,.42,.3); else { c=mix(back*1.2,belly*.7,.35)*(.65+.5*smoothstep(.2,.8,abs(sin(vRig.w*32.)))); thin=.7; s.sss=c*.6; } s.alb=c; }`,
};

/** Essexella: un anemone col corpo a sacco, piantato nel fango per la base rigonfia. */
const essexella: Anatomy = {
  grounded: true, lods: [1, 0.6, 0.35],
  build(b, rnd) {
    const ph = rnd() * TAU, H = 0.66, r = (t: number) => curve([0.2, 0.225, 0.2, 0.175, 0.165, 0.17, 0.185], t);
    b.sheet(26, 34, (u, v) => { const g = v * TAU, k = r(u) * (1 + 0.035 * cos(g * 12 + ph) * smooth(0.05, 0.3, u)); return [cos(g) * k, -0.06 + H * u, sin(g) * k]; }, (u, v) => [0, u, 0, v]);
    b.sheet(8, 34, (u, v) => { const g = v * TAU, k = r(1) * (1 - u); return [cos(g) * k, H - 0.06 + 0.03 * sin(u * PI) - 0.05 * u * u, sin(g) * k]; }, (u, v) => [1, u, 0, v]);
    const n = b.q < 0.5 ? 13 : 26;
    for (let i = 0; i < n; i++) { const g = (i / n) * TAU + 0.12 * (rnd() - 0.5), o = i % 2, l = (o ? 0.3 : 0.38) * (0.8 + 0.4 * rnd()), k = r(1) * (o ? 0.97 : 0.8), c = 0.5 + 0.5 * rnd(); b.tube(11, 6, (t) => [cos(g) * (k + l * (0.62 * t + 0.2 * t * t)), H - 0.055 + l * (0.85 * t - c * 0.75 * t * t), sin(g) * (k + l * (0.62 * t + 0.2 * t * t))], (t) => 0.0135 * (1 - 0.72 * t), (t) => [2, t, i, H]); }
  },
  deform: SWAY + /* glsl */ `vec3 deform(vec3 p){ float h=clamp(p.y,0.,1.); vec2 w=surge(.1)*h*h; if(rig.x>1.5) w+=rig.y*rig.y*(surge(.22)+.035*vec2(sin(uTime*1.3+rig.z*1.9),cos(uTime*1.1+rig.z*2.7))); p.xz+=w; p.y*=1.+.03*sin(uTime*.4+iVar.y*30.); return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ vec3 a=vVar.y<.5?vec3(.36,.2,.15):vec3(.3,.23,.15); float n=vnoise(vec2(vT.y*20.,vT.x*14.)); s.rough=.35; vec3 c=a*(.75+.5*n); if(vRig.x<.5){ c*=.72+.4*(.5+.5*cos(vT.y*6.2832*12.)); c=mix(vec3(.14,.115,.08),c,smoothstep(.04,.3,vL.y+(n-.5)*.12)); } else if(vRig.x<1.5) c=mix(c*1.1,vec3(.1,.04,.035),smoothstep(.6,.95,vRig.y)); else c=mix(a*1.05,vec3(.55,.42,.3),vRig.y)*(.85+.3*step(.5,fract(vRig.y*7.))); s.alb=c; s.sss=c*.6; thin=.35; s.ao=mix(.45,1.,smoothstep(.0,.2,vL.y)); }`,
};

/** Bandringa da piccola: metà del corpo è un muso piatto a spatola, la bocca sta sotto. */
const bandringa = pesce({
  wide: [0.024, 0.036, 0.031, 0.021, 0.018, 0.024, 0.044, 0.05, 0.047, 0.042, 0.035, 0.026, 0.018, 0.01], high: [0.004, 0.0058, 0.0062, 0.0066, 0.0085, 0.017, 0.034, 0.041, 0.041, 0.037, 0.031, 0.024, 0.017, 0.012], low: 0.86, end: 0.3, tail: [0.2, 0.06, 0.12], eye: [0.46, 0.5, 0.0105], thick: 0.0045, square: 2.2, stiff: 0.45,
  fins: [[0.02, 'su', 0.075, 0.07, 0.055, 0.075], [0.16, 'su', 0.065, 0.055, 0.05, 0.06], [-0.02, 'petto', 0.06, 0.1, 0.055, 0], [0.13, 'ventre', 0.05, 0.05, 0.04, 0], [0.21, 'giu', 0.045, 0.045, 0.045, 0]],
  tone: `vec3 back=mix(vec3(.15,.125,.085),vec3(.12,.12,.09),smoothstep(.3,.7,vVar.y)), belly=vec3(.46,.4,.3);`,
  skin: `float g=vnoise(vec2(t*220.,vT.y*90.)); c*=.85+.3*g*near; c=mix(c,back*.5,smoothstep(.55,.75,vnoise(vec2(t*13.,vT.y*8.)+vVar.y*20.))*smoothstep(-.1,.5,d)*.7); // Pori dei sensori elettrici sul muso.
    vec2 q=vec2(t*95.,vT.y*26.); q.x+=.5*floor(q.y); c*=1.-.6*smoothstep(.24,.12,length(fract(q)-.5))*smoothstep(.44,.4,t)*near; for(int i=0;i<5;i++){ float gl=t-.565-.018*float(i); c=mix(c,back*.25,smoothstep(.0035,.0,abs(gl))*smoothstep(.55,.3,abs(d+.1))*.9); } c=mix(c,vec3(.05,.02,.02),smoothstep(.012,.0,abs(t-.475))*smoothstep(-.72,-.85,d)); s.n=bump(s.n,g*.0012,near);`,
});

export const CARBONIFERO = { lepidodendro, sigillaria, palo, calamite, psaronius, medullosa, felce, ceppo, affogato, caduto, paglia, hylonomus, arthropleura, meganeura, stenodictya, necymylacris, euproops, tullimonstrum, essexella, bandringa };
