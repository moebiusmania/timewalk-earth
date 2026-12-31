import { abs, BEND, clamp, cos, curve, exp, max, min, mix, PI, sin, smooth, sqrt, SWAY, type Anatomy, type V3 } from '../anatomy';

/** Gli animali del Cambriano, costruiti dalle proporzioni dei fossili di Chengjiang. */
const PLEURAE = 15;
const trilobite: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.28],
  build(b) {
    const T0 = -0.17, T1 = 0.4, seg = (z: number) => ((z - T0) / (T1 - T0)) * PLEURAE;
    const half = (z: number) => (z < T0 ? 0.335 * sqrt(max(0, 1 - ((T0 - z) / 0.33) ** 2.2)) : z < T1 ? mix(0.27, 0.105, ((z - T0) / (T1 - T0)) ** 1.35) : 0.1 * sqrt(max(0, 1 - ((z - T1) / 0.1) ** 2)));
    // Scudo dorsale: un rilievo sopra una pianta a goccia, coi bordi dentellati dalle spine pleurali.
    b.sheet(132, 44, (u, v) => {
      const c = v * 2 - 1, k = abs(c), z = mix(-0.5, 0.5, u), w = half(z), thorax = z > T0 && z < T1, s = seg(z), f = s - Math.floor(s);
      const x = c * w * (thorax ? 1 + 0.17 * f * smooth(0.72, 1, k) : 1), ax = w * (z < T0 ? mix(0.3, 0.19, (T0 - z) / 0.33) : mix(0.33, 0.36, u)) + (z > T1 ? 0.01 : 0);
      let y = 0.052 * (1 - k ** 2.6) * min(1, w / 0.09);
      const lobe = sqrt(max(0, 1 - (x / ax) ** 2)), front = smooth(-0.462, -0.425, z);
      y += 0.05 * lobe * (z < T0 ? front * 1.15 : 1) * min(1, w / 0.1);
      if (thorax) y += (0.011 * f - 0.007 * exp(-(((f - 0.45) / 0.16) ** 2)) * smooth(0.36, 0.5, k)) * (1 - 0.4 * k);
      if (z < T0) {
        for (const g of [-0.225, -0.285, -0.345]) y -= 0.012 * exp(-(((z - g - 0.05 * abs(x)) / 0.008) ** 2)) * smooth(ax * 1.02, ax * 0.55, abs(x)) * smooth(0, ax * 0.4, abs(x));
        y -= 0.014 * exp(-(((z + 0.187) / 0.009) ** 2)) * (1 - k ** 3);
        // Occhi a mezzaluna, ai lati della glabella.
        const ex = abs(x) - 0.105, ez = z + 0.285, er = Math.hypot(ex, ez * 0.85); y += 0.036 * exp(-(((er - 0.062) / 0.017) ** 2)) * smooth(-0.035, 0.01, ex);
        const rim = (Math.hypot(x / 0.335, (z - T0) / 0.33)); y += 0.016 * exp(-(((rim - 0.95) / 0.035) ** 2)) - 0.01 * exp(-(((rim - 0.86) / 0.03) ** 2));
      }
      return [x, max(0, y) + 0.04, z + 0.055 * k * k * (thorax ? 1 : 0)];
    }, (u, v) => [0, u, v * 2 - 1, 0]);
    for (const s of [-1, 1] as const) {
      b.spine([s * 0.322, 0.03, -0.2], [s * 0.35, 0.03, 0.2], 0.018, [1, 0, s, 0], [s * 0.035, 0.01, 0], 12, 8);
      b.spine([s * 0.05, 0.02, -0.46], [s * 0.3, 0.05, -0.84], 0.0075, (t) => [2, t, s, 0], [-s * 0.05, 0.05, 0], 22, 5);
      if (b.q > 0.3) for (let i = 0; i < 14; i++) { const z = mix(-0.32, 0.33, i / 13), w = half(z); b.spine([s * 0.08, 0.05, z], [s * (w * 0.86 + 0.085), 0.0, z + 0.045], 0.0095, (t) => [3, t, s, i], [0, 0.028, 0], 5, 4); }
    }
    // La spina lunga sul nono anello dell'asse è il segno di famiglia dei redlichiidi.
    b.spine([0, 0.095, mix(T0, T1, 8.7 / PLEURAE)], [0, 0.15, mix(T0, T1, 8.7 / PLEURAE) + 0.33], 0.014, [1, 0, 0, 1], [0, 0.03, 0], 10, 7);
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832;
  if(rig.x>2.5){ float a=ph+rig.w*.75+rig.z*1.57; p.z+=rig.y*.032*sin(a); p.y+=rig.y*.026*max(0.,cos(a)); }
  else if(rig.x>1.5){ float k=rig.y*rig.y; p.x+=k*(.07*sin(uTime*1.3+iVar.y*40.+rig.z)+.02*sin(uTime*4.1+rig.z*2.+iVar.y*9.)); p.y+=k*(.03+.05*sin(uTime*1.9+iVar.y*70.+rig.z*1.7)); }
  p.y+=.004*sin(ph*2.); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float z=vL.z, k=abs(vRig.z), n=vnoise(vL.xz*34.+vVar.y*90.)*.6+vnoise(vL.xz*95.)*.4, tone=vVar.y;
  vec3 a=mix(vec3(.2,.083,.026),vec3(.13,.072,.035),smoothstep(.3,.7,tone)), c=a*(.7+.6*n); float sg=(z+.17)/.57*15., f=fract(sg);
  if(vRig.x<.5){ float th=step(-.17,z)*step(z,.4); c=mix(c,c*.45,th*smoothstep(.16,.0,f)*.9); c=mix(c,vec3(.3,.2,.1)*(.7+.5*n),th*smoothstep(.55,1.,f)*smoothstep(.5,1.,k)*.7); c*=mix(1.,.62,smoothstep(.42,.12,k)*(1.-smoothstep(.0,.35,abs(fract(sg*.333)-.5)*2.)*.5));
    float ex=abs(vL.x)-.105, er=length(vec2(ex,(z+.285)*.85)), eye=smoothstep(.022,.012,abs(er-.062))*smoothstep(-.012,.014,ex); c=mix(c,vec3(.012,.011,.013),eye); s.rough=mix(.42,.12,eye); s.f0=mix(.045,.06,eye); s.ao=mix(.55,1.,smoothstep(.0,.05,vL.y-.02)); s.n=bump(s.n,n*.006,1.); }
  else if(vRig.x<1.5) c*=1.25; else { c=vRig.x<2.5?vec3(.19,.105,.05)*(.7+.5*step(.5,fract(vRig.y*26.))):vec3(.17,.12,.075); s.rough=.55; }
  s.alb=c; }`,
};

/** Il corpo è un fuso appiattito; 11 paia di lobi, ampi alla base, si accorciano verso la coda. */
const FLAPS = 11, SPAN = [0.15, 0.235, 0.27, 0.275, 0.265, 0.25, 0.23, 0.205, 0.175, 0.14, 0.1];
const trunk = (z: number) => curve([0.028, 0.066, 0.082, 0.078, 0.088, 0.103, 0.108, 0.105, 0.097, 0.086, 0.073, 0.06, 0.047, 0.034, 0.02, 0.006], (z + 0.5) / 0.94);
/** Semialtezza del capo sopra e sotto l'asse, a distanza x dalla linea mediana: ciò che vi poggia deve seguirla. */
const headY = (x: number, z: number, low: boolean) => { const w = trunk(z); return 0.86 * (low ? -0.82 : 1) * w * sqrt(max(0, 1 - (x / w) ** 2)) + 0.014 * sin(((z + 0.5) / 0.94) * PI); };
const flapZ = (i: number) => mix(-0.262, 0.345, i / (FLAPS - 1));
const amplectobelua: Anatomy = {
  grounded: false, lods: [1, 0.5, 0.26],
  build(b) {
    b.tube(96, 30, (t) => [0, 0.014 * sin(t * PI), mix(-0.5, 0.44, t)], (t, a) => { const z = mix(-0.5, 0.44, t), w = trunk(z), ring = z > -0.3 ? 1 - 0.05 * abs(cos(((z + 0.262) / 0.0607) * PI)) ** 6 : 1; const nose = sqrt(clamp((z + 0.5) / 0.035)); return [w * ring * nose, w * mix(0.86, 0.66, smooth(-0.32, -0.24, z)) * ring * nose * (sin(a) < 0 ? 0.82 : 1)]; }, (t) => [0, t, 0, 0]);
    // Placca dorsale del capo, appoggiata come uno scudo ovale.
    b.sheet(18, 16, (u, v) => { const r = u, a = v * 2 * PI, x = cos(a) * r * 0.066, z = -0.398 + sin(a) * r * 0.082; return [x, headY(x, z, false) + 0.011 * (1 - r ** 5), z]; }, (u) => [4, u, 0, 0]);
    // Bocca: un anello di placche dentate, sotto il capo.
    b.sheet(8, 32, (u, v) => { const r = mix(0.007, 0.038, u), a = v * 2 * PI, x = cos(a) * r, z = -0.385 + sin(a) * r * 1.1; return [x, headY(x, z, true) - 0.009 * sin(u * PI) + 0.016 * (1 - u) ** 3 + 0.002, z]; }, (u, v) => [3, u, 0, v]);
    for (const s of [-1, 1] as const) {
      SPAN.forEach((len, i) => {
        const z0 = flapZ(i), root = trunk(z0) * 0.72, ch = mix(0.085, 0.05, i / 10);
        b.sheet(20, 12, (q, v) => {
          // Contorno: base larga, bordo d'attacco obliquo all'indietro, punta stretta. Righe più fitte verso la punta.
          const u = 1 - (1 - q) ** 1.6, c = v - 0.5, w = ch * 1.35 * max(0, 1 - u ** 1.7) ** 0.72;
          return [s * (root + len * u), 0.004 - 0.02 * u - 0.016 * c * (1 - u) + 0.007 * sin(v * PI) * (1 - u * u), z0 + 0.5 * len * u ** 1.25 + w * c * 1.5];
        }, (q) => [1, 1 - (1 - q) ** 1.6, s, i]);
        // Lamelle branchiali: ciuffi stesi sul dorso, uno per segmento.
        if (b.q > 0.4) b.sheet(4, 14, (u, v) => { const a = mix(0.35, 1.35, v), w = trunk(z0); return [s * cos(a) * w * (1.03 + 0.05 * u), sin(a) * w * (0.7 + 0.08 * u) + 0.012, z0 - 0.018 + 0.05 * u]; }, (u) => [8, u, s, i]);
      });
      // Occhi composti su peduncoli mobili.
      b.tube(7, 10, (t) => [s * mix(0.05, 0.118, t), mix(0.03, 0.058, t), mix(-0.4, -0.418, t)], (t) => 0.017 - 0.003 * t, (t) => [5, t, s, 0]);
      b.ball([s * 0.139, 0.063, -0.422], [0.03, 0.028, 0.035], [6, 1, s, 0], 18);
      // Appendici frontali: tredici articoli, piegate in basso e in dentro.
      const N = 13, dir = (t: number) => mix(-0.1, -2.75, t ** 1.25), P: V3[] = [[s * 0.036, -0.03, -0.462]];
      for (let k = 1; k <= 60; k++) { const a = dir(k / 60), l = 0.33 / 60, q = P[k - 1]!; P.push([q[0] + s * 0.0011 * cos((k / 60) * 3.4), q[1] + sin(a) * l, q[2] - cos(a) * l]); }
      const at = (t: number): V3 => { const x = clamp(t) * 60, i = min(59, Math.floor(x)), f = x - i, p = P[i]!, r = P[i + 1]!; return [mix(p[0], r[0], f), mix(p[1], r[1], f), mix(p[2], r[2], f)]; };
      b.tube(52, 12, at, (t) => { const f = (t * N) % 1; return [mix(0.024, 0.005, t) * (0.86 + 0.2 * sin(f * PI) ** 0.6), mix(0.028, 0.006, t) * (0.86 + 0.2 * sin(f * PI) ** 0.6)]; }, (t) => [2, t, s, 0], [1, 0, 0.001]);
      for (let k = 1; k < N; k++) {
        // Spine sul lato interno; quella del quarto articolo è enorme e uncinata, e con la punta forma la pinza.
        const t = (k + 0.5) / N, p = at(t), a = dir(t) - PI / 2 + 0.35, big = k === 3, l = big ? 0.135 : mix(0.034, 0.012, t);
        b.spine(p, [p[0] + (big ? s * 0.004 : 0), p[1] + sin(a) * l, p[2] - cos(a) * l], big ? 0.012 : 0.0048, [2, t, s, 1], big ? [0, 0.012, -0.022] : [0, 0, 0], big ? 12 : 4, big ? 8 : 5);
      }
      // Due lunghe furche chiudono la coda.
      b.spine([s * 0.012, 0.004, 0.41], [s * 0.075, 0.03, 0.93], 0.0085, (t) => [7, t, s, 0], [s * 0.02, 0, 0], 22, 6);
      b.sheet(8, 6, (u, v) => { const w = 0.036 * sqrt(max(0, 1 - u ** 2.4)); return [s * (0.014 + 0.062 * u), 0.012 + 0.052 * u, 0.4 + 0.052 * u + w * (v - 0.5) * 1.6]; }, (u) => [1, u * 0.3, s, 11]);
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832, A=iVar.w;
  if(rig.x>.5&&rig.x<1.5){ // Onda metacronale: ogni lobo batte poco dopo quello davanti, la punta dopo la radice.
    float u=rig.y, a=ph-rig.w*.62-u*.85, ang=A*(.62*sin(a)+.06), r=u*mix(.27,.11,abs(rig.w-3.)/8.), c=uv.y-.5; p.y+=r*sin(ang)-c*.055*A*cos(a)*(.35+u); p.x-=rig.z*r*(1.-cos(ang)); p.z+=.012*u*sin(a); }
  else if(rig.x>7.5) p.y+=.004*rig.y*sin(ph-rig.w*.62);
  else if(rig.x>6.5){ float k=rig.y*rig.y; p.y+=k*.085*sin(ph*.5-rig.y*3.2+iVar.y*6.); p.x+=k*.05*sin(uTime*.8-rig.y*2.6+rig.z+iVar.y*9.); }
  else if(rig.x>1.5&&rig.x<2.5){ // La pinza si apre e si richiude piano.
    float g=.16*sin(uTime*.55+iVar.y*30.)+.05*sin(uTime*1.7+rig.z), c=cos(g*rig.y),q=sin(g*rig.y); vec2 o=vec2(-.03,-.462), d=p.yz-o; p.yz=o+vec2(c*d.x-q*d.y,q*d.x+c*d.y); }
  else if(rig.x>4.5&&rig.x<6.5){ p.y+=rig.y*.007*sin(uTime*.6+iVar.y*20.+rig.z); p.z+=rig.y*.008*sin(uTime*.43+iVar.y*11.); }
  p.y+=A*.014*sin(ph-p.z*5.)*smoothstep(-.4,.4,p.z); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*46.+vVar.y*70.)*.55+vnoise(vL.xz*130.)*.45, up=smoothstep(-.35,.45,vN.y); vec3 back=mix(vec3(.235,.062,.03),vec3(.15,.05,.036),smoothstep(.3,.7,vVar.y)), belly=vec3(.42,.27,.17);
  float sg=(vL.z+.262)/.0607, f=fract(sg+.5); s.rough=.36; s.f0=.045;
  if(vRig.x<.5||vRig.x>7.5){ float tr=smoothstep(-.31,-.27,vL.z); vec3 c=mix(belly,back,up); c=mix(c,c*vec3(1.75,1.9,1.7),tr*up*smoothstep(.62,.9,f)*.75); c*=mix(1.,.45,tr*(smoothstep(.1,0.,f)+smoothstep(.93,1.,f)));
    if(vRig.x>7.5){ float l=.5+.5*sin(vT.y*170.); c=mix(back*.7,vec3(.33,.105,.06),l)*(.6+.5*vRig.y); s.n=bump(s.n,l*.004,1.); s.sss=vec3(.2,.07,.05); s.rough=.5; }
    s.alb=c*(.72+.55*n); s.n=bump(s.n,n*.004,1.); s.sss+=vec3(.1,.04,.02); }
  else if(vRig.x<1.5){ // Lobo: membrana sottile, rinforzata da raggi lungo il bordo anteriore.
    float u=vRig.y, v=vT.y, ray=smoothstep(.55,.95,abs(sin((v*13.+u*3.)*3.14159)))*smoothstep(.62,.2,v), edge=smoothstep(.12,.0,v)+smoothstep(.93,1.,v)*.6; vec3 c=mix(mix(back*1.35,vec3(.46,.17,.075),smoothstep(0.,.85,u)),belly,(1.-up)*.35); c=mix(c,back*.55,ray*.6); c=mix(c,vec3(.62,.36,.16),edge*.55); c*=.8+.4*n; s.alb=c; s.n=bump(s.n,ray*.0035,1.); thin=mix(.35,.95,smoothstep(.0,.7,u))*(1.-ray*.5); s.sss=vec3(.4,.2,.1); s.rough=.32; }
  else if(vRig.x<2.5){ float a=fract(vRig.y*13.); vec3 c=mix(back*.95,vec3(.5,.26,.12),smoothstep(.55,.95,a)*(1.-vRig.w)); c=mix(c,vec3(.33,.16,.08)*mix(1.,.35,vT.x),vRig.w); s.alb=c*(.75+.5*n); s.rough=.3; s.sss=vec3(.08,.03,.02); }
  else if(vRig.x<3.5){ float a=abs(fract(vRig.w*32.)-.5)*2.; s.alb=vec3(.24,.13,.08)*mix(.35,1.,smoothstep(0.,.3,a))*mix(.25,1.,smoothstep(0.,.5,vRig.y)); s.rough=.4; }
  else if(vRig.x<4.5){ s.alb=back*(.62+.5*n)*mix(1.,.6,smoothstep(.8,1.,vRig.y)); s.n=bump(s.n,n*.005,1.); s.rough=.3; }
  else if(vRig.x<5.5) s.alb=mix(back,vec3(.2,.13,.09),vRig.y)*(.8+.4*n);
  else if(vRig.x<6.5){ // Migliaia di lenti esagonali: da vicino si intuisce la griglia.
    vec2 q=vT*vec2(46.,92.); q.x+=.5*floor(q.y); vec2 g=fract(q)-.5; float d=length(g); s.alb=vec3(.02,.016,.018)+vec3(.05,.025,.012)*smoothstep(.3,.6,d)*smoothstep(4.,1.,dist); s.rough=.12; s.f0=.3; s.n=bump(s.n,-d*d*.003*smoothstep(3.,1.,dist),1.); }
  else { s.alb=mix(back,vec3(.4,.2,.1),vRig.y); s.rough=.45; thin=.3; } }`,
};

