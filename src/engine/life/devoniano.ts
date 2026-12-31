import { abs, cos, cross, curve, exp, max, min, mix, PI, sin, smooth, sqrt, unit, type Anatomy, type Build, type V3 } from '../anatomy';
import { FACE, fangs, jaw, pesce, RHOMBS, ROUNDS, type Fish } from './pesci';

/** Bosco, estuario e scogliera del Devoniano: Red Hill in Pennsylvania, Miguasha nel Québec, Gogo in Australia. */
const TAU = 2 * PI;

// ————— Bosco

/** Il vento piega il tronco intero, poi i rami, poi le fronde; `k` è quanto è flessibile la pianta. */
export const WIND = (k: number) => /* glsl */ `vec3 toBody(vec3 w){ return rot(vec4(-iQuat.xyz,iQuat.w),w); }
vec3 deform(vec3 p){ float a=uTime*.8+dot(iPos.xz,vec2(.05,.03))+iVar.y*6., g=.6+.4*sin(uTime*.23+dot(iPos.xz,vec2(.021,.013))); vec3 w=vec3(sin(a)+.4*sin(a*2.3),0.,.6*sin(a*.83+1.)); w*=.0035*p.y*p.y;
  if(rig.x>.5){ float f=rig.y*rig.y, b=uTime*1.7+rig.w*1.9+iVar.y*20.; w.y+=.0045*f*sin(b); w.x+=.0025*f*sin(b*.7+1.); if(rig.x>1.5) w.y+=.0022*uv.x*sin(uTime*4.1+rig.w*5.+p.x*40.); } return p+toBody(w*g*${k.toFixed(1)}); }`;

/**
 * Fronde di Archaeopteris: rametti piatti ai due lati di un asse, ciascuno con due file di foglie a ventaglio.
 * Si disegnano bucando un foglio; quando le foglie diventano più piccole di un pixel si passa ai rametti, poi alla sagoma.
 */
const FROND = /* glsl */ `
bool leafy(vec2 p, float px){ float a=abs(p.y), odd=p.y<0.?.5:0., X=(p.x-a*.75)/.17+odd, i=floor(X), f=X-i-.5, u=clamp((i+.5-odd)*.17/2.4,.001,.999); if(a<.011+px*.4&&p.x<2.34) return true;
  // Ogni rametto ha la sua lunghezza: il contorno della fronda viene da solo, dentellato.
  float o=.5*pow(sin(PI*pow(u,.62)),.7)*(.86+.28*hash12(vec2(i,odd*9.+3.))), tip=1.-a/o; if(tip<0.) return false; if(px>.075) return tip>.06; float env=min(1.,1.9*pow(tip,.55)); if(px>.03) return abs(f)<.36*env;
  float k=abs(f)*2./(env*.9), c=fract(a/.1+(f<0.?.5:0.)), e=(c-.22-.5*k)/(.07+.27*k); return k<.09||(abs(e)<1.&&k<1.-.22*e*e); }
bool hollow(vec2 t, vec4 r, vec2 px){ if(r.x<1.5) return false; float y=t.y-.5, w=max(px.x*2.4,px.y); if(r.x<2.5) return !leafy(vec2(t.x*2.4,y),w);
  // Un ramo intero in un foglio solo, per chi guarda da lontano e per le ombre.
  float a=abs(y), u=clamp(t.x,.001,.999), o=.5*pow(sin(PI*pow(u,.72)),.6); if(a>o) return true; if(a<.012) return false;
  float x=(t.x*1.05-a*.6)/.19+(y<0.?.5:0.); return !leafy(vec2(a/o*2.4,fract(x)-.5),w*4.8); }`;
const BARK = /* glsl */ `vec3 bark(inout Surf s, float dist, vec3 tint){ float y=vRig.y*vSize, a=vT.y*13., near=smoothstep(22.,4.,dist), fine=smoothstep(7.,1.5,dist); vec2 w=vec2(vnoise(vec2(a*.9,y*1.3))-.5,vnoise(vec2(a*1.1+9.,y*.9))-.5);
  // Creste allungate e intrecciate, poi scaglie più piccole, poi la fibra.
  vec3 v=voro(vec2(a+w.x*1.6,y*.95+w.y*1.8),2.), v2=voro(vec2(a*2.7+w.y*2.,y*3.1),5.); float rg=smoothstep(.0,.3,v.x), sc=smoothstep(.0,.16,v2.x), f=vnoise(vec2(a*19.,y*7.))*.6+vnoise(vec2(a*43.,y*19.))*.4, hue=v.y;
  s.n=bump(s.n,(rg*.03+sc*.007*near+f*.004*fine)/vSize,near); s.rough=.92; s.f0=.025; s.ao*=mix(1.,mix(.45,1.,rg),near); return tint*mix(.8,1.2,hue)*mix(.3,1.,mix(.75,rg,near))*mix(.75,1.,sc)*(.62+.72*f); }`;

