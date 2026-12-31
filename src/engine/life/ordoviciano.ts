import { abs, BEND, clamp, cos, curve, exp, max, min, mix, PI, sin, smooth, sqrt, SWELL, type Anatomy, type V3 } from '../anatomy';

/** Gli esseri viventi dell'Ordoviciano superiore, costruiti dalle proporzioni dei fossili di Laurentia. */
const TAU = 2 * PI;

/**
 * Cefalopodi dalla conchiglia dritta. La lunghezza è quella della conchiglia: capo e braccia ne sporgono.
 * `back`: nuota all'indietro, spinto dal getto, con la punta in avanti.
 */
type Cone = { r: number; arms: number; reach: number; back: boolean; lods: readonly number[]; shell: string };
const orthocone = (o: Cone): Anatomy => {
  const s = o.back ? -1 : 1, turn = ([x, y, z]: V3): V3 => [s * x, y, s * z], R = o.r;
  return {
    grounded: false, lods: o.lods,
    build(b) {
      const wide = (t: number) => R * (0.045 + 0.955 * (1 - t)) * (1 + 0.05 * sin(PI * min(1, t * 3.2))) * sqrt(clamp((1 - t) / 0.008));
      b.tube(72, 32, (t) => turn([0, 0, mix(-0.5, 0.5, t)]), (t, a) => wide(t) * (1 - 0.05 * exp(-((t / 0.02) ** 2)) * max(0, -sin(a))), (t) => [0, t, 0, 0]);
      // Orlo e interno della camera d'abitazione.
      b.tube(5, 28, (t) => turn([0, 0, mix(-0.5, -0.47, t)]), (t) => R * mix(0.99, 0.86, t), (t) => [5, t, 0, 0]);
      b.tube(12, 22, (t) => turn([0, -0.03 * R * sin(t * PI), -0.475 - 2.5 * R * t]), (t) => { const w = R * curve([0.9, 0.86, 0.74, 0.76, 0.7, 0.5], t); return [w, w * 0.92]; }, (t) => [1, t, 0, 0]);
      for (const e of [-1, 1]) b.ball(turn([e * R * 0.68, R * 0.16, -0.475 - 1.55 * R]), [R * 0.17, R * 0.3, R * 0.3], [3, 0, e, 0], 14);
      // L'imbuto: da qui esce il getto che lo spinge.
      b.tube(9, 14, (t) => turn([0, -R * (0.55 + 0.42 * t), -0.475 - R * (0.5 + 1.1 * t)]), (t) => R * mix(0.3, 0.17, t), (t) => [4, t, 0, 0]);
      for (let i = 0; i < o.arms; i++) {
        const q = ((i + 0.5) / o.arms) * TAU, l = o.reach * (0.82 + 0.3 * ((i * 0.618) % 1)), z0 = -0.475 - 2.35 * R;
        b.tube(20, 8, (t) => { const c = R * (0.42 + 1.25 * sin(t * 1.9)) - R * 0.5 * t * t; return turn([cos(q) * c, sin(q) * c - R * 0.7 * t * t, z0 - l * (t - 0.12 * t * t)]); }, (t) => R * (0.235 * (1 - t) ** 0.8 + 0.018), (t) => [2, t, cos(q), i]);
      }
    },
    deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832, F=${(-s).toFixed(1)}; const float R=${R}, L=${o.reach};
  if(rig.x>.5&&rig.x<4.5) p.z+=F*R*.16*sin(ph);
  if(rig.x>1.5&&rig.x<2.5){ float k=rig.y*rig.y, a=uTime*.8+rig.w*2.1+iVar.y*30.; p.x+=L*k*(.15*sin(a-rig.y*2.6)+.05*sin(a*2.3)); p.y+=L*k*(.13*sin(a*.83+1.7-rig.y*2.2)+.04*sin(a*1.9)); p.z-=F*L*k*.07*(1.+sin(ph)); p.x+=F*iVar.x*k*L*.35; }
  else if(rig.x>3.5&&rig.x<4.5) p.y-=R*.1*rig.y*sin(ph);
  return p; }`,
    surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, d=sin(vT.y*6.2832), n=vnoise(vec2(t*90.,vT.y*26.)+vVar.y*70.), near=smoothstep(9.,2.,dist);
  if(vRig.x<.5){ float up=smoothstep(-.45,.5,d); ${o.shell} s.sss=vec3(0); }
  else if(vRig.x>4.5){ s.alb=vec3(.42,.34,.27)*mix(.75,.12,t); s.ao=1.-.8*t; s.rough=.3; }
  else if(vRig.x>2.5&&vRig.x<3.5){ // Occhio semplice, con la pupilla a fessura.
    vec2 q=vec2(vT.x-.5,fract(vT.y*2.)-.5); float ball=smoothstep(.0,.6,abs(vN.x)+.3); s.alb=mix(vec3(.34,.22,.09),vec3(.012),smoothstep(.17,.1,abs(q.x)))*ball; s.rough=.1; s.f0=.06; }
  else { float m=vnoise(vL.xy*${(4 / R).toFixed(1)}+vL.z*${(6 / R).toFixed(1)}+vVar.y*20.), sp=vnoise(vL.xy*${(14 / R).toFixed(1)}+vL.zx*${(17 / R).toFixed(1)}); vec3 a=mix(vec3(.36,.15,.095),vec3(.24,.09,.07),m); a=mix(a,vec3(.5,.34,.25),smoothstep(.1,-.5,vN.y)*.6); a=mix(a,vec3(.11,.035,.03),smoothstep(.6,.75,sp)*.6);
    if(vRig.x>1.5&&vRig.x<2.5) a=mix(a,vec3(.45,.24,.17),t*.5)*(.85+.3*step(.5,fract(t*18.))); s.alb=a; s.rough=.34; s.f0=.045; s.sss=vec3(.22,.08,.05); thin=.12; s.n=bump(s.n,sp*${(R * 0.05).toFixed(5)},near); } }`,
  };
};