const haikouichthys: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.36],
  build(b) {
    const h = (t: number) => curve([0.022, 0.066, 0.092, 0.1, 0.098, 0.09, 0.077, 0.06, 0.041, 0.022, 0.006], t), Z = (t: number) => t - 0.5;
    b.tube(26, 12, (t) => [0, 0, Z(t)], (t) => [h(t) * mix(0.55, 0.28, t), h(t)], (t) => [0, t, 0, 0]);
    // Pinna dorsale a vela verso il capo; piega ventrale continua fino alla coda.
    b.sheet(20, 3, (u, v) => { const t = mix(0.2, 0.99, u); return [0, h(t) * 0.92 + v * 0.082 * curve([0, 0.85, 1, 0.8, 0.55, 0.42, 0.45, 0.35, 0], u), Z(t) + 0.035 * v]; }, (u, v) => [1, mix(0.2, 0.99, u), 1, v]);
    b.sheet(16, 3, (u, v) => { const t = mix(0.42, 0.99, u); return [0, -h(t) * 0.92 - v * 0.05 * curve([0, 0.7, 0.9, 0.8, 0.9, 0.6, 0], u), Z(t) + 0.03 * v]; }, (u, v) => [1, mix(0.42, 0.99, u), -1, v]);
    for (const s of [-1, 1]) b.ball([s * 0.021, 0.014, -0.452], 0.0145, [2, 0.05, s, 0], 6);
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float t=p.z+.5, a=iVar.z*6.2832-t*6.6; p.x+=iVar.w*(.018+.085*t*t)*sin(a)*smoothstep(-.1,.3,t+.1); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y, y=vL.y; s.rough=.28; s.f0=.055; s.sss=vec3(.45,.4,.33); thin=.75;
  if(vRig.x<.5){ float zig=abs(fract(abs(y)*7.+.25)-.5)*2., m=fract((vL.z-zig*.05)*25.), my=smoothstep(.0,.12,m)*smoothstep(1.,.86,m)*smoothstep(.2,.3,t); vec3 c=mix(vec3(.36,.29,.2),vec3(.5,.43,.33),my); c=mix(c,vec3(.13,.1,.07),smoothstep(.02,.075,y)*.65); c=mix(c,vec3(.62,.6,.55),smoothstep(.0,-.05,y)*.5); c=mix(c,vec3(.22,.05,.035),smoothstep(.02,.0,abs(y+.035))*smoothstep(.12,.2,t)*smoothstep(.62,.5,t)*.75); float gill=smoothstep(.6,.9,sin(vL.z*230.))*step(-.4,vL.z)*step(vL.z,-.29)*smoothstep(.03,-.02,y); c=mix(c,vec3(.3,.07,.05),gill*.7); s.alb=c; }
  else if(vRig.x<1.5){ s.alb=vec3(.42,.35,.26)*(.75+.35*smoothstep(.3,.9,abs(sin((vL.z+vRig.w*.05)*150.)))); thin=1.; }
  else { s.alb=vec3(.015); s.rough=.08; thin=0.; s.sss=vec3(0); } }`,
};

const vetulicola: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.3],
  build(b) {
    const front = (t: number) => curve([0.115, 0.15, 0.172, 0.182, 0.186, 0.186, 0.182, 0.172, 0.15, 0.11, 0.05], t), box = (a: number, n: number) => (abs(cos(a)) ** n + abs(sin(a)) ** n) ** (-1 / n);
    // Capsula anteriore: quattro placche rigide, quasi una scatola, con la bocca aperta davanti.
    b.tube(44, 32, (t) => [0, 0.012 * sin(t * PI), mix(-0.5, 0.1, t)], (t, a) => { const k = box(a, 3.4), g = 1 - 0.1 * exp(-((sin(a) / 0.16) ** 2)) * smooth(0.12, 0.25, t) * smooth(0.95, 0.8, t); return [front(t) * 0.6 * k * g, front(t) * 0.92 * k * g]; }, (t) => [0, t, 0, 0]);
    b.tube(6, 20, (t) => [0, 0.0, mix(-0.5, -0.38, t)], (t, a) => { const k = box(a, 3), r = mix(0.108, 0.02, t); return [r * 0.6 * k, r * 0.92 * k]; }, (t) => [2, t, 0, 0]);
    // Cresta dorsale rivolta all'indietro, poi la coda in sette segmenti.
    b.sheet(10, 6, (u, v) => [0, 0.155 + v * 0.055 * u ** 0.8 * (1 - u ** 6), mix(-0.12, 0.115, u) + 0.02 * v], (u) => [1, u, 0, -1]);
    b.tube(44, 14, (t) => [0, mix(0.055, 0.085, t), mix(0.0, 0.5, t)], (t) => { const h = curve([0.075, 0.066, 0.07, 0.082, 0.09, 0.078, 0.045, 0.01], t), f = (t * 7) % 1; return [mix(0.034, 0.008, t) * (0.92 + 0.14 * f), h * (0.95 + 0.09 * f)]; }, (t) => [1, t, 0, 0]);
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float a=iVar.z*6.2832, t=max(0.,p.z-.02); p.x+=iVar.w*(sin(a-t*4.5)*(.32*t+.35*t*t)-.018*sin(a)*smoothstep(.1,-.5,p.z)); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vec2(vL.z*38.,vL.y*38.+vVar.y*50.))*.6+vnoise(vec2(vL.z,vL.y)*110.)*.4, t=vRig.y; vec3 c=mix(vec3(.4,.2,.125),vec3(.36,.27,.15),smoothstep(.25,.75,vVar.y)); s.rough=.42; s.sss=vec3(.16,.08,.05);
  if(vRig.x<.5){ c=mix(c*.55,c,smoothstep(.17,-.05,vL.y)); c=mix(c,vec3(.55,.42,.3),smoothstep(-.03,-.15,vL.y)*.7); float sl=smoothstep(.026,.008,abs(vL.y-.012)); float g=(vL.z+.36)/.078, gi=floor(g); float hole=(gi>=0.&&gi<5.)?smoothstep(.36,.2,length(vec2(fract(g)-.5,(vL.y-.012)*15.))):0.; c*=mix(1.,.6,sl*step(-.42,vL.z)); c=mix(c,vec3(.07,.018,.014),hole); s.n=bump(s.n,n*.004-hole*.012,1.); float band=smoothstep(.35,.6,vnoise(vec2(vL.z*9.+vVar.y*20.,1.))); c*=mix(.82,1.12,band); }
  else if(vRig.x<1.5){ if(vRig.w>=0.){ float f=fract(t*7.); c=mix(c*.8,c*.42,smoothstep(.14,.0,f)); } else c*=.7; thin=.35; }
  else { c=vec3(.09,.025,.02)*(1.-.8*t); s.ao=1.-.8*t; }
  s.alb=c*(.75+.45*n); }`,
};