/** Il primo grande albero: tronco di legno vero, come una conifera, ma con fronde da felce e spore al posto dei semi. */
const archaeopteris: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.16],
  build(b, rnd) {
    const far = b.q < 0.3, near = b.q > 0.8, ph = rnd() * TAU, lx = (rnd() - 0.5) * 0.05, lz = (rnd() - 0.5) * 0.05, base = 0.3 + 0.12 * rnd(), wide = 0.19 + 0.05 * rnd();
    const trunk = (t: number): V3 => [lx * t * t + 0.004 * sin(t * 8 + ph), t * 0.975 - 0.012, lz * t * t + 0.004 * sin(t * 7 + ph * 2)];
    b.tube(34, 22, trunk, (t, a) => (0.0185 * (1 - t) ** 0.85 + 0.0012) * (1 + (0.95 + 0.4 * sin(a * 5 + ph)) * exp(-t / 0.014)), (t) => [0, t, 0, 0], [1, 0, 0.01]);
    if (!far) for (let i = 0; i < 7; i++) { const g = (i / 7) * TAU + 0.6 * rnd(), l = 0.045 + 0.035 * rnd(), turn = (rnd() - 0.5) * 0.9; b.tube(8, 7, (t) => { const k = g + turn * t, r = 0.016 + l * t; return [cos(k) * r, 0.0085 - 0.016 * t ** 1.5, sin(k) * r]; }, (t) => 0.0075 * (1 - 0.75 * t), (t) => [0, 0.02 * t, 0, 1]); }
    // Monconi dei rami bassi, caduti con l'età.
    if (near) for (let i = 0; i < 9; i++) { const y = mix(0.1, base, rnd()), g = rnd() * TAU, c = trunk(y / 0.975), l = 0.012 + 0.03 * rnd(); b.tube(4, 5, (t) => [c[0] + cos(g) * (0.012 + l * t), c[1] + 0.4 * l * t, c[2] + sin(g) * (0.012 + l * t)], (t) => 0.0032 * (1 - 0.5 * t), (t) => [0, y, t, 2]); }
    const N = far ? 26 : 46;
    for (let i = 0; i < N; i++) {
      const k = (i + 0.5) / N, y = mix(base, 0.972, k ** 0.92), g = i * 2.39996 + ph, c = trunk(y / 0.975), l = (wide * (1 - k) ** 0.72 * (0.55 + 0.45 * smooth(0, 0.14, k)) + 0.022) * (0.78 + 0.4 * rnd()), rise = mix(0.12, 1.05, k ** 1.3) + 0.15 * (rnd() - 0.5), sag = 0.3 * (1 - k);
      const dir: V3 = [cos(g) * cos(rise), sin(rise), sin(g) * cos(rise)], limb = (t: number): V3 => [c[0] + dir[0] * l * t, c[1] + dir[1] * l * t - sag * l * t * t, c[2] + dir[2] * l * t], across: V3 = [-sin(g), 0, cos(g)];
      if (far) { b.sheet(12, 12, (u, v) => { const p = limb(0.06 + 1.12 * u), w = (v - 0.5) * l * 1.05; return [p[0] + across[0] * w, p[1] - Math.abs(w) * 0.55 - 0.1 * l * u * u, p[2] + across[2] * w]; }, (u) => [3, u, 0, i]); continue; }
      b.tube(7, 5, limb, (t) => (0.0014 + 0.018 * l) * (1 - 0.82 * t), (t) => [1, t, 0, i], [0.01, 1, 0.01]);
      const M = max(4, Math.round((near ? 15 : 9) * (0.45 + (0.55 * l) / 0.2)));
      for (let j = 0; j <= M; j++) {
        const t = mix(0.16, 1, (j + 0.5 * rnd()) / M), end = j === M, side = j % 2 ? 1 : -1, f = limb(min(1, t)), turn = end ? 0 : side * (0.95 - 0.35 * t + 0.25 * (rnd() - 0.5)), fl = (0.026 + 0.3 * l * (1 - 0.5 * t)) * (near ? 1 : 1.28) * (0.85 + 0.3 * rnd());
        const out = unit([cos(g + turn), 0.35 * sin(rise) - 0.12 + 0.3 * (rnd() - 0.5), sin(g + turn)]), flat = unit(cross(out, [0.5 * (rnd() - 0.5), 1, 0.5 * (rnd() - 0.5)])), fw = fl * 0.44, dip = 0.22 + 0.25 * rnd(), id = i * 16 + j;
        b.sheet(3, 2, (u, v) => { const w = (v - 0.5) * fw; return [f[0] + out[0] * fl * u + flat[0] * w, f[1] + out[1] * fl * u + flat[1] * w - dip * fl * u * u - Math.abs(w) * 0.18, f[2] + out[2] * fl * u + flat[2] * w]; }, (u) => [2, mix(t, 1, 0.3 * u), side, id]);
      }
    }
  },
  deform: WIND(1), hollow: FROND,
  surface: BARK + /* glsl */ `void liveSurface(inout Surf s, float dist){ if(vRig.x<1.5){ s.alb=bark(s,dist,mix(vec3(.17,.128,.095),vec3(.135,.115,.095),vVar.y)); if(vRig.x<.5){ float y=vRig.y*vSize; float ms=smoothstep(.52,.8,vnoise(vec2(vT.y*6.,y*.7)+vVar.y*9.)*.75+.4*exp(-y*.7))*step(vRig.z,.01); s.alb=mix(s.alb,vec3(.052,.062,.024)*(.4+1.1*vnoise(vec2(vT.y*70.,y*17.))),ms*.6); s.ao=mix(.55,1.,smoothstep(.0,.9,y)); } s.ao*=.8; return; }
  float h=hash12(vec2(vRig.w,floor(vVar.y*99.))), a=abs(vT.y-.5), n=vnoise(vT*vec2(60.,26.)+vRig.w); vec3 g=mix(vec3(.045,.085,.016),vec3(.088,.125,.026),.45*h+.55*vVar.y); g=mix(g,vec3(.17,.14,.035),smoothstep(.86,.99,h)*.8); s.alb=g*(.72+.5*n); s.alb=mix(vec3(.11,.075,.035),s.alb,smoothstep(.008,.022,a)); s.rough=.8; s.f0=.018; s.sss=g*3.; thin=.9; s.ao=mix(.42,1.,vRig.y)*mix(.75,1.,smoothstep(.3,.8,vL.y)); }`,
};

/** Cespuglio delle rive: fronde senza lamine, fatte solo di rametti che si dividono. */
const rhacophyton: Anatomy = {
  grounded: false, lods: [1, 0.6, 0.4],
  build(b, rnd) {
    const N = b.q > 0.8 ? 20 : b.q > 0.5 ? 13 : 7;
    for (let i = 0; i < N; i++) {
      const g = i * 2.39996 + rnd(), lie = mix(0.15, 1.15, sqrt((i + 0.4) / N)), l = (0.75 + 0.4 * rnd()) * (1 - 0.12 * lie), w = 0.3 * l * (b.q > 0.5 ? 1 : 1.35), arch = 0.5 + 0.5 * rnd(), twist = (rnd() - 0.5) * 1.1, r0 = 0.05 * sqrt(i / N);
      const at = (t: number): [number, number] => { const e = PI / 2 - lie * (0.35 + 0.5 * t) - arch * 0.55 * t * t; return [l * t * cos(e), l * t * sin(e)]; }, across: V3 = [-sin(g) * cos(twist), sin(twist), cos(g) * cos(twist)];
      b.tube(9, 5, (t) => { const [h, y] = at(t); return [cos(g) * (r0 + h), y - 0.02, sin(g) * (r0 + h)]; }, (t) => 0.0085 * (1 - 0.8 * t), (t) => [1, 0.5 * t, 0, i], [0.3, 0.2, 1]);
      b.sheet(9, 3, (u, v) => { const t = 0.12 + 0.88 * u, [h, y] = at(t), c = (v - 0.5) * w; return [cos(g) * (r0 + h) + across[0] * c, y - 0.02 + across[1] * c - 0.35 * Math.abs(c), sin(g) * (r0 + h) + across[2] * c]; }, (u) => [2, u, 0, i]);
    }
  },
  deform: WIND(9),
  hollow: /* glsl */ `bool hollow(vec2 t, vec4 r, vec2 px){ if(r.x<1.5) return false; float y=t.y-.5, a=abs(y), x=t.x*3.2, w=max(px.x*3.2,px.y), o=.5*pow(sin(PI*pow(clamp(t.x,.001,.999),.55)),.8); if(a>o) return true; float f=fract((x-a*.55)/.2+(y<0.?.5:0.))-.5; if(w>.06) return abs(f)>.27;
    // Ogni rametto si biforca due volte: linee sottili, niente foglie.
    float c=fract(a/.13+(f<0.?.5:0.)), k=abs(f); if(w>.02) return k>.2; float th=.05+w*2.; return !(k<th||abs(c-.2-k*1.3)<th*1.5&&k<.36||abs(c-.42-(k-.2)*2.6)<th*1.6&&k>.18&&k<.44); }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float h=hash12(vec2(vRig.w,floor(vVar.y*99.))), n=vnoise(vT*vec2(40.,20.)+vRig.w*3.); vec3 g=mix(vec3(.085,.12,.026),vec3(.14,.135,.035),h*.6+.4*vVar.y); g=mix(g,vec3(.2,.115,.04),smoothstep(.75,.95,h)*.7); s.alb=g*(.65+.6*n); if(vRig.x<1.5) s.alb=mix(vec3(.13,.08,.04),g,vRig.y); s.rough=.85; s.f0=.02; s.sss=g*2.; thin=.7; s.ao=mix(.4,1.,smoothstep(.0,.55,vL.y)); }`,
};