/** Il gigante. Le strisce stanno sul dorso, come nelle poche conchiglie dritte che le conservano: segno che viveva coricato. */
const endoceras = orthocone({
  r: 0.0285, arms: 10, reach: 0.125, back: false, lods: [1, 0.6, 0.34],
  shell: /* glsl */ `float wob=vnoise(vec2(t*19.,vT.y*6.)+vVar.y*30.), zz=abs(fract(vT.y*6.+.35*wob)-.5), f=abs(fract(t*38.+zz*.9+.9*wob)-.5)*2., st=smoothstep(.5+.22*vnoise(vec2(t*57.,vT.y*11.)),.82,f)*up*(.55+.45*vnoise(vec2(t*31.,vT.y*17.))); vec3 c=mix(vec3(.6,.51,.38),vec3(.47,.36,.24),n*.6+.4*up); c=mix(c,vec3(.2,.085,.045),st*.8);
    // Anelli di crescita; sul dorso, feltro d'alghe e qualche incrostazione.
    float g=sin(t*520.+2.*vnoise(vec2(vT.y*9.,t*40.))), g2=vnoise(vec2(t*700.,vT.y*8.)); c*=.9+.12*g2+.05*g*near; float al=smoothstep(.5,.78,fbm(vec2(t*42.,vT.y*9.)+vVar.y*9.)+.16*d)*smoothstep(-.1,.7,d); c=mix(c,vec3(.1,.105,.042)*(.6+.8*n),al*.75);
    vec2 q=vec2(t*105.,vT.y*19.),id=floor(q),h=hash22(id+3.); float cr=step(.9,h.x)*smoothstep(.33,.25,length((fract(q)-.5-(h-.5)*.3)*vec2(1.,1.)))*smoothstep(-.6,.1,d); c=mix(c,vec3(.55,.48,.4)*(.7+.5*hash12(floor(q*9.))),cr*.9);
    s.alb=c; s.rough=mix(.4,.8,al); s.f0=.05; s.n=bump(s.n,(g*.00022+g2*.0002+cr*.0012+al*n*.001),near);`,
});
/** Il parente piccolo e comune: si muove a sbuffi, con la punta in avanti. */
const treptoceras = orthocone({
  r: 0.062, arms: 10, reach: 0.17, back: true, lods: [0.75, 0.42, 0.24],
  shell: /* glsl */ `float st=smoothstep(.35,.6,abs(fract(vT.y*13.)-.5)*2.)*smoothstep(-.1,.5,d); vec3 c=mix(vec3(.62,.5,.34),vec3(.42,.27,.15),up*.7+.3*n); c=mix(c,vec3(.19,.07,.04),st*.8); float g=sin(t*190.+n); c*=.92+.08*g; s.alb=c; s.rough=.28; s.f0=.055; s.n=bump(s.n,g*.0009,near);`,
});