const isoxys: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.36],
  build(b) {
    const low = (u: number) => -0.3 * sin(PI * clamp(u)) ** 0.62 * mix(1, 0.86, u);
    for (const s of [-1, 1] as const) {
      // Due valve curve, unite sul dorso: un libro socchiuso con una spina davanti e una dietro.
      b.sheet(22, 14, (u, v) => { const l = low(u), a = v * PI * 0.5; return [s * 0.115 * sin(PI * clamp(u)) ** 0.7 * sin(a * 1.55) * (1 - 0.25 * v), 0.13 + l * v, mix(-0.33, 0.33, u) + 0.03 * v]; }, (_, v) => [0, v, s, 0]);
      b.tube(4, 6, (t) => [s * mix(0.02, 0.052, t), mix(0.03, 0.01, t), mix(-0.27, -0.36, t)], () => 0.012, [2, 0, s, 0]);
      b.ball([s * 0.06, 0.008, -0.385], 0.05, [3, 0, s, 0], 12);
      for (let i = 0; i < 9; i++) { const z = mix(-0.2, 0.26, i / 8), l = mix(0.15, 0.09, i / 8); b.sheet(5, 2, (u, v) => [s * (0.03 + 0.03 * u), mix(-0.04, -0.16 - l * 0.55, u), z + 0.05 * u + (v - 0.5) * 0.045 * (1 - 0.6 * u)], (u) => [1, u, s, i]); }
    }
    b.spine([0, 0.128, -0.31], [0, 0.155, -0.5], 0.011, [0, 0, 0, 1], [0, 0, 0], 6, 6);
    b.spine([0, 0.128, 0.31], [0, 0.15, 0.5], 0.011, [0, 0, 0, 1], [0, 0, 0], 6, 6);
    b.tube(14, 8, (t) => [0, mix(0.02, -0.06, t), mix(-0.26, 0.4, t)], (t) => [0.04 * (1 - 0.7 * t), 0.045 * (1 - 0.6 * t)], (t) => [2, t, 0, 0]);
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float a=iVar.z*6.2832; if(rig.x>.5&&rig.x<1.5){ float k=rig.y*iVar.w; p.z+=k*.075*sin(a-rig.w*.8); p.y+=k*.03*cos(a-rig.w*.8); } p.y+=.008*sin(a); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ s.rough=.24; s.f0=.05; s.sss=vec3(.4,.28,.18);
  if(vRig.x<.5){ vec2 q=vL.zy*42.; float n=vnoise(q+vVar.y*30.), net=smoothstep(.06,.0,abs(vnoise(q*1.3)-.5)); vec3 c=mix(vec3(.46,.25,.12),vec3(.4,.31,.2),smoothstep(.3,.7,vVar.y))*(.8+.4*n); c=mix(c,c*.55,net*.45); c=mix(c,vec3(.16,.06,.03),smoothstep(.03,.13,vL.y)*.55); c=mix(c,vec3(.62,.44,.28),smoothstep(.93,1.,vRig.y)); s.alb=c; thin=.95; }
  else if(vRig.x<1.5){ s.alb=vec3(.5,.36,.24); thin=1.; }
  else if(vRig.x<2.5){ s.alb=vec3(.3,.14,.08); thin=.3; }
  else { s.alb=vec3(.02,.03,.032)+vec3(.02,.1,.09)*pow(sat(1.-abs(dot(s.n,normalize(uCam-vW)))),2.); s.rough=.07; s.f0=.07; s.sss=vec3(0); } }`,
};

const leptomitus: Anatomy = {
  grounded: true, lods: [1, 0.5, 0.26],
  build(b, rnd) {
    const n = 3 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, d = i ? 0.1 + rnd() * 0.16 : 0, h = i ? 0.45 + rnd() * 0.5 : 1, x = cos(a) * d, z = sin(a) * d, lx = cos(a) * 0.16 * rnd() + 0.03, lz = sin(a) * 0.16 * rnd(), r = 0.052 + rnd() * 0.022, k = i / n;
      const path = (t: number): V3 => [x + lx * t * t, h * t - 0.02, z + lz * t * t], wide = (t: number) => r * curve([0.35, 0.7, 0.92, 1.05, 1.12, 1.1, 1.0], t);
      b.tube(26, 20, path, (t, q) => wide(t) * (1 + 0.035 * sin(q * 10)), (t) => [0, t, k, h], [0, 0, 1]);
      b.tube(8, 16, (t) => path(1 - t * 0.35), (t) => wide(1 - t * 0.35) * 0.86, (t) => [1, 1 - t, k, h], [0, 0, 1]);
      if (b.q > 0.4) for (let j = 0; j < 22; j++) { const q = (j / 22) * 6.283, e = path(1), w = wide(1); b.spine([e[0] + cos(q) * w * 0.95, e[1] - 0.02, e[2] + sin(q) * w * 0.95], [e[0] + cos(q) * w * 1.2, e[1] + 0.045 + 0.02 * rnd(), e[2] + sin(q) * w * 1.2], 0.0035, [2, 1, k, h], [0, 0, 0], 2, 3); }
    }
  },
  deform: /* glsl */ `${SWAY} vec3 deform(vec3 p){ vec2 w=surge(.045*p.y*p.y); p.x+=w.x; p.z+=w.y; return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float a=vT.y*6.2832, t=vRig.y, n=vnoise(vec2(a*4.,t*24.)+vVar.y*40.), n2=vnoise(vec2(a*11.,t*70.)), ln=.5+.5*sin(a*31.+5.*vnoise(vec2(a*3.,t*14.))), tr=.5+.5*sin(t*vRig.w*190.+9.*vnoise(vec2(a*3.,t*16.))); float tone=fract(vVar.y*7.+vRig.z*.6); vec3 c=mix(vec3(.62,.44,.16),mix(vec3(.6,.25,.1),vec3(.42,.24,.3),step(.66,tone)),step(.33,tone)); c*=.55+.2*ln*(.5+.8*n2)+.06*tr+.3*n+.12*n2; c=mix(c,c*vec3(1.25,1.15,1.)+.03,smoothstep(.75,1.,t)); c=mix(c,vec3(.17,.15,.08),smoothstep(.16,.0,t+(n-.5)*.14)*.8);
  s.rough=.8; s.sss=vec3(.3,.24,.17); s.ao=mix(.55,1.,smoothstep(0.,.25,t)); if(vRig.x>.5&&vRig.x<1.5){ c*=.5*t; s.ao*=t; } else thin=.22; s.alb=c; s.n=bump(s.n,ln*.004+n2*.006+n*.008,1.); }`,
};

const choia: Anatomy = {
  grounded: true, lods: [1, 0.6, 0.35],
  build(b, rnd) {
    b.sheet(12, 40, (u, v) => { const a = v * 6.2832; return [cos(a) * u * 0.42, 0.05 + 0.16 * (1 - u * u) ** 0.8, sin(a) * u * 0.42]; }, (u) => [0, u, 0, 0]);
    // Spicole lunghe a raggiera: tengono il disco sollevato dal fango come racchette.
    for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.2832 + (rnd() - 0.5) * 0.1, l = 0.72 + rnd() * 0.3, r0 = 0.12 + rnd() * 0.22; b.spine([cos(a) * r0, 0.17 - r0 * 0.2, sin(a) * r0], [cos(a) * l, -0.02 + rnd() * 0.05, sin(a) * l], 0.0095, (t) => [1, t, 0, i], [0, 0.035, 0], 5, 4); }
  },
  deform: `vec3 deform(vec3 p){ return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float a=vT.y*6.2832, l=.5+.5*sin(a*46.); vec3 c=mix(vec3(.62,.44,.2),vec3(.6,.52,.4),step(.5,vVar.y)); if(vRig.x<.5){ c*=.55+.5*l*smoothstep(.1,.4,vRig.y)+.2*vnoise(vL.xz*40.); s.n=bump(s.n,l*.01,1.); } else c=mix(c,vec3(.75,.7,.58),vRig.y); s.alb=c; s.rough=.55; s.sss=vec3(.25,.2,.13); thin=.2; }`,
};

const allonnia: Anatomy = {
  grounded: true, lods: [1, 0.5, 0.24],
  build(b, rnd) {
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, d = i ? 0.24 + rnd() * 0.08 : 0, x = cos(a) * d, z = sin(a) * d, h = i ? 0.5 + rnd() * 0.3 : 1, r = 0.14 * (0.7 + 0.3 * h) * (0.9 + rnd() * 0.25), lx = (rnd() - 0.5) * 0.2, lz = (rnd() - 0.5) * 0.2;
      const path = (t: number): V3 => [x + lx * t * t, h * t - 0.02, z + lz * t * t], wide = (t: number) => r * curve([0.45, 0.78, 0.98, 1.05, 1.0, 0.88, 0.66, 0.2], t);
      b.tube(24, 20, path, wide, (t) => [0, t, i, h], [0, 0, 1]);
      // Scleriti a stella: un disco e tre o quattro raggi ricurvi, che sporgono dalla pelle.
      const stars = b.q > 0.4 ? 46 : 22;
      for (let k = 0; k < stars * h; k++) {
        const t = 0.1 + 0.88 * ((k + 0.5) / (stars * h)), q = k * 2.39996, c = path(t), w = wide(t), o: V3 = [cos(q), 0, sin(q)], e: V3 = [-sin(q), 0, cos(q)], at: V3 = [c[0] + o[0] * w * 0.97, c[1], c[2] + o[2] * w * 0.97], rays = 3 + (k % 2), g = rnd() * 6.28;
        for (let m = 0; m < rays; m++) { const f = g + (m / rays) * 6.2832, l = 0.058 + rnd() * 0.024, y = sin(f), l2 = cos(f); b.spine(at, [at[0] + (o[0] * 0.62 + e[0] * l2) * l, at[1] + y * l + 0.01, at[2] + (o[2] * 0.62 + e[2] * l2) * l], 0.0058, (s) => [1, t, s, h], [o[0] * 0.012, 0, o[2] * 0.012], 3, 4); }
      }
    }
  },
  deform: /* glsl */ `${SWAY} vec3 deform(vec3 p){ vec2 w=surge(.025*p.y*p.y); p.x+=w.x; p.z+=w.y; return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vec2(vT.y*40.,vT.x*50.)+vVar.y*30.); vec3 c=mix(vec3(.42,.2,.17),vec3(.4,.3,.14),step(.5,vVar.y)); if(vRig.x<.5){ c*=.6+.6*n; c=mix(c,vec3(.15,.12,.07),smoothstep(.14,0.,vRig.y)); s.n=bump(s.n,n*.012,1.); thin=.12; } else c=mix(c*1.2,vec3(.74,.66,.52),smoothstep(.05,.6,vRig.z)); s.alb=c; s.rough=.6; s.sss=vec3(.24,.12,.09); s.ao=mix(.55,1.,smoothstep(0.,.2,vRig.y)); }`,
};

const dinomischus: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.35],
  build(b, rnd) {
    const n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, d = i ? 0.2 + 0.25 * rnd() : 0, x = cos(a) * d, z = sin(a) * d, h = i ? 0.45 + 0.35 * rnd() : 0.74, lx = cos(a) * 0.12, lz = sin(a) * 0.12, path = (t: number): V3 => [x + lx * t * t, h * t - 0.02, z + lz * t * t], top = path(1);
      b.tube(12, 7, path, (t) => 0.02 - 0.008 * t, (t) => [0, t, i, h], [0, 0, 1]);
      b.tube(9, 14, (t) => [top[0], top[1] + 0.13 * t, top[2]], (t) => curve([0.012, 0.045, 0.062, 0.066], t), (t) => [0, 1 + t * 0.2, i, h], [0, 0, 1]);
      // Una ventina di petali rigidi, coperti di ciglia: spingono l'acqua verso la bocca.
      for (let k = 0; k < 18; k++) { const q = (k / 18) * 6.2832, w = 0.0125; b.sheet(6, 2, (u, v) => { const r = 0.06 + 0.085 * u * (0.6 + 0.4 * u), g = q + ((v - 0.5) * w * 2 * (1 - u ** 3) * 1.1) / r; return [top[0] + cos(g) * r, top[1] + 0.105 + 0.17 * u, top[2] + sin(g) * r]; }, (u) => [1, u, i, h]); }
    }
  },
  deform: /* glsl */ `${SWAY} vec3 deform(vec3 p){ vec2 w=surge(.14*p.y*p.y); p.x+=w.x; p.z+=w.y; if(rig.x>.5) p.y-=.01*rig.y*sin(uTime*1.1+iVar.y*20.); return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ vec3 a=mix(vec3(.6,.3,.34),vec3(.62,.46,.2),step(.55,vVar.y)); s.rough=.45; s.sss=vec3(.4,.25,.2); if(vRig.x<.5){ s.alb=mix(vec3(.42,.32,.22),a,smoothstep(.7,1.15,vRig.y)); thin=.3; } else { s.alb=mix(a,vec3(.8,.7,.58),smoothstep(.2,1.,vRig.y))*(.8+.3*smoothstep(.0,.25,abs(vT.y-.5))); thin=.8; } }`,
};

const alga: Anatomy = {
  grounded: true, lods: [1, 0.5, 0.3],
  build(b, rnd) {
    // Filamenti sottili avvolti a elica, come Fuxianospira: niente che somigli a una foglia.
    for (let i = 0; i < (b.q > 0.6 ? 44 : 26); i++) {
      const a = rnd() * 6.28, sp = 0.08 + 0.42 * rnd(), h = 0.35 + 0.65 * rnd(), tw = 9 + rnd() * 16, g = rnd() * 6.28, w = (0.0034 + 0.003 * rnd()) / b.q ** 0.4;
      b.sheet(30, 2, (u, v) => { const c = sp * u ** 1.4, q = g + u * tw, k = (v - 0.5) * 2 * w * (1 - 0.7 * u * u); const wv = 0.028 * u; return [cos(a) * c + wv * sin(u * 11 + g) + cos(q) * k, h * (u - 0.22 * u * u) - 0.02, sin(a) * c + wv * cos(u * 9 + g) + sin(q) * k]; }, (u) => [0, u, (i * 0.137) % 1, h]);
    }
  },
  deform: /* glsl */ `${SWAY} vec3 deform(vec3 p){ float k=rig.y*rig.y; vec2 w=surge(.3*k)+k*.05*vec2(sin(uTime*2.1+rig.z*30.-rig.y*5.),cos(uTime*1.8+rig.z*50.-rig.y*4.)); p.x+=w.x; p.z+=w.y; p.y-=dot(w,w)*.9; return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float t=vRig.y; vec3 g=mix(vec3(.05,.047,.016),vec3(.11,.035,.028),step(.45,vVar.y)), h=mix(vec3(.15,.125,.035),vec3(.27,.085,.06),step(.45,vVar.y)); s.alb=mix(g,h,t)*(.75+.5*fract(vRig.z*9.7)); s.rough=.4; s.sss=vec3(.3,.34,.12); s.ao=mix(.4,1.,smoothstep(0.,.4,t)); thin=.9; }`,
};

export const CAMBRIANO = { trilobite, amplectobelua, haikouichthys, vetulicola, isoxys, leptomitus, choia, allonnia, dinomischus, alga };