/** Ciò che resta in piedi dopo un incendio: un tronco spezzato in cima, carbonizzato a quadretti. */
const bruciato: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.25],
  build(b, rnd) {
    const ph = rnd() * TAU, lean = (rnd() - 0.5) * 0.16, at = (t: number): V3 => [lean * t * t, t * 0.92 - 0.012, 0.02 * sin(t * 5 + ph)], rad = (t: number, a: number) => mix(0.05, 0.027, t) * (1 + 0.09 * sin(3 * a + ph) + 0.05 * sin(7 * a + t * 9)) * (1 + 0.9 * exp(-t / 0.02));
    b.sheet(40, 26, (u, v) => { const a = v * TAU, torn = 0.09 * (0.5 + 0.5 * sin(a * 2 + ph)) + 0.05 * Math.abs(sin(a * 5.5 + ph * 3)), t = u * (1 - torn), c = at(t), r = rad(t, a); return [c[0] + cos(a) * r, c[1], c[2] + sin(a) * r]; }, (u) => [0, u, 0, 0]);
    // L'interno cavo si vede dallo squarcio.
    b.sheet(10, 14, (u, v) => { const a = v * TAU, torn = 0.09 * (0.5 + 0.5 * sin(a * 2 + ph)) + 0.05 * Math.abs(sin(a * 5.5 + ph * 3)), t = (1 - torn) * mix(1, 0.8, u), c = at(t), r = rad(t, a) * mix(0.97, 0.35, u); return [c[0] + cos(a) * r, c[1], c[2] + sin(a) * r]; }, (u) => [0, 1 - 0.2 * u, 1, 0]);
    for (let i = 0; i < 6; i++) { const y = mix(0.3, 0.85, rnd()), g = rnd() * TAU, l = 0.05 + 0.12 * rnd() ** 2, c = at(y); b.tube(6, 6, (t) => [c[0] + cos(g) * (0.02 + l * t), c[1] + l * (0.5 * t + 0.2 * t * t), c[2] + sin(g) * (0.02 + l * t)], (t) => 0.0105 * (1 - 0.65 * t), (t) => [0, y, t, 1]); }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float y=vL.y*vSize, near=smoothstep(14.,2.,dist); vec2 q=vec2(vT.y*17.+1.8*vnoise(vec2(vT.y*9.,y*2.)),y*4.2+2.4*vnoise(vec2(vT.y*13.,y*1.7))); vec3 v=voro(q,1.); float pl=smoothstep(.0,.13,v.x), n=vnoise(vec2(vT.y*60.,y*30.)); s.alb=mix(vec3(.011),vec3(.02,.019,.019),pl)*(.6+.8*n); float ash=smoothstep(.55,.8,vnoise(vec2(vT.y*5.,y*.7)+vVar.y*20.)); s.alb=mix(s.alb,vec3(.13,.125,.12)*(.6+.6*n),ash*.22*pl); s.rough=mix(.75,.42,pl*(1.-ash)); s.f0=.045; s.n=bump(s.n,(pl*.008+n*.004)/vSize,near); s.ao=mix(.5,1.,smoothstep(.0,.6,y))*(vRig.z>.5?.6:1.); }`,
};

/** Un tronco caduto, disteso: nel bosco o sul fondo dell'estuario, dove il fiume li porta. */
const tronco: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.3],
  build(b, rnd) {
    const ph = rnd() * TAU, bow = (rnd() - 0.5) * 0.08, at = (t: number): V3 => [bow * sin(t * PI), 0.028 + 0.008 * sin(t * 4 + ph), t - 0.5], rad = (t: number, a: number) => mix(0.05, 0.03, t) * (1 + 0.07 * sin(3 * a + ph + 2 * t) + 0.03 * sin(8 * a)) * (1 - 0.35 * smooth(0.97, 1, t) - 0.2 * smooth(0.02, 0, t));
    b.tube(40, 20, at, rad, (t) => [0, t, 0, 0]);
    for (const e of [0, 1]) b.sheet(4, 20, (u, v) => { const a = v * TAU, c = at(e), r = rad(e, a) * (1 - u); return [c[0] + cos(a) * r * (e ? 1 : -1), c[1] + sin(a) * r, c[2] + (e ? -1 : 1) * 0.02 * sin(u * PI) * (1 + 0.5 * sin(a * 3))]; }, (u) => [1, u, e, 0]);
    for (let i = 0; i < 5; i++) { const t0 = mix(0.35, 0.95, rnd()), g = mix(-0.3, PI + 0.3, rnd()), l = 0.04 + 0.13 * rnd() ** 2, c = at(t0); b.tube(6, 6, (t) => [c[0] + cos(g) * (0.02 + l * t), c[1] + sin(g) * (0.02 + l * t), c[2] + l * 0.7 * t], (t) => 0.0095 * (1 - 0.6 * t), (t) => [0, t0, t, 1]); }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: BARK + /* glsl */ `void liveSurface(inout Surf s, float dist){ float sub=smoothstep(.1,-.3,vW.y), up=smoothstep(.1,.8,s.n.y), n=vnoise(vW.xz*7.+vW.y*5.); if(vRig.x<.5) s.alb=bark(s,dist,vec3(.115,.09,.068)); else { float r=vT.x; s.alb=vec3(.2,.14,.085)*(.6+.35*sin(r*70.+n*3.)*step(r,.95))*(.7+.5*n); s.rough=.85; }
  s.alb=mix(s.alb,vec3(.045,.07,.018)*(.6+.8*n),up*smoothstep(.35,.65,n)*.8*(1.-sub)); s.alb=mix(s.alb,vec3(.11,.095,.065)*(.6+.7*n),up*sub*.75); s.ao=mix(.45,1.,smoothstep(.0,.05,vL.y)); }`,
};

/** Fronde cadute: l'albero lasciava andare interi rami, e il suolo se ne copriva. */
const fronda: Anatomy = {
  grounded: true, lods: [1, 0.6, 0.3],
  build(b, rnd) { const bend = (rnd() - 0.5) * 0.4; b.sheet(8, 4, (u, v) => { const w = v - 0.5, z = u - 0.5; return [w * 0.44 + bend * z * z, 0.05 + 0.05 * Math.abs(w) + 0.022 * sin(u * 9 + w * 6), z]; }, [2, 0, 0, 0]); },
  deform: `vec3 deform(vec3 p){ return p; }`, hollow: FROND,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vT*vec2(50.,24.)); vec3 g=vVar.y<.18?vec3(.09,.105,.028):mix(vec3(.2,.115,.045),vec3(.11,.062,.032),smoothstep(.3,.9,vVar.y)); s.alb=g*(.6+.7*n); s.rough=.8; s.f0=.03; thin=.15; s.ao=.8; }`,
};

// ————— Fiume

/** Squame tonde su un corpo da agguato: comune ai tristicopteridi, Eusthenopteron e Hyneria. */
const TRISTICO = (f: string, g: string, gill: string) => `${ROUNDS(f, g)} float head=smoothstep(${gill},${gill}-.012,t); vec3 v=voro(vec2(t*19.+vRig.w*9.,vRig.w>1.?vRig.z*1.7:vT.y*8.),4.); float plate=smoothstep(.0,.045,v.x), pit=vnoise(vec2(t*170.,vT.y*90.));
    c*=mix(1.,mix(mix(.42,1.,seam)*(.88+.2*ray),mix(.45,1.,plate)*(.75+.4*pit),head),near*.9)*(.7+.55*n);`;