/** Trilobiti: scudo dorsale come rilievo sopra una pianta, zampe e antenne sotto. */
type Plan = { t0: number; t1: number; rings: number; half(z: number): number; high(z: number): number; axis(z: number): number; lobe: number; step: number; eye: readonly [x: number, z: number, r: number, h: number]; relief(x: number, z: number, k: number): number; feelers: number; genal: number; deform: string; skin: string };
const trilobita = (o: Plan): Anatomy => ({
  grounded: true, lods: [1, 0.55, 0.28],
  build(b) {
    b.sheet(128, 46, (u, v) => {
      const c = v * 2 - 1, k = abs(c), z = mix(-0.5, 0.5, u), w = o.half(z), thorax = z > o.t0 && z < o.t1, g = ((z - o.t0) / (o.t1 - o.t0)) * o.rings, f = g - Math.floor(g), x = c * w * (thorax ? 1 + 0.05 * f * smooth(0.8, 1, k) : 1), ax = o.axis(z);
      let y = o.high(z) * max(0, 1 - k ** 2.3) ** 0.72;
      const lobe = sqrt(max(0, 1 - (x / ax) ** 2)); y += o.lobe * lobe * min(1, o.high(z) / 0.07) - 0.3 * o.lobe * exp(-(((abs(x) - ax) / 0.016) ** 2)) * min(1, o.high(z) / 0.07);
      if (thorax) y += o.step * (0.9 * f - 0.8 * exp(-(((f - 0.05) / 0.12) ** 2)));
      else y -= o.step * 0.8 * exp(-(((z - (z < 0 ? o.t0 : o.t1)) / 0.008) ** 2));
      const [ex, ez, er, eh] = o.eye, d = Math.hypot(abs(x) - ex, (z - ez) * 0.8) / er; y += eh * exp(-(d ** 4)) + o.relief(x, z, k);
      return [x, max(0, y) + 0.028, z];
    }, (u, v) => [0, u, v * 2 - 1, 0]);
    for (const s of [-1, 1] as const) {
      if (o.genal) b.spine([s * o.half(o.t0) * 0.96, 0.03, o.t0 - 0.05], [s * o.half(o.t0) * 1.02, 0.025, o.t0 + o.genal], 0.02, [1, 0, s, 0], [s * 0.02, 0, 0], 10, 7);
      b.spine([s * 0.05, 0.03, -0.46], [s * 0.2, 0.05, -0.46 - o.feelers], 0.0075, (t) => [2, t, s, 0], [-s * 0.04, 0.04, 0], 20, 5);
      if (b.q > 0.3) for (let i = 0; i < 13; i++) { const z = mix(-0.32, 0.36, i / 12), w = o.half(z); b.spine([s * 0.07, 0.05, z], [s * (w * 0.8 + 0.07), 0, z + 0.05], 0.011, (t) => [3, t, s, i], [0, 0.03, 0], 5, 4); }
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832;
  if(rig.x>2.5){ float a=ph+rig.w*.75+rig.z*1.57; p.z+=rig.y*.03*sin(a); p.y+=rig.y*.024*max(0.,cos(a)); }
  else if(rig.x>1.5){ float k=rig.y*rig.y; p.x+=k*(.06*sin(uTime*1.3+iVar.y*40.+rig.z)+.02*sin(uTime*4.1+rig.z*2.+iVar.y*9.)); p.y+=k*(.03+.04*sin(uTime*1.9+iVar.y*70.+rig.z*1.7)); }
  ${o.deform} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float z=vL.z, x=abs(vL.x), n=vnoise(vL.xz*22.+vVar.y*90.)*.6+vnoise(vL.xz*70.)*.4, near=smoothstep(6.,1.5,dist), sg=(z-(${o.t0.toFixed(3)}))/${(o.t1 - o.t0).toFixed(3)}*${o.rings.toFixed(1)}, f=fract(sg), th=step(${o.t0.toFixed(3)},z)*step(z,${o.t1.toFixed(3)});
  float eye=smoothstep(1.02,.8,length(vec2(x-${o.eye[0]},(z-(${o.eye[1]}))*.8))/${o.eye[2]}); vec3 c;
  ${o.skin}
  if(vRig.x<.5){ c=mix(c,c*.42,th*smoothstep(.17,.02,f)*.9); c=mix(c,vec3(.014,.013,.015),eye*.92); s.rough=mix(s.rough,.14,eye); s.ao=mix(.5,1.,smoothstep(0.,.05,vL.y-.02)); s.n=bump(s.n,n*.003+vnoise(vL.xz*190.+vL.zx*31.)*.0006,near); }
  else if(vRig.x>1.5){ c=vRig.x<2.5?vec3(.2,.12,.06)*(.7+.5*step(.5,fract(vRig.y*30.))):vec3(.2,.14,.09); s.rough=.5; }
  s.alb=c; }`,
});

const oval = (z: number, w: number, a: number, n: number) => w * max(0, 1 - abs(2 * z) ** a) ** n;
/** Liscio e largo, capo e coda quasi uguali: un trilobite che da adulto superava i 70 cm. */
const isotelus = trilobita({
  t0: -0.165, t1: 0.15, rings: 8, half: (z) => oval(z, 0.285, 2.6, 0.62) * (z < -0.2 ? mix(1, 0.93, smooth(-0.2, -0.5, z)) : 1), high: (z) => oval(z, 0.1, 2.8, 0.55),
  axis: (z) => 0.145 * (1 - 0.35 * smooth(0.1, 0.5, z)) * (1 - 0.2 * smooth(-0.2, -0.45, z)), lobe: 0.016, step: 0.009, eye: [0.118, -0.232, 0.025, 0.03], relief: () => 0, feelers: 0.24, genal: 0, deform: BEND,
  skin: /* glsl */ `c=mix(vec3(.13,.092,.054),vec3(.19,.115,.062),smoothstep(.3,.7,vVar.y)); c*=.75+.5*n; c=mix(c,vec3(.06,.042,.03),smoothstep(.75,.25,fbm(vL.xz*7.+vVar.y*30.))*.55); c=mix(c,vec3(.32,.24,.16),smoothstep(.6,1.,abs(vRig.z))*.4); s.rough=.34; s.f0=.05;`,
});
/** Piccolo e bombato; se qualcuno si avvicina si chiude a palla, capo contro coda. `iVar.w` = quanto è disteso. */
const flexicalymene = trilobita({
  t0: -0.2, t1: 0.31, rings: 13, half: (z) => (z < -0.2 ? 0.355 * sqrt(max(0, 1 - ((-0.2 - z) / 0.3) ** 2.1)) : z < 0.31 ? mix(0.325, 0.205, ((z + 0.2) / 0.51) ** 1.3) : 0.2 * sqrt(max(0, 1 - ((z - 0.31) / 0.19) ** 2))),
  high: (z) => oval(z, 0.125, 3.2, 0.5), axis: (z) => mix(0.125, 0.06, smooth(-0.35, 0.5, z)), lobe: 0.06, step: 0.016, eye: [0.2, -0.285, 0.03, 0.03],
  // Glabella a campana con tre paia di lobi ai lati.
  relief: (x, z) => [-0.235, -0.29, -0.335].reduce((y, c, i) => y + (0.028 - 0.006 * i) * exp(-((Math.hypot(abs(x) - 0.115 + 0.014 * i, z - c) / (0.026 - 0.003 * i)) ** 2)), 0) + 0.02 * exp(-(((z + 0.455) / 0.018) ** 2)) * smooth(0.22, 0.1, abs(x)),
  feelers: 0.32, genal: 0,
  deform: /* glsl */ `float R=1.-clamp(iVar.w,0.,1.); if(R>.002){ if(rig.x>1.5) p*=mix(vec3(1.),vec3(.4,.6,.75),R); float K=R*5.5, a=p.z*K, r=1./K; p.z=(r+p.y)*sin(a); p.y=(r+p.y)*cos(a)-r+.42*smoothstep(0.,1.,R); } p.x+=.5*iVar.x*p.z*p.z*(1.-R);`,
  skin: /* glsl */ `c=mix(vec3(.235,.15,.085),vec3(.16,.115,.085),smoothstep(.3,.7,vVar.y))*(.7+.6*n); c=mix(c,vec3(.36,.27,.17),smoothstep(.09,.0,x)*.4+smoothstep(.62,.8,n)*.3); s.rough=.42; s.f0=.045;`,
});

/** Scorpione di mare: capo quadrato, un paio di arti enormi irti di spine, remi in fondo, coda con due lame. */
const megalograptus: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.3],
  build(b) {
    const half = (z: number) => (z < -0.27 ? 0.112 * min(1, sqrt(max(0, 1 - ((-0.27 - z) / 0.235) ** 5))) : z < 0.09 ? curve([0.112, 0.125, 0.131, 0.129, 0.12, 0.104, 0.082, 0.062], (z + 0.27) / 0.36) : curve([0.06, 0.05, 0.044, 0.04, 0.036, 0.03], (z - 0.09) / 0.22));
    // Dodici anelli dietro il capo: sette larghi, cinque stretti.
    const ring = (z: number) => (z < -0.27 ? 0 : z < 0.09 ? ((z + 0.27) / 0.36) * 7 : 7 + ((z - 0.09) / 0.22) * 5);
    for (const top of [1, -1] as const) b.sheet(110, top > 0 ? 34 : 14, (u, v) => {
      const z = mix(-0.504, 0.31, u), c = (v * 2 - 1) * top, k = abs(c), w = half(z), g = ring(z), f = g - Math.floor(g), body = z > -0.27, x = c * w * (body ? 1 + 0.06 * f : 1);
      const y = (top > 0 ? 0.052 : -0.022) * (1 - k ** 2.4) ** 0.8 * min(1, w / 0.05) * (body ? 0.92 + 0.14 * f : 1) + (top > 0 && !body ? 0.012 * exp(-((Math.hypot(x, z + 0.4) / 0.05) ** 2)) : 0);
      return [x, y + 0.062, z];
    }, (u, v) => [0, u, (v * 2 - 1) * top, top]);
    b.spine([0, 0.066, 0.3], [0, 0.075, 0.5], 0.02, [1, 0, 0, 0], [0, 0.01, 0], 12, 8);
    for (const s of [-1, 1] as const) {
      b.spine([s * 0.016, 0.066, 0.295], [s * 0.018, 0.07, 0.44], 0.019, [1, 0, s, 1], [s * 0.072, 0.004, 0], 14, 8);
      b.ball([s * 0.088, 0.098, -0.4], [0.019, 0.016, 0.034], [3, 0, s, 0], 12);
      b.spine([s * 0.022, 0.05, -0.49], [s * 0.02, 0.02, -0.56], 0.011, [2, 0.2, s, 9], [s * 0.012, 0, 0], 6, 6);
      // Terzo paio: gli arti da presa, con spine a coppie sempre più lunghe verso il mezzo.
      const N = 7, arm = (t: number): V3 => [s * (0.085 + 0.2 * sin(t * 2.25)), 0.055 + 0.085 * sin(t * PI) - 0.035 * t, -0.42 - 0.34 * t ** 0.85];
      b.tube(42, 11, arm, (t) => { const f = (t * N) % 1; return mix(0.027, 0.01, t) * (0.84 + 0.22 * sin(f * PI) ** 0.5); }, (t) => [2, t, s, 0]);
      for (let k = 1; k < 2 * N; k++) { const t = k / (2 * N), p = arm(t), l = 0.105 * sin(t * PI) ** 0.6 + 0.02; for (const e of [-1, 1]) b.spine(p, [p[0] - s * l * 0.62, p[1] - l * (e > 0 ? 0.75 : 0.2), p[2] - l * 0.5], 0.0062, [2, t, s, 1], [0, 0.012, -0.01], 7, 5); }
      // Zampe per camminare, poi il paio trasformato in remi.
      [[-0.37, 0.27, -0.13], [-0.33, 0.29, -0.02], [-0.3, 0.3, 0.09]].forEach(([z, l, back], i) => {
        const leg = (t: number): V3 => [s * (0.075 + l! * (0.35 * t + 0.62 * sin(t * 1.45))), 0.055 + 0.105 * sin(t * 2.5) * (1 - t * 0.35) - 0.078 * t, z! + back! * t];
        b.tube(20, 8, leg, (t) => mix(0.0165, 0.005, t) * (0.86 + 0.2 * abs(sin(t * 6 * PI))), (t) => [4, t, s, i]);
        for (let k = 2; k < 7; k++) { const p = leg(k / 7.5); b.spine(p, [p[0] + s * 0.018, p[1] - 0.04, p[2] - 0.012], 0.0042, [4, k / 7.5, s, i], [0, 0, 0], 4, 4); }
      });
      const oar = (t: number): V3 => [s * (0.085 + 0.3 * sin(t * 1.5)), 0.05 + 0.03 * sin(t * PI), -0.27 + 0.2 * t + 0.08 * t * t];
      b.tube(26, 12, oar, (t) => { const f = curve([0.024, 0.02, 0.019, 0.022, 0.044, 0.05, 0.036, 0.004], t); return [f, f * mix(0.8, 0.24, smooth(0.4, 0.65, t))]; }, (t) => [5, t, s, 0]);
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832;
  if(rig.x>3.5&&rig.x<4.5){ float a=ph+rig.w*2.1+(rig.z>0.?3.14:0.), k=smoothstep(.15,1.,rig.y); p.z+=k*.05*sin(a); p.y+=k*.045*max(0.,cos(a)); }
  else if(rig.x>4.5){ float k=rig.y*rig.y; p.z+=k*.03*sin(ph*.5+rig.z); p.y+=k*.02*sin(uTime*.9+rig.z*2.); }
  else if(rig.x>1.5&&rig.x<2.5){ float g=rig.y*(.12*sin(uTime*.6+iVar.y*40.+rig.z*.6)+.03*sin(uTime*2.1+rig.z)); p.x-=rig.z*g*.35; p.y+=rig.y*.02*sin(uTime*.8+rig.z*1.3+iVar.y*9.); p.z+=abs(g)*.2; }
  float tail=max(0.,p.z-.05); p.y+=tail*(.12+.1*sin(uTime*.5+iVar.y*20.)); p.x+=tail*.12*sin(uTime*.7+iVar.y*31.); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*40.+vVar.y*50.)*.6+vnoise(vL.xz*120.)*.4, near=smoothstep(7.,2.,dist), z=vL.z; vec3 b=mix(vec3(.17,.075,.034),vec3(.115,.06,.036),smoothstep(.3,.7,vVar.y)), c=b*(.65+.7*n); s.rough=.34; s.f0=.05;
  if(vRig.x<.5){ float g=z<-.27?0.:z<.09?(z+.27)/.36*7.:(z-.09)/.22*5., f=fract(g), bd=step(-.27,z); c=mix(c,b*.3,bd*smoothstep(.12,.0,f)); c=mix(c,vec3(.32,.17,.075),bd*smoothstep(.72,1.,f)*.55);
    vec2 q=vec2(vL.x*70.,z*46.); float sc=smoothstep(.34,.2,length((fract(q+vec2(.5*floor(q.y),0.))-.5)*vec2(1.,.8))); c=mix(c,vec3(.05,.022,.014),sc*.55*near); s.n=bump(s.n,sc*.0035+n*.003,near); if(vRig.w<0.) c=mix(c,vec3(.34,.22,.13),.7); s.ao=mix(.6,1.,smoothstep(.04,.08,vL.y)); }
  else if(vRig.x<1.5){ c*=.75; s.rough=.28; }
  else if(vRig.x<2.5) c=vRig.w>.5&&vRig.w<8.5?mix(vec3(.2,.09,.04),vec3(.022,.014,.012),smoothstep(0.,.45,vT.x)):mix(c,vec3(.3,.15,.065),smoothstep(.6,.95,fract(vRig.y*7.))*.6);
  else if(vRig.x<3.5){ c=vec3(.02,.017,.016); s.rough=.13; s.f0=.09; }
  else c=mix(c,vec3(.27,.14,.065),.35*vRig.y);
  s.alb=c; }`,
};

/** Uno dei primi vertebrati corazzati: niente mascelle né pinne pari, uno scudo di piccole placche d'osso. */
const astraspis: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.3],
  build(b) {
    const Z = (t: number) => t - 0.5, W = (t: number) => curve([0.035, 0.1, 0.13, 0.142, 0.138, 0.112, 0.082, 0.058, 0.038, 0.022, 0.012], t), H = (t: number) => curve([0.03, 0.073, 0.1, 0.112, 0.112, 0.101, 0.086, 0.07, 0.053, 0.038, 0.028], t);
    b.tube(56, 30, (t) => [0, 0.012 * sin(t * PI), Z(t)], (t, a) => { const low = max(0, -sin(a)); return [W(t) * sqrt(clamp(t / 0.03 + 0.05)), H(t) * (1 - 0.3 * low * smooth(0.55, 0.3, t)) * sqrt(clamp(t / 0.03 + 0.05))]; }, (t) => [0, t, 0, 0]);
    b.sheet(16, 12, (u, v) => { const c = v * 2 - 1; return [0, c * mix(0.03, 0.1, u ** 1.2) * (1 - 0.12 * u * (1 - c * c)) + 0.004, 0.44 + u * (0.13 + 0.05 * abs(c))]; }, (u, v) => [1, 0.94 + 0.2 * u, 0, v]);
    b.sheet(14, 4, (u, v) => { const t = mix(0.42, 0.78, u); return [0, H(t) * 0.95 + v * 0.03 * sin(u * PI) ** 0.7, Z(t) + 0.02 * v]; }, (u, v) => [0, mix(0.42, 0.78, u), 0, v]);
    for (const s of [-1, 1]) b.ball([s * 0.088, 0.036, -0.415], [0.014, 0.019, 0.019], [2, 0.08, s, 0], 10);
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float t=p.z+.5, k=smoothstep(.36,1.1,t); p.x+=iVar.w*(.13*k*sin(iVar.z*6.2832-t*4.4)-.008*sin(iVar.z*6.2832)); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, d=sin(vT.y*6.2832), near=smoothstep(4.,.8,dist), n=vnoise(vL.zy*30.+vVar.y*40.); s.rough=.4; s.f0=.05; s.sss=vec3(0);
  vec3 back=mix(vec3(.17,.155,.085),vec3(.21,.15,.08),smoothstep(.3,.7,vVar.y)), belly=vec3(.5,.43,.31), c=mix(belly,back,smoothstep(-.45,.25,d));
  if(vRig.x<.5){ float head=smoothstep(.47,.43,t); vec2 q=vec2(vT.x*30.,vT.y*24.);
    // Tessere poligonali con un tubercolo a stella al centro; dietro, grandi scaglie a rombo.
    vec3 v=voro(q,2.); float gap=smoothstep(.0,.07,v.x), tub=smoothstep(.3,.05,v.z); vec2 k=vec2(t*26.+vT.y*17.,t*26.-vT.y*17.), kf=abs(fract(k)-.5); float rh=smoothstep(.5,.42,max(kf.x,kf.y)); float seam=mix(rh,gap,head);
    c*=mix(1.,mix(.42,1.,seam),near*.9)*(.75+.5*n); c=mix(c,c*1.55+.03,tub*head*.6*near); c=mix(c,vec3(.09,.075,.045),smoothstep(.55,.75,vnoise(vec2(t*13.,vT.y*9.)+vVar.y*20.))*.45*smoothstep(-.1,.4,d));
    s.n=bump(s.n,(tub*.004*head+seam*.0025),near);
    // Otto aperture branchiali scoperte, in fila sul fianco.
    float g=(t-.225)/.026, gi=floor(g), y=d+.02+.10*(g/8.); if(gi>=0.&&gi<8.){ float o=smoothstep(.36,.24,length(vec2(fract(g)-.5,y*2.1))); c=mix(c,vec3(.03,.014,.012),o); s.ao=mix(1.,.3,o); }
    c=mix(c,vec3(.03,.018,.015),smoothstep(.022,.008,t)*.9); }
  else if(vRig.x<1.5){ c=mix(back*1.2,vec3(.33,.26,.16),.5)*(.65+.5*smoothstep(.3,.8,abs(sin(vRig.w*46.)))); thin=.7; s.sss=vec3(.2,.16,.1); }
  else { c=vec3(.012); s.rough=.08; }
  s.alb=c; }`,
};

/** Colonia di graptoliti: due file di teche a denti di sega attorno a un filo, da ognuna sporge uno zooide. */
const graptolite: Anatomy = {
  grounded: false, lods: [0.8, 0.45, 0.28],
  build(b) {
    const N = 16, wide = (t: number) => 0.075 * curve([0.25, 0.7, 0.95, 1, 1, 0.95, 0.8, 0.5], t);
    b.sheet(3 * N, 8, (u, v) => { const c = v * 2 - 1, f = (u * N) % 1, w = wide(u) * (0.62 + 0.38 * f); return [c * w, u - 0.5, 0.017 * (1 - c * c)]; }, (u, v) => [0, u, v * 2 - 1, 0]);
    b.sheet(3 * N, 8, (u, v) => { const c = 1 - v * 2, f = (u * N) % 1, w = wide(u) * (0.62 + 0.38 * f); return [c * w, u - 0.5, -0.017 * (1 - c * c)]; }, (u, v) => [0, u, 1 - v * 2, 0]);
    b.spine([0, 0.48, 0], [0.01, 0.98, 0], 0.0055, (t) => [1, t, 0, 0], [0.02, 0, 0], 12, 4);
    if (b.q > 0.3) for (let i = 1; i < N; i++) for (const s of [-1, 1]) { const y = (i + 0.95) / N - 0.5, x = s * wide(i / N); for (const e of [-1, 0, 1]) b.spine([x, y, 0], [x + s * 0.055, y + 0.022 + 0.016 * e, e * 0.03], 0.0032, (t) => [2, t, s, i], [0, 0.006, 0], 4, 3); }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ if(rig.x>1.5) p.y+=rig.y*.01*sin(uTime*3.+rig.w*2.+iVar.y*50.); float a=uTime*.5+iVar.y*40., k=p.y*p.y; p.x+=.05*k*sin(a); p.z+=.05*k*cos(a*.8); return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ s.rough=.4; s.sss=vec3(.2,.13,.07); if(vRig.x<.5){ float f=fract(vRig.y*16.); s.alb=mix(vec3(.16,.085,.035),vec3(.33,.19,.08),smoothstep(.1,.9,f))*(1.-.4*smoothstep(.12,.0,abs(vRig.z))); thin=.7; } else if(vRig.x<1.5){ s.alb=vec3(.08,.05,.03); } else { s.alb=vec3(.62,.55,.45); thin=1.; } }`,
};