/** Il predatore del fiume, fino a tre metri. Del corpo si hanno soprattutto ossa del capo, spalle e squame: il resto segue Eusthenopteron. */
const hyneria = pesce({
  wide: [0.04, 0.066, 0.078, 0.085, 0.088, 0.086, 0.078, 0.064, 0.047, 0.031, 0.017], high: [0.026, 0.05, 0.068, 0.082, 0.09, 0.092, 0.087, 0.075, 0.059, 0.046, 0.038], low: 0.95, end: 0.33, tail: [0.12, 0.115, 0.125, 0.115], eye: [0.07, 0.6, 0.0085], thick: 0.006, chin: 0.3, square: 2.3,
  fins: [[0.06, 'su', 0.055, 0.07, 0.06, 0, 0.3], [0.17, 'su', 0.075, 0.09, 0.07, 0, 0.38], [0.17, 'giu', 0.07, 0.085, 0.07, 0, 0.38], [-0.2, 'petto', 0.06, 0.12, 0.07, 0, 0.5], [0.06, 'ventre', 0.05, 0.085, 0.06, 0, 0.5]],
  more(b, o) { fangs(b, o, jaw(b, o, { to: 0.2, open: 0.03 }), 13, 0.009); },
  tone: `vec3 back=mix(vec3(.082,.07,.036),vec3(.1,.066,.034),smoothstep(.3,.7,vVar.y)), belly=vec3(.36,.27,.15);`,
  skin: `if(vRig.w>1.) d=-sqrt(max(0.,1.-vRig.z*vRig.z)); ${TRISTICO('46.', '22.', '.245')} c=mix(c,vec3(.03,.026,.016),smoothstep(.5,.68,vnoise(vec2(t*14.,vT.y*9.)+vVar.y*20.))*smoothstep(-.3,.4,d)*.7);
    float gl=t-(.25-.03*d*d); c=mix(c,back*.2,smoothstep(.008,.0,abs(gl))*smoothstep(.8,.5,d)); s.n=bump(s.n,(seam*.0022*(1.-head)+plate*.0025*head+pit*.0006*head),near); s.rough=.3; s.f0=.055;`,
});

/** Placoderma piccolo dal dorso a torre: la piastra mediana sale a punta, la bocca guarda il fondo. */
const turrisaspis = pesce({
  wide: [0.045, 0.085, 0.108, 0.118, 0.112, 0.092, 0.066, 0.046, 0.032, 0.021, 0.011], high: [0.03, 0.075, 0.118, 0.15, 0.155, 0.125, 0.09, 0.066, 0.048, 0.036, 0.029], low: 0.42, end: 0.33, tail: [0.17, 0.07, 0.1], eye: [0.085, 0.42, 0.019], thick: 0.011, square: 2.7, stiff: 0.42,
  fins: [[0.1, 'su', 0.11, 0.065, 0.06, 0], [-0.14, 'petto', 0.06, 0.1, 0.07, 0], [0.06, 'ventre', 0.05, 0.05, 0.05, 0]],
  more(b, o) {
    // Piastra dorsale: triangolare di profilo, tagliente, appena piegata all'indietro.
    b.sheet(20, 18, (u, v) => { const g = v * PI * 2, k = 1 - u, t = 0.305 + cos(g) * 0.125 * k + 0.045 * u, x = sin(g) * 0.052 * k ** 1.25, z = o.z(t); return [x, o.h(0.305) * 0.8 + 0.165 * u ** 0.85, z]; }, (u, v) => [6, 0.3 + 0.2 * u, v * 3, 0]);
    // Angoli della corazza, che escono in fuori sotto le pinne.
    for (const s of [-1, 1] as const) b.spine([s * o.w(0.3) * 0.8, -0.035, o.z(0.3)], [s * 0.185, -0.05, o.z(0.47)], 0.017, [6, 0.4, s, 0], [s * 0.018, 0, 0], 9, 7);
  },
  tone: `vec3 back=mix(vec3(.15,.1,.055),vec3(.12,.1,.07),smoothstep(.3,.7,vVar.y)), belly=vec3(.42,.32,.2);`,
  skin: `float arm=smoothstep(.485,.47,t); vec3 v=voro(vec2(t*10.+.3,vT.y*5.),7.); float plate=smoothstep(.0,.03,v.x), rdg=.5+.5*sin((v.x*46.+t*30.)*2.), tub=smoothstep(.4,.12,voro(vec2(t*80.,vT.y*50.),3.).z);
    c*=mix(1.,mix(.95,mix(.32,1.,plate)*(.75+.35*rdg),arm),near*.9)*(.7+.5*n); c=mix(c,c*1.7+.02,tub*arm*near*.5); float jo=abs(t-.225-.02*d); c=mix(c,back*.2,smoothstep(.01,.004,jo)*smoothstep(-.5,-.2,d)); c=mix(c,vec3(.03,.016,.012),smoothstep(.035,.02,length(vec2(t-.045,(d+.93)*.16)))); s.n=bump(s.n,(tub*.002+plate*.004+rdg*.0012)*arm,near); s.rough=mix(.3,.45,arm);`,
});

/** Quattro zampe, coda con la pinna, otto dita prese da Acanthostega: di Hynerpeton restano le ossa della spalla. */
const hynerpeton = pesce({
  wide: [0.036, 0.062, 0.07, 0.056, 0.06, 0.066, 0.066, 0.058, 0.044, 0.029, 0.015], high: [0.016, 0.034, 0.044, 0.044, 0.05, 0.054, 0.053, 0.048, 0.04, 0.032, 0.026], low: 0.85, end: 0.28, tail: [0.03, 0.03, 0.05, 0.17, 0.62], eye: [0.095, 0.82, 0.0125], thick: 0.006, square: 2.3, lift: 0.052, stiff: 0.2,
  fins: [[0.1, 'su', 0.19, 0.036, 0.05, 0], [0.14, 'giu', 0.15, 0.03, 0.05, 0]],
  more(b, o) {
    for (const s of [-1, 1] as const) for (const i of [0, 1]) {
      const z = i ? 0.075 : -0.235, l = i ? 0.115 : 0.105, x0 = o.w((z + 0.5) / 0.78) * 0.7, back = i ? 0.05 : -0.025;
      const leg = (t: number): V3 => [s * (x0 + l * sin(min(1, t * 1.25) * 1.45)), -0.012 + 0.014 * sin(t * PI) - 0.036 * smooth(0.35, 1, t), z + back * t + (i ? 0.03 : -0.02) * sin(t * PI)], end = leg(1);
      b.tube(16, 9, leg, (t) => { const r = curve([0.026, 0.024, 0.019, 0.017, 0.015, 0.012], t); return [r, r * 0.8]; }, (t) => [7, t * 0.92, s, i]);
      // Piede largo da remare, con le dita aperte a ventaglio.
      b.ball([end[0] + s * 0.012, end[1] + 0.001, end[2]], [0.022, 0.007, 0.022], [7, 0.95, s, i], 9);
      for (let k = 0; k < 8; k++) { const g = mix(-1.25, 1.15, k / 7) + (i ? 0.35 : -0.2), r = 0.036 + 0.012 * sin((k / 7) * PI); b.spine([end[0] + s * 0.016, end[1] + 0.002, end[2] + 0.004 * (k - 3.5)], [end[0] + s * (0.014 + cos(g) * r), end[1] - 0.005, end[2] + sin(g) * r], 0.0048, [7, 1, s, i], [0, 0.004, 0], 5, 5); }
    }
  },
  tone: `vec3 back=mix(vec3(.115,.09,.045),vec3(.085,.08,.05),smoothstep(.3,.7,vVar.y)), belly=vec3(.38,.29,.17);`,
  skin: `float w0=vnoise(vec2(t*120.,vT.y*70.)), fold=.5+.5*sin(t*150.+3.*vnoise(vec2(vT.y*20.,t*30.))), head=smoothstep(.24,.21,t); vec3 v=voro(vec2(t*17.,vT.y*7.),4.); float plate=smoothstep(.0,.05,v.x);
    c*=mix(1.,mix(.72+.35*fold,mix(.6,1.,plate)*(.7+.45*w0),head),near*.8)*(.7+.55*n); float sp=smoothstep(.5,.62,vnoise(vec2(t*23.,vT.y*13.)+vVar.y*20.)); c=mix(c,vec3(.026,.022,.014),sp*smoothstep(-.35,.3,d)*.8); c=mix(c,back*1.9,smoothstep(.62,.72,vnoise(vec2(t*41.,vT.y*23.)))*smoothstep(-.1,.4,d)*.35);
    c=mix(c,vec3(.04,.02,.016),smoothstep(.055,.02,abs(d+.12+t*1.1))*smoothstep(.19,.16,t)*step(.012,t)); s.n=bump(s.n,(fold*.0006*(1.-head)+plate*.0014*head+w0*.0005),near); s.rough=.22; s.f0=.05;`,
});

// ————— Estuario

/** Un metro e mezzo, capo piatto con gli occhi in cima, niente pinne sul dorso; dentro la pinna del petto, le ossa delle dita. */
const elpistostege = pesce({
  wide: [0.024, 0.047, 0.062, 0.067, 0.068, 0.07, 0.069, 0.061, 0.046, 0.03, 0.015], high: [0.011, 0.026, 0.036, 0.044, 0.052, 0.057, 0.057, 0.052, 0.045, 0.038, 0.032], low: 0.82, end: 0.35, tail: [0.075, 0.06, 0.072, 0.06, 0.45], eye: [0.105, 0.93, 0.0088], thick: 0.006, square: 2.5,
  fins: [[0.2, 'giu', 0.06, 0.05, 0.05, 0, 0.3], [-0.255, 'petto', 0.055, 0.125, 0.055, 0, 0.62], [0.075, 'ventre', 0.042, 0.08, 0.05, 0, 0.55]],
  tone: `vec3 back=mix(vec3(.12,.1,.05),vec3(.1,.095,.058),smoothstep(.3,.7,vVar.y)), belly=vec3(.42,.35,.22);`,
  skin: `${RHOMBS('44.', '15.')} float head=smoothstep(.225,.21,t); vec3 v=voro(vec2(t*21.,vT.y*7.),4.); float plate=smoothstep(.0,.045,v.x), pit=smoothstep(.36,.12,length(fract(vec2(t*140.,vT.y*62.))-.5));
    c*=mix(1.,mix(mix(.42,1.,seam),mix(.5,1.,plate)*(1.-.35*pit),head),near*.9)*(.7+.55*n); float bar=smoothstep(.2,.7,sin(t*47.+vVar.y*9.+2.*vnoise(vec2(t*9.,vT.y*5.)))); c=mix(c,vec3(.04,.036,.02),bar*smoothstep(-.4,.3,d)*.55);
    c=mix(c,vec3(.02,.014,.01),smoothstep(.013,.007,length(vec2(t-.17,(abs(d)<.99?acos(clamp(d,-1.,1.))-.36:9.)*.05)))); c=mix(c,vec3(.04,.02,.016),smoothstep(.05,.02,abs(d+.1+t*1.2))*smoothstep(.16,.14,t)); s.n=bump(s.n,(seam*.0018*(1.-head)+plate*.0014*head-pit*.0008*head),near); s.rough=.28; s.f0=.055;`,
});

/** Scatola d'osso su un corpo nudo: occhi e narici in una sola finestra in cima al capo, braccia corazzate con il gomito. */
const bothriolepis = pesce({
  wide: [0.052, 0.088, 0.105, 0.112, 0.108, 0.088, 0.054, 0.038, 0.027, 0.018, 0.01], high: [0.028, 0.06, 0.088, 0.105, 0.108, 0.088, 0.05, 0.039, 0.032, 0.028, 0.026], low: 0.5, end: 0.31, tail: [0.19, 0.055, 0.095], eye: [0.092, 0.975, 0.0115], thick: 0.009, square: 4.2, stiff: 0.5,
  fins: [[0.045, 'su', 0.12, 0.1, 0.06, 0]],
  more(b, o) {
    for (const s of [-1, 1] as const) {
      const at0 = o.z(0.19), arm = (t: number): V3 => t < 0.52 ? [s * (o.w(0.19) * 0.9 + 0.085 * (t / 0.52)), -0.022 - 0.012 * t, at0 + 0.13 * (t / 0.52)] : [s * (o.w(0.19) * 0.9 + 0.085 - 0.01 * ((t - 0.52) / 0.48)), -0.028 - 0.014 * t, at0 + 0.13 + 0.15 * ((t - 0.52) / 0.48)];
      b.tube(34, 12, arm, (t) => { const r = t < 0.52 ? curve([0.017, 0.021, 0.022, 0.02, 0.015], t / 0.52) : 0.0175 * (1 - ((t - 0.52) / 0.48) ** 2.6) + 0.0012; return [r, r * 0.62]; }, (t) => [6, t, 2, s]);
    }
    // La cresta che corre sul dorso della corazza.
    b.tube(16, 8, (t) => [0, o.h(mix(0.2, 0.5, t)) - 0.006, o.z(mix(0.2, 0.5, t))], (t) => { const r = 0.017 * sin(PI * mix(0.06, 0.94, t)); return [r * 1.5, r]; }, (t) => [0, mix(0.2, 0.5, t), 0, 0]);
  },
  tone: `vec3 back=mix(vec3(.16,.115,.062),vec3(.125,.105,.068),smoothstep(.3,.7,vVar.y)), belly=vec3(.44,.36,.24);`,
  skin: `float arm=smoothstep(.53,.52,t); vec3 v=voro(vec2(t*8.5+.2,vT.y*4.+.1),7.), v2=voro(vec2(t*95.,vT.y*46.),2.); float plate=smoothstep(.0,.03,v.x), net=smoothstep(.02,.2,v2.x);
    c*=mix(1.,mix(1.,mix(.32,1.,plate)*mix(1.2,.78,net),arm),near*.9)*(.7+.5*n); c=mix(c,c*.5,smoothstep(.5,.7,vnoise(vec2(t*13.,vT.y*9.)+vVar.y*20.))*.5*smoothstep(-.2,.4,d)); float jo=abs(t-.2-.015*d); c=mix(c,back*.18,smoothstep(.009,.004,jo)*smoothstep(-.6,-.3,d));
    float win=smoothstep(.04,.03,length(vec2((t-.092)*1.3,(1.-d)*.55))); c=mix(c,vec3(.035,.024,.018),win); s.n=bump(s.n,(plate*.004-net*.0012)*arm,near); s.rough=mix(.24,.5,arm); s.sss=c*.25*(1.-arm);`,
});