/** Giglio di mare: uno stelo d'anelli di calcite, un calice di placche, braccia biforcate con file di pinnule. */
const crinoide: Anatomy = {
  grounded: true, lods: [1, 0.5, 0.26],
  build(b, rnd) {
    const open = 0.55 + 0.45 * rnd(), top = 0.66 + 0.08 * rnd(), lx = (rnd() - 0.5) * 0.18, lz = (rnd() - 0.5) * 0.18, bow = (rnd() - 0.5) * 0.12, thick = 0.0088 + 0.003 * rnd();
    const stem = (t: number): V3 => [lx * t * t + bow * sin(t * PI) * 0.5, top * t - 0.01, lz * t * t + bow * sin(t * PI * 1.3) * 0.3];
    // Attacco: un disco cementato al fondo duro.
    b.tube(6, 12, (t) => [0, 0.03 * t - 0.012, 0], (t) => mix(0.042, thick * 1.1, t ** 0.5), [0, 0, 0, 0], [0, 0, 1]);
    b.tube(30, 8, stem, (t) => thick * (1.12 - 0.3 * t), (t) => [0, t, 0, 0], [0, 0, 1]);
    const c = stem(1), cup = 0.062;
    b.tube(10, 16, (t) => [c[0], c[1] + cup * t, c[2]], (t, a) => curve([0.0095, 0.021, 0.031, 0.036, 0.035], t) * (1 + 0.05 * cos(a * 5)), (t) => [1, t, 0, 0], [0, 0, 1]);
    const ARMS = 10, len = 0.23 + 0.05 * rnd(), S = 0.19 * open;
    for (let i = 0; i < ARMS; i++) for (const j of [-1, 1]) {
      const q0 = ((i + 0.5) / ARMS) * TAU + (rnd() - 0.5) * 0.16, l = len * (0.86 + 0.24 * rnd()), sp = S * (0.72 + 0.56 * rnd()), cr = 0.02 + 0.1 * rnd();
      const at = (u: number): [number, number, number] => { const q = q0 + j * 0.155 * smooth(0.14, 0.55, u), r = 0.033 + sp * (u ** 0.85) - cr * open * smooth(0.65, 1, u); return [q + 0.12 * sin(u * 3 + i * 1.9), r, c[1] + cup * 0.9 + l * (u - 0.34 * open * u * u) + 0.012 * sin(u * 7 + i * 2.6)]; };
      const path = (u: number): V3 => { const [q, r, y] = at(u); return [c[0] + cos(q) * r, y, c[2] + sin(q) * r]; };
      if (b.q > 0.3) b.tube(12, 4, path, (u) => 0.0058 * (1 - 0.72 * u), (u) => [2, u, j, i], [0, 0, 1]);
      // Le pinnule sono una fascia sola: il pettine lo ritaglia lo shader.
      b.sheet(b.q > 0.3 ? 12 : 16, 4, (u, v) => { const [q, r, y] = at(u), k = v * 2 - 1, w = 0.028 * sin(PI * min(1, u * 0.92 + 0.08)) ** 0.55 * smooth(0.03, 0.22, u); return [c[0] + cos(q) * r - sin(q) * k * w - cos(q) * abs(k) * w * 0.35, y + abs(k) * w * 0.3, c[2] + sin(q) * r + cos(q) * k * w - sin(q) * abs(k) * w * 0.35]; }, (u, v) => [3, u, v * 2 - 1, i]);
    }
  },
  deform: /* glsl */ `${SWELL} vec3 deform(vec3 p){ float y=max(p.y,0.), k=y*y; vec3 w=swell(.15*k)+parted(k); if(rig.x>1.5){ float a=uTime*1.1+rig.w*1.3+iVar.y*30.; w+=rig.y*rig.y*.012*vec3(sin(a),.6*sin(a*1.3),cos(a*.9)); } p+=w; p.y-=dot(w,w)*.7; return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(5.,1.2,dist), pick=fract(vVar.y*7.31); vec3 a=pick<.28?vec3(.44,.16,.085):pick<.5?vec3(.46,.29,.13):pick<.7?vec3(.27,.1,.105):vec3(.5,.4,.3), pale=mix(a,vec3(.56,.47,.36),.62); a*=.8+.4*fract(vVar.y*31.7);
  s.rough=.55; s.sss=a*.35; float n=vnoise(vL.xz*60.+vL.y*40.);
  if(vRig.x<.5){ float r=fract(vRig.y*46.), nd=step(.75,fract(vRig.y*46./4.)); vec3 c=pale*(.55+.5*smoothstep(.0,.35,r)*smoothstep(1.,.65,r))*(1.+.18*nd); c=mix(c,vec3(.13,.115,.055),smoothstep(.4,.0,vRig.y)*(.35+.5*n)); s.alb=c; s.ao=mix(.55,1.,smoothstep(0.,.15,vRig.y)); s.n=bump(s.n,smoothstep(.0,.3,r)*smoothstep(1.,.7,r)*.0016,near); }
  else if(vRig.x<1.5){ // Calice: placche con creste a stella.
    vec2 q=vec2(vT.y*10.,vRig.y*3.2); q.x+=.5*floor(q.y); vec2 f=fract(q)-.5; float ed=smoothstep(.5,.4,max(abs(f.x),abs(f.y))), st=smoothstep(.5,1.,abs(cos(atan(f.y,f.x)*3.))); s.alb=mix(pale,a,.35)*(.5+.45*ed+.25*st); s.n=bump(s.n,(ed+st*.7)*.0016,near); }
  else if(vRig.x<2.5) s.alb=mix(pale,a,.7)*(.65+.45*smoothstep(.1,.5,fract(vRig.y*30.)));
  else { float k=abs(vRig.z), f=vRig.y*24.+k*1.5, open=smoothstep(.34,.1,fwidth(f)); /* da lontano il pettine si chiude: resta la stessa superficie, raccolta in una piuma più stretta */ if(abs(fract(f)-.5)>.5-.26*open || k>mix(.5+.16*vnoise(vec2(vRig.y*9.,vVar.y*60.+vRig.w*7.)),1.,open)) discard; s.alb=a*(.8+.45*k)*(.7+.5*vRig.y)*(.8+.2*open); thin=.85; s.rough=.5; } }`,
};