/** Pinne con dentro omero, radio e ulna; coda a tre punte. */
const eusthenopteron = pesce({
  wide: [0.022, 0.042, 0.053, 0.06, 0.063, 0.062, 0.056, 0.046, 0.034, 0.023, 0.013], high: [0.024, 0.05, 0.067, 0.078, 0.084, 0.084, 0.078, 0.067, 0.053, 0.042, 0.036], low: 1, end: 0.32, tail: [0.13, 0.125, 0.13, 0.13], eye: [0.072, 0.42, 0.0135], thick: 0.006,
  fins: [[0.05, 'su', 0.05, 0.068, 0.06, 0, 0.3], [0.16, 'su', 0.07, 0.092, 0.07, 0, 0.38], [0.16, 'giu', 0.065, 0.088, 0.07, 0, 0.38], [-0.23, 'petto', 0.052, 0.1, 0.06, 0, 0.5], [0.05, 'ventre', 0.045, 0.075, 0.055, 0, 0.5]],
  tone: `vec3 back=mix(vec3(.13,.12,.06),vec3(.15,.11,.055),smoothstep(.3,.7,vVar.y)), belly=vec3(.46,.4,.26);`,
  skin: `${TRISTICO('62.', '30.', '.235')} float bar=smoothstep(.1,.7,sin(t*30.+vVar.y*7.)+.5*n); c=mix(c,back*.4,bar*smoothstep(.0,.6,d)*.5*(1.-head)); ${FACE('.235', '.125')} s.n=bump(s.n,(seam*.002*(1.-head)+plate*.0018*head),near); s.rough=.26; s.f0=.065;`,
});

/** Dipnoo: seconda pinna dorsale lunga quasi un terzo del corpo, pinne pari a foglia, piastre per schiacciare al posto dei denti. */
const scaumenacia = pesce({
  wide: [0.024, 0.044, 0.056, 0.063, 0.065, 0.062, 0.055, 0.045, 0.033, 0.021, 0.011], high: [0.03, 0.06, 0.08, 0.095, 0.104, 0.105, 0.097, 0.082, 0.064, 0.048, 0.038], low: 0.95, end: 0.33, tail: [0.17, 0.05, 0.085], eye: [0.08, 0.4, 0.0125], thick: 0.006,
  fins: [[-0.09, 'su', 0.16, 0.05, 0.04, 0], [0.09, 'su', 0.27, 0.095, 0.07, 0], [0.2, 'giu', 0.045, 0.085, 0.06, 0, 0.4], [-0.24, 'petto', 0.05, 0.145, 0.1, 0, 0.78], [0.1, 'ventre', 0.045, 0.125, 0.1, 0, 0.78]],
  tone: `vec3 back=mix(vec3(.17,.125,.055),vec3(.14,.125,.075),smoothstep(.3,.7,vVar.y)), belly=vec3(.5,.41,.25);`,
  skin: `${ROUNDS('44.', '22.')} float head=smoothstep(.215,.2,t); vec3 v=voro(vec2(t*27.,vT.y*11.),4.); float plate=smoothstep(.0,.05,v.x); c*=mix(1.,mix(mix(.5,1.,seam)*(.88+.2*ray),mix(.5,1.,plate),head),near*.9)*(.72+.5*n); c=mix(c,back*.5,smoothstep(.55,.7,vnoise(vec2(t*19.,vT.y*8.)+vVar.y*20.))*smoothstep(-.2,.5,d)*.5); ${FACE('.215', '.075')} s.n=bump(s.n,(seam*.0024*(1.-head)+plate*.0014*head),near); s.rough=.27; s.f0=.06;`,
});

// ————— Scogliera

/** Pelle nuda, corazza ridotta al capo e alle spalle, coda che finisce a frusta; sulle mascelle due paia di piastre da schiaccianoci. */
const PTICTO: Fish = {
  wide: [0.036, 0.058, 0.066, 0.064, 0.057, 0.048, 0.038, 0.028, 0.018, 0.01, 0.004], high: [0.046, 0.082, 0.096, 0.095, 0.086, 0.074, 0.059, 0.043, 0.029, 0.017, 0.008], low: 0.82, end: 0.43, tail: [0.07, 0.02, 0.022], eye: [0.1, 0.42, 0.0275], thick: 0.011, square: 2.2,
  fins: [[-0.21, 'su', 0.1, 0.13, 0.07, 0.155], [-0.03, 'su', 0.24, 0.042, 0.05, 0], [-0.24, 'petto', 0.075, 0.145, 0.08, 0], [-0.01, 'ventre', 0.06, 0.09, 0.075, 0]],
  more(b, o) { for (const s of [-1, 1] as const) { b.ball([s * 0.0075, o.y(0) - 0.012, -0.4975], [0.0068, 0.0075, 0.007], [4, 0, s, 0], 8); b.ball([s * 0.007, o.y(0) - 0.024, -0.495], [0.0062, 0.006, 0.008], [4, 0, s, 1], 8); } },
  tone: `vec3 back=mix(vec3(.2,.13,.085),vec3(.15,.14,.115),smoothstep(.3,.7,vVar.y)), belly=vec3(.56,.47,.36);`,
  skin: `float arm=smoothstep(.31,.295,t+.03*d); vec3 v=voro(vec2(t*13.+.2,vT.y*5.),7.); float plate=smoothstep(.0,.035,v.x), tub=smoothstep(.4,.12,voro(vec2(t*105.,vT.y*56.),3.).z); c*=mix(1.,mix(.5,1.,plate)*(.95+.1*tub),arm*near*.8)*(.78+.4*n);
    float ln=smoothstep(.05,.0,abs(d-.22)); c=mix(c,back*.45,ln*.6*(1.-arm)); float spt=smoothstep(.56,.66,vnoise(vec2(t*26.,vT.y*15.)+vVar.y*20.))*smoothstep(-.1,.5,d); c=mix(c,vec3(.55,.46,.3),spt*.5); float gl=t-(.215-.03*(d-.1)*(d-.1)); c=mix(c,back*.3,smoothstep(.008,.0,abs(gl))*smoothstep(-.8,-.5,d)*smoothstep(.6,.3,d)); s.n=bump(s.n,(plate*.0026+tub*.0008)*arm,near); s.rough=.25; s.sss=c*.3*(1.-arm);`,
};
const materpiscis = pesce(PTICTO);
/** Una madre mentre il piccolo esce, ancora legato dal cordone: lungo un quarto di lei. */
const parto = pesce({
  ...PTICTO,
  more(b, o) {
    PTICTO.more!(b, o);
    const young: Build = Object.create(b, { sheet: { value: (nu: number, nv: number, f: (u: number, v: number) => V3, rig: Parameters<Build['sheet']>[3]) => b.sheet(nu * 0.6, nv * 0.6, (u, v) => { const p = f(u, v); return [p[0] * 0.27 + 0.012, p[1] * 0.27 - 0.15, p[2] * 0.25 + 0.27]; }, rig) } }) as Build;
    pesce(PTICTO).build(young, () => 0.5);
    b.tube(26, 6, (t) => [0.012 * t + 0.012 * sin(t * 9), mix(-0.045, -0.165, smooth(0, 1, t)) - 0.025 * sin(t * PI), 0.05 + 0.215 * t + 0.025 * sin(t * 7)], () => 0.0042, [5, 0, 0, 0]);
  },
});