/** Briozoo ramoso: un cespuglio di calcite coperto da migliaia di fori, ognuno con il suo abitante. */
const briozoo: Anatomy = {
  grounded: true, lods: [1, 0.62, 0.42],
  build(b, rnd) {
    const deep = b.q > 0.5 ? 3 : 2, fat = 0.034 + 0.016 * rnd();
    const grow = (p: V3, yaw: number, lean: number, len: number, r: number, level: number) => {
      const d: V3 = [cos(yaw) * sin(lean), cos(lean), sin(yaw) * sin(lean)], e: V3 = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len], last = level === deep, w = (rnd() - 0.5) * 0.06;
      b.tube(last ? 9 : 6, 9, (t) => [mix(p[0], e[0], t) + w * sin(t * PI), mix(p[1], e[1], t), mix(p[2], e[2], t) - w * sin(t * PI)], (t, a) => r * (1 - 0.1 * t) * (1 + 0.07 * sin(a * 3 + t * 9)) * (last ? sqrt(clamp((1.02 - t) / 0.16)) : 1), (t) => [0, (level + t) / (deep + 1), last ? 1 : 0, level], abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0]);
      if (last) return;
      const n = rnd() < 0.3 ? 3 : 2, a0 = rnd() * TAU;
      for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, x = d[0] * 1.15 + cos(a) * 0.55, z = d[2] * 1.15 + sin(a) * 0.55; grow([e[0] - d[0] * r * 0.4, e[1] - d[1] * r * 0.4, e[2] - d[2] * r * 0.4], Math.atan2(z, x), min(1.25, Math.atan2(Math.hypot(x, z), max(0.35, d[1] + 0.25))), len * (0.72 + 0.3 * rnd()), r * 0.9, level + 1); }
    };
    const trunks = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < trunks; i++) { const a = (i / trunks) * TAU + rnd() * 0.7; grow([cos(a) * 0.09, -0.04, sin(a) * 0.09], a, 0.25 + 0.65 * rnd(), 0.24 + 0.09 * rnd(), fat, 0); }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(1.7,.4,dist), pick=fract(vVar.y*5.17), n=vnoise(vL.xz*24.+vL.y*31.); vec3 a=pick<.36?vec3(.44,.26,.13):pick<.62?vec3(.4,.17,.125):pick<.8?vec3(.33,.24,.235):vec3(.43,.35,.24); a*=.75+.5*fract(vVar.y*23.3);
  vec2 q=vec2(vT.y*26.,vT.x*(vRig.z>.5?34.:26.)); vec2 g=q; g.x+=.5*floor(g.y); float hole=smoothstep(.2,.36,length(fract(g)-.5)), knob=smoothstep(.55,.85,vnoise(q*.2+vVar.y*20.));
  s.alb=mix(a*.5,a,smoothstep(0.,.9,vRig.y))*(.7+.5*n)*mix(1.,mix(.52,1.06,hole),near); s.alb=mix(s.alb,a*1.35+.05,vRig.z*smoothstep(.45,1.,vT.x)*.55); s.alb=mix(s.alb,vec3(.12,.11,.055),smoothstep(.45,.05,vL.y)*smoothstep(.35,.7,n)*.7);
  // Da vivo i lofofori aperti gli fanno attorno un velo chiaro.
  float rim=pow(1.-abs(dot(s.n,normalize(uCam-vW))),2.5); s.alb+=vec3(.2,.17,.13)*rim*(.4+.6*vRig.y); s.rough=.8; s.sss=a*.25; s.ao=mix(.4,1.,smoothstep(0.,.5,vL.y)); s.n=bump(s.n,hole*.0016+knob*.006,smoothstep(3.5,.8,dist)); }`,
};

/** Colonia di corallo a favo: una cupola di tubi poligonali stipati, con i polipi in cima. */
const favo: Anatomy = {
  grounded: true, lods: [1, 0.5, 0.25],
  build(b, rnd) {
    const ph = Array.from({ length: 8 }, () => rnd() * TAU), h = 0.24 + 0.2 * rnd(), lobes = 2 + Math.floor(rnd() * 3), knobs = Array.from({ length: 9 }, () => { const a = rnd() * TAU, e = 0.25 + 1.2 * rnd(); return [cos(a) * sin(e), cos(e), sin(a) * sin(e), 0.05 + 0.09 * rnd()] as const; });
    b.sheet(40, 72, (u, v) => {
      const a = v * TAU, e = u * PI * 0.62, n = 0.1 * sin(lobes * a + ph[0]!) * u + 0.06 * sin((lobes + 3) * a + 4 * u + ph[1]!) * u + 0.035 * sin(7 * a + ph[2]!) * sin(9 * u + ph[3]!) + knobs.reduce((m, [kx, ky, kz, w]) => m + w * exp(-(((cos(a) * sin(e) - kx) ** 2 + (cos(e) - ky) ** 2 + (sin(a) * sin(e) - kz) ** 2) / 0.07)), 0), r = sin(e) * 0.45 * (1 + n);
      return [cos(a) * r, (cos(e) * h + 0.1) * (1 + 0.8 * n) - 0.02, sin(a) * r * (0.82 + 0.18 * cos(ph[4]!))];
    }, (u) => [0, u, 0, 0]);
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(3.2,.8,dist), pick=fract(vVar.y*3.7), n=fbm(vL.xz*7.+vVar.y*30.); vec3 a=pick<.4?vec3(.32,.21,.1):pick<.7?vec3(.25,.19,.12):vec3(.33,.17,.115); a*=.75+.5*fract(vVar.y*19.1);
  vec3 o=normalize(vL+vec3(0.,.12,0.)); vec2 q=o.xz/(.75+o.y)*(26.+44.*min(vSize,.5)); float wall=1., cup=0.; if(near>.01){ vec3 v=voro(q,1.); wall=smoothstep(.02,.14,v.x); cup=smoothstep(.46,.05,v.z); }
  vec3 c=a*(.6+.8*n); c=mix(c,mix(a*1.35+.05,c*.6,wall),near*.8); c=mix(c,a*vec3(1.1,1.2,.95)+.03,cup*near*.55); c=mix(c,vec3(.27,.24,.17)*(.6+.6*n),smoothstep(.72,.95,vRig.y)); s.alb=c; s.rough=.72; s.sss=a*.3; s.ao=mix(.45,1.,smoothstep(1.,.6,vRig.y))*mix(1.,mix(1.,.7,wall),near*.5); s.n=bump(s.n,(1.-wall)*.004+n*.012,1.); }`,
};

/** Corallo solitario a corno: la punta nel fango, il calice rivolto alla luce con la corona di tentacoli. */
const corno: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.32],
  build(b, rnd) {
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = i ? 0.42 + 0.2 * rnd() : 0, h = i ? 0.55 + 0.3 * rnd() : 0.85, ox = cos(a) * d, oz = sin(a) * d, f = rnd() * TAU, lean = 0.32 * h, R = 0.27 * h;
      const path = (t: number): V3 => [ox + cos(f) * lean * (1 - (1 - t) ** 2 * 1.4), h * 0.62 * t ** 0.8 - 0.05, oz + sin(f) * lean * (1 - (1 - t) ** 2 * 1.4)], top = path(1);
      b.tube(22, 22, path, (t, q) => R * t ** 0.75 * (1 + 0.03 * cos(q * 11)) * (1 + 0.03 * sin(t * 40)), (t) => [0, t, i, h], [0, 0, 1]);
      b.sheet(7, 22, (u, v) => { const q = v * TAU; return [top[0] + cos(q) * R * (1 - u), top[1] - 0.4 * R * sin(u * PI * 0.5), top[2] + sin(q) * R * (1 - u)]; }, (u) => [1, u, i, h]);
      const T = b.q > 0.4 ? 26 : 14;
      for (let k = 0; k < T; k++) { const q = (k / T) * TAU, l = R * (0.75 + 0.35 * ((k * 0.618) % 1)), up = k % 2 ? 0.75 : 0.35; b.spine([top[0] + cos(q) * R * 0.82, top[1] - 0.05 * R, top[2] + sin(q) * R * 0.82], [top[0] + cos(q) * (R * 0.82 + l), top[1] + l * up, top[2] + sin(q) * (R * 0.82 + l)], 0.016 * h, (t) => [2, t, k, h], [0, 0.05 * h, 0], 6, 5); }
    }
  },
  deform: /* glsl */ `${SWELL} vec3 deform(vec3 p){ if(rig.x>1.5){ float k=rig.y*rig.y; p+=swell(.05*k)+k*.03*vec3(sin(uTime*1.2+rig.z*1.7),sin(uTime*.9+rig.z*2.3),cos(uTime*1.1+rig.z)); } return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(2.5,.6,dist), n=vnoise(vL.xz*30.+vL.y*20.), rib=.5+.5*sin(vT.y*6.2832*30.); vec3 a=step(.5,fract(vVar.y*9.1))>.5?vec3(.25,.21,.12):vec3(.42,.2,.14); s.sss=vec3(0);
  if(vRig.x<.5){ s.alb=vec3(.36,.3,.21)*(.6+.5*n)*mix(1.,.75+.35*rib,near)*(.85+.2*sin(vRig.y*70.)); s.alb=mix(s.alb,vec3(.12,.11,.05),smoothstep(.55,.75,n)*.6); s.rough=.85; s.n=bump(s.n,rib*.005+sin(vRig.y*70.)*.003,near); s.ao=mix(.45,1.,smoothstep(0.,.5,vRig.y)); }
  else if(vRig.x<1.5){ s.alb=mix(a,vec3(.08,.04,.025),smoothstep(.75,1.,vRig.y))*(.65+.5*rib); s.rough=.4; s.sss=a*.4; }
  else { s.alb=mix(a*.7,a+vec3(.2,.16,.13),smoothstep(.4,1.,vRig.y)); thin=.5; s.rough=.35; s.sss=a*.35; } }`,
};