/** Artrodiro da un metro e mezzo: capo incernierato sulla corazza delle spalle, lame d'osso al posto dei denti. */
const eastmanosteus = pesce({
  wide: [0.062, 0.098, 0.118, 0.13, 0.13, 0.115, 0.09, 0.064, 0.042, 0.025, 0.013], high: [0.05, 0.094, 0.12, 0.138, 0.143, 0.132, 0.11, 0.084, 0.06, 0.042, 0.034], low: 0.85, end: 0.31, tail: [0.19, 0.12, 0.15], eye: [0.078, 0.36, 0.0185], thick: 0.01, chin: 0.34, square: 2.3, stiff: 0.42,
  fins: [[0.06, 'su', 0.15, 0.085, 0.07, 0], [-0.13, 'petto', 0.1, 0.13, 0.08, 0], [0.09, 'ventre', 0.06, 0.06, 0.05, 0]],
  more(b, o) {
    const j = jaw(b, o, { to: 0.19, open: 0.05 });
    for (const s of [-1, 1] as const) {
      // Due punte davanti, poi un filo tagliente che si affila da solo chiudendo la bocca.
      const x = 0.034 * s, z = o.z(0.02);
      b.spine([x, o.roof(0.03) + 0.014, z], [x * 0.9, o.roof(0.03) - 0.034, z + 0.004], 0.0125, [4, 0, s, 0], [0, 0, -0.003], 8, 7); b.spine([x * 0.7, j.edge(0.02) - 0.01, z + 0.006], [x * 0.7, j.edge(0.02) + 0.03, z + 0.002], 0.0115, [4, 0, s, 0], [0, 0, -0.003], 8, 7);
      for (const up of [1, -1]) b.sheet(16, 3, (u, v) => { const t = mix(0.035, 0.15, u), k = (t - 0.016) / 0.174, y0 = up > 0 ? o.roof(t) + 0.006 : j.edge(k) - 0.006, l = 0.019 * sin(PI * mix(0.18, 1, u)) ** 0.7; return [s * o.w(t) * (0.86 - 0.04 * v), y0 - up * l * v, o.z(t)]; }, [4, 0, s, 0]);
    }
    // Anello d'osso attorno all'occhio.
    for (const s of [-1, 1] as const) { const t = 0.078, y = o.h(t) * 0.36, x = o.w(t) * 0.93; b.tube(24, 6, (u) => { const g = u * TAU; return [s * (x + 0.0035 - 0.006 * abs(sin(g))), y + 0.0205 * sin(g), o.z(t) + 0.0205 * cos(g)]; }, () => 0.0042, [6, 0.1, 0, 0], [1, 0.01, 0]); }
  },
  tone: `vec3 back=mix(vec3(.1,.105,.11),vec3(.12,.1,.082),smoothstep(.3,.7,vVar.y)), belly=vec3(.48,.44,.37);`,
  skin: `if(vRig.w>1.) d=-sqrt(max(0.,1.-vRig.z*vRig.z)); float arm=smoothstep(.45,.435,t+.05*d); vec3 v=voro(vec2(t*9.+.4+vRig.w*7.,vRig.w>1.?vRig.z*1.4:vT.y*5.),7.); float plate=smoothstep(.0,.028,v.x), tub=smoothstep(.4,.1,voro(vec2(t*78.,vRig.w>1.?vRig.z*9.:vT.y*46.),3.).z);
    c*=mix(1.,mix(.92+.12*vnoise(vec2(t*150.,vT.y*80.)),mix(.3,1.,plate),arm),near*.9)*(.7+.5*n); c=mix(c,c*1.45+.01,tub*arm*near*.5); float jo=abs(t-.238-.025*d); c=mix(c,back*.12,smoothstep(.012,.004,jo)*smoothstep(-.55,-.2,d)*step(vRig.w,1.)); c=mix(c,back*.45,smoothstep(.5,.68,vnoise(vec2(t*9.,vT.y*7.)+vVar.y*20.))*smoothstep(-.1,.5,d)*.6); s.n=bump(s.n,(tub*.0018+plate*.0036)*arm,near); s.rough=mix(.3,.42,arm);`,
});

/** Trenta centimetri, conservato in tre dimensioni: sopra il capo, dietro gli occhi, due larghi spiracoli per respirare. */
const gogonasus = pesce({
  wide: [0.028, 0.054, 0.066, 0.073, 0.076, 0.073, 0.064, 0.051, 0.037, 0.024, 0.013], high: [0.026, 0.054, 0.072, 0.086, 0.093, 0.091, 0.083, 0.07, 0.054, 0.042, 0.035], low: 0.95, end: 0.33, tail: [0.155, 0.115, 0.12], eye: [0.085, 0.55, 0.018], thick: 0.006, square: 2.2,
  fins: [[0.02, 'su', 0.06, 0.068, 0.06, 0, 0.3], [0.15, 'su', 0.075, 0.085, 0.065, 0, 0.35], [0.17, 'giu', 0.065, 0.08, 0.065, 0, 0.35], [-0.225, 'petto', 0.058, 0.115, 0.065, 0, 0.55], [0.05, 'ventre', 0.05, 0.08, 0.055, 0, 0.5]],
  tone: `vec3 back=mix(vec3(.11,.13,.12),vec3(.16,.14,.085),smoothstep(.3,.7,vVar.y)), belly=vec3(.52,.48,.36);`,
  skin: `${RHOMBS('34.', '16.')} float head=smoothstep(.255,.24,t); vec3 v=voro(vec2(t*18.,vT.y*8.),4.); float plate=smoothstep(.0,.045,v.x), por=smoothstep(.3,.1,length(fract(vec2(t*150.,vT.y*85.))-.5)); c*=mix(1.,mix(mix(.38,1.,seam),mix(.42,1.,plate),head)*(1.-.2*por),near*.9)*(.72+.5*n);
    float band=smoothstep(.1,.6,sin(t*26.+vVar.y*7.)+.6*n)*smoothstep(-.1,.5,d); c=mix(c,back*.5,band*.5*(1.-head)); c=mix(c,vec3(.02,.014,.012),smoothstep(.024,.014,length(vec2((t-.17)*.8,(abs(d)<.99?acos(clamp(d,-1.,1.))-.62:9.)*.06)))); ${FACE('.25', '.12')} s.n=bump(s.n,(seam*.0026*(1.-head)+plate*.0022*head),near); s.rough=.17; s.f0=.075;`,
});