/** Brachiopodi a gruppi: metà delle varianti sono piatte a ventaglio (Rafinesquina), metà gonfie e pieghettate (Vinlandostrophia). */
const brachiopode: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.3],
  build(b, rnd) {
    const fold = rnd() < 0.5, n = b.q > 0.4 ? 7 + Math.floor(rnd() * 4) : 7;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + rnd(), d = 0.46 * sqrt((i + 0.3) / n), L = (fold ? 0.23 : 0.3) * (0.7 + 0.5 * rnd()), yaw = rnd() * TAU, tilt = fold ? (rnd() - 0.5) * 1.2 : (rnd() - 0.5) * 0.35, cy = cos(yaw), sy = sin(yaw), ct = cos(tilt), st = sin(tilt), lift = fold ? 0.3 * L : 0.05 * L;
      const put = (x: number, y: number, z: number): V3 => { const y1 = y * ct - z * st, z1 = y * st + z * ct; return [cos(a) * d + (x * cy + z1 * sy) * L, y1 * L + lift, sin(a) * d + (z1 * cy - x * sy) * L]; };
      for (const top of [1, -1] as const) b.sheet(12, fold ? 26 : 16, (u, v) => {
        const c = (v * 2 - 1) * top, k = abs(c);
        // Cerniera dritta in u=0, margine libero in u=1.
        const w = fold ? 0.56 * sqrt(max(0, 1 - (1.35 * u - 0.3) ** 2 * 0.86)) * smooth(0, 0.08, u + 0.05) : 0.58 * max(0, 1 - u ** 3) ** 0.45, z = (fold ? 0.86 : 0.88) * u * (1 - 0.12 * k * k) - 0.42, dome = sin(PI * min(1, u * 0.96 + 0.04)) ** 0.7 * (1 - k ** 2.2);
        const y = fold ? top * 0.33 * dome + 0.03 * cos(c * 15) * u * (1 - k * k * 0.4) + 0.13 * exp(-((c / 0.24) ** 2)) * u ** 1.6 : (top > 0 ? 0.17 : 0.11) * dome;
        return put(c * w, y, z);
      }, (u, v) => [0, u, (v * 2 - 1) * top, i + (fold ? 100 : 0)]);
    }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(2.5,.6,dist), u=vRig.y, c=vRig.z, fold=step(50.,vRig.w), h=fract(vRig.w*.37+vVar.y*7.), n=vnoise(vL.xz*50.); vec3 a=mix(mix(vec3(.44,.35,.25),vec3(.3,.2,.15),step(.45,h)),vec3(.36,.33,.3),step(.8,h));
  float rib=mix(.5+.5*sin(c*90.*(1.-.25*u)),.5+.5*cos(c*15.),fold), gr=.5+.5*sin(u*u*38.+n); s.alb=a*(.65+.5*n)*mix(1.,.72+.35*rib,near*.9)*(.88+.16*gr); s.alb=mix(s.alb,vec3(.13,.12,.06),smoothstep(.6,.8,vnoise(vL.xz*19.+vVar.y*9.))*.7); s.alb=mix(s.alb,vec3(.5,.43,.34),smoothstep(.93,1.,u)*.5); s.rough=.5; s.f0=.045; s.n=bump(s.n,rib*.0016*(1.-fold)+gr*.0012,near); s.ao=mix(.5,1.,smoothstep(0.,.07,vL.y)); }`,
};

/** Receptaculitide: placche a rombo disposte in due famiglie di spirali, come i semi di un girasole. */
const receptaculites: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.3],
  build(b, rnd) {
    const h = 0.2 + 0.14 * rnd(), dip = 0.04 + 0.06 * rnd(), p0 = rnd() * TAU;
    b.sheet(30, 56, (u, v) => { const a = v * TAU, r = 0.5 * sin(u * PI * 0.56) * (1 + 0.05 * sin(3 * a + p0) * u); return [cos(a) * r, h * cos(u * PI * 0.56) ** 1 - dip * exp(-((u / 0.2) ** 2)) + 0.05, sin(a) * r]; }, (u) => [0, u, 0, 0]);
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float near=smoothstep(5.,1.2,dist), a=vT.y, r=log(max(vRig.y,.03))*4.6; vec2 k=vec2(a*34.+r*2.1,a*34.-r*2.1), f=abs(fract(k)-.5), id=floor(k); float e=max(f.x,f.y), seam=smoothstep(.5,.4,e), n=vnoise(vL.xz*14.+vVar.y*20.); s.alb=mix(vec3(.17,.15,.085),vec3(.27,.235,.145),hash12(id)*.6+.4*n)*mix(1.,mix(.35,1.15,seam),near)*(.8+.4*n); s.alb=mix(s.alb,vec3(.36,.33,.22),smoothstep(.8,1.,vRig.y)*.6); s.rough=.62; s.sss=vec3(.05,.05,.03); s.n=bump(s.n,smoothstep(.5,.15,e)*.006,near); s.ao=mix(1.,.5,smoothstep(.85,1.,vRig.y)); }`,
};

/** Le prime piante di terra, sul modello delle epatiche: lamine verdi biforcate, stese sul suolo bagnato, e sporangi su un corto stelo. */
const epatica: Anatomy = {
  grounded: true, lods: [1, 0.6, 0.4],
  build(b, rnd) {
    const n = b.q > 0.5 ? 30 : 17;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, d = 0.34 * sqrt(i / n), q = a + (rnd() - 0.5) * 1.6, l = 0.2 + 0.12 * rnd(), w = 0.034 + 0.018 * rnd(), y0 = 0.05 * (1 - i / n) + 0.012 * rnd();
      for (const j of [-1, 1]) b.sheet(8, 4, (u, v) => {
        const c = v * 2 - 1, g = q + j * 0.85 * smooth(0.35, 1, u), x = cos(a) * d + cos((q + g) / 2) * l * u, z = sin(a) * d + sin((q + g) / 2) * l * u, k = w * (1 - 0.25 * smooth(0.3, 0.5, u)) * sqrt(clamp((1.03 - u) / 0.25));
        return [x - sin(g) * c * k, y0 + 0.03 * sin(u * 2.6) + 0.014 * c * c + 0.006 * sin(u * 9 + c * 4 + i), z + cos(g) * c * k];
      }, (u, v) => [0, u, v * 2 - 1, i]);
    }
    if (b.q > 0.5) for (let i = 0; i < 7; i++) { const a = rnd() * TAU, d = 0.32 * rnd(), h = 0.09 + 0.05 * rnd(), x = cos(a) * d, z = sin(a) * d; b.tube(4, 4, (t) => [x, 0.03 + h * t, z], () => 0.0045, (t) => [1, t, 0, i], [0, 0, 1]); b.ball([x, 0.035 + h, z], [0.013, 0.017, 0.013], [2, 0, 0, i], 6); }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*22.+vVar.y*40.), h=hash12(vec2(vRig.w,floor(vVar.y*99.))); s.rough=.38; s.sss=vec3(.05,.1,.02);
  if(vRig.x<.5){ vec3 c=mix(vec3(.045,.088,.018),vec3(.09,.125,.026),h*.6+.4*n); c=mix(c,vec3(.16,.18,.05),smoothstep(.7,1.,vRig.y)*.6); c*=1.-.35*smoothstep(.2,.0,abs(vRig.z)); c=mix(c,vec3(.13,.085,.035),step(.86,h)*.7); s.alb=c; thin=.45; s.ao=mix(.55,1.,smoothstep(.01,.06,vL.y)); }
  else s.alb=vRig.x<1.5?vec3(.2,.2,.08):vec3(.1,.05,.025); }`,
};

export const ORDOVICIANO = { endoceras, treptoceras, isotelus, flexicalymene, megalograptus, astraspis, graptolite, crinoide, briozoo, favo, corno, brachiopode, receptaculites, epatica };