/** Ammonoide grande come un palmo: conchiglia chiusa e liscia, braccia corte. Le parti molli sono supposte. */
const tornoceras: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.32],
  build(b) {
    const TURNS = 2.4, grow = (u: number) => 2.15 ** (-(1 - u) * TURNS), R = 0.29;
    // u=1 è l'apertura, in basso davanti; indietro la spira si stringe.
    b.sheet(130, 26, (u, v) => { const g = 0.35 - (1 - u) * TURNS * TAU, k = grow(u), a = v * TAU, wide = 0.165 * k * abs(cos(a)) ** 0.82 * Math.sign(cos(a)), out = R * k * (1 + 0.62 * sin(a)); return [wide, 0.05 - cos(g) * out + 0.02, 0.06 - sin(g) * out]; }, (u, v) => [0, u, v, 0]);
    const g = 0.35, dir: V3 = [0, sin(g), -cos(g)], mouth: V3 = [0, 0.07 - cos(g) * R, 0.06 - sin(g) * R];
    b.tube(12, 18, (t) => [0, mouth[1] + dir[1] * 0.2 * t - 0.02 * t, mouth[2] + dir[2] * 0.2 * (t - 0.12)], (t) => { const r = curve([0.13, 0.135, 0.12, 0.105, 0.075], t); return [r * 0.95, r * 1.15]; }, (t) => [1, t, 0, 0]);
    for (const s of [-1, 1]) b.ball([s * 0.115, mouth[1] + 0.045, mouth[2] - 0.1], [0.028, 0.04, 0.04], [3, 0, s, 0], 12);
    for (let i = 0; i < 10; i++) { const q = ((i + 0.5) / 10) * TAU, l = 0.24 + 0.09 * ((i * 0.618) % 1), y0 = mouth[1] + 0.045, z0 = mouth[2] - 0.16; b.tube(16, 7, (t) => { const c = 0.055 + 0.085 * sin(t * 1.9); return [cos(q) * c, y0 + sin(q) * c - 0.05 * t * t, z0 - l * (t - 0.15 * t * t)]; }, (t) => 0.024 * (1 - t) ** 0.8 + 0.0022, (t) => [2, t, cos(q), i]); }
    b.tube(8, 10, (t) => [0, mouth[1] - 0.11 - 0.02 * t, mouth[2] - 0.05 - 0.1 * t], (t) => mix(0.042, 0.024, t), (t) => [4, t, 0, 0]);
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832; if(rig.x>1.5&&rig.x<2.5){ float k=rig.y*rig.y, a=uTime*.9+rig.w*2.1+iVar.y*30.; p.x+=k*(.05*sin(a-rig.y*2.6)+.015*sin(a*2.3)); p.y+=k*(.045*sin(a*.83+1.7-rig.y*2.2)); } else if(rig.x>3.5) p.y-=.012*rig.y*sin(ph); p.y+=.02*sin(ph); p.z+=.025*sin(ph+1.); return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, n=vnoise(vL.yz*40.+vVar.y*70.), near=smoothstep(2.2,.4,dist);
  if(vRig.x<.5){ float w=fract(t*2.4), side=abs(sin(vT.y*6.2832)*.5+.5), gr=sin(t*430.-9.*side*side), z=smoothstep(.45,.62,abs(fract(t*21.+.35*sin(side*9.)+.25*n)-.5)*2.); vec3 c=mix(vec3(.62,.5,.36),vec3(.45,.3,.2),n); c=mix(c,vec3(.25,.085,.045),z*smoothstep(.1,.5,side)*.85); c*=.93+.08*gr*near; s.alb=c; s.rough=.24; s.f0=.06; s.n=bump(s.n,gr*.0009,near); s.ao=mix(.55,1.,smoothstep(.0,.35,side)); if(vT.x>.985) s.alb*=.4; }
  else if(vRig.x>2.5&&vRig.x<3.5){ vec2 q=vec2(vT.x-.5,fract(vT.y*2.)-.5); s.alb=mix(vec3(.4,.27,.11),vec3(.012),smoothstep(.17,.1,abs(q.x))); s.rough=.1; s.f0=.06; }
  else { float sp=vnoise(vL.xy*150.+vL.zx*170.); vec3 a=mix(vec3(.42,.2,.13),vec3(.28,.12,.09),n); a=mix(a,vec3(.12,.04,.03),smoothstep(.6,.75,sp)*.6); if(vRig.x<2.5&&vRig.x>1.5) a=mix(a,vec3(.5,.3,.22),t*.5); s.alb=a; s.rough=.33; s.f0=.045; s.sss=vec3(.22,.09,.06); thin=.15; } }`,
};

/** Le spugne che costruivano le scogliere: cupole, lastre e bulbi fatti di lamine sottili, cosparsi di piccoli rilievi. */
const stromatoporoide: Anatomy = {
  grounded: true, lods: [1, 0.5, 0.25],
  build(b, rnd) {
    const ph = Array.from({ length: 6 }, () => rnd() * TAU), kind = rnd(), plate = kind < 0.4, tiers = plate ? 3 + Math.floor(rnd() * 3) : 1, H = plate ? 0.1 : 0.34 + 0.22 * rnd();
    for (let i = 0; i < tiers; i++) {
      const k = tiers > 1 ? i / (tiers - 1) : 0, R = plate ? mix(0.5, 0.26, k ** 1.4) * (0.85 + 0.25 * rnd()) : 0.47, y0 = plate ? 0.075 * i + 0.02 * rnd() : -0.05, ox = plate ? (rnd() - 0.5) * 0.24 : 0, oz = plate ? (rnd() - 0.5) * 0.24 : 0, f = rnd() * TAU, lean = plate ? 0.1 * (rnd() - 0.5) : 0;
      b.sheet(plate ? 26 : 44, plate ? 56 : 72, (u, v) => {
        const a = v * TAU, rim = 1 + 0.1 * sin(3 * a + ph[0]! + f) + 0.06 * sin(5 * a + ph[1]!) + 0.03 * sin(11 * a + ph[2]!), e = u * PI * (plate ? 0.9 : 0.62), r = R * rim * sin(min(e, PI * 0.5)) * (e > PI * 0.5 ? 1 - 0.55 * smooth(PI * 0.5, PI * 0.9, e) : 1), x = cos(a) * r, z = sin(a) * r, lump = 0.05 * sin(x * 13 + ph[3]!) * cos(z * 12 + ph[4]!) + 0.03 * sin(x * 27 + ph[5]!) * sin(z * 25);
        return [x + ox, y0 + H * cos(e) * (plate ? 0.42 : 1) + (e < PI * 0.5 ? lump * (plate ? 0.35 : 1) * (1 - 0.5 * u) : 0) + (plate ? 0.05 * (r / R) ** 2 : 0) + x * lean, z + oz];
      }, (u) => [0, u, plate ? 1 : 0, i]);
    }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(16.,2.5,dist), pick=fract(vVar.y*5.3), n=fbm(vL.xz*5.+vVar.y*30.)*.55+fbm(vW.xz*4.3+vW.y*5.)*.45; vec3 a=pick<.35?vec3(.33,.24,.17):pick<.6?vec3(.29,.17,.17):pick<.82?vec3(.24,.23,.14):vec3(.36,.29,.2); vec2 q=vL.xz*vSize*(vRig.z>.5?30.:26.); vec3 v=voro(wobble(q),1.); float mam=smoothstep(.55,.0,v.z), star=.5+.5*sin(v.y*40.+v.z*30.), lam=.5+.5*sin(vL.y*vSize*190.+7.*vnoise(vL.xz*vSize*9.)), side=smoothstep(.75,.35,s.n.y), por=vnoise(vW.xz*260.)*.5+vnoise(vW.zy*230.)*.5;
  vec3 c=a*(.6+.75*n); c=mix(c,a*1.55+.03,mam*near*.5*(1.-side)); c*=1.-.35*(1.-smoothstep(.0,.12,v.x))*near*(1.-side); c*=mix(1.,.82+.24*lam,side*near); c*=.8+.4*mix(vnoise(vW.xz*17.+vW.y*13.),por,smoothstep(5.,1.5,dist)); c=mix(c,vec3(.11,.12,.05)*(.5+n),smoothstep(.58,.74,fbm(vL.xz*3.1+vVar.y*11.))*.75); s.alb=c; s.rough=.85; s.sss=a*.12; s.ao=mix(.5,1.,smoothstep(.0,.16,vL.y)); s.n=bump(s.n,(mam*.004*(1.-side)+lam*.0005*side)/max(vSize,.2),near); }`,
};

export const DEVONIANO = { archaeopteris, rhacophyton, bruciato, tronco, fronda, hyneria, turrisaspis, hynerpeton, elpistostege, bothriolepis, eusthenopteron, scaumenacia, materpiscis, parto, eastmanosteus, gogonasus, tornoceras, stromatoporoide };
