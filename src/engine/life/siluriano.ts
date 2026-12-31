import { abs, BEND, type Build, cos, curve, exp, max, min, mix, PI, sin, smooth, sqrt, type Anatomy, type V3 } from '../anatomy';
import { FACE, jaw, pesce, RHOMBS } from './pesci';

/** Terra, laguna e mare del Siluriano: Shropshire, la Bertie di New York e Ontario, il Kuanti dello Yunnan. */
const TAU = 2 * PI;

// ————— Terra

/** Steli nudi che si biforcano sempre in due, ciascuno chiuso da uno sporangio largo e piatto in cima. */
const cooksonia: Anatomy = {
  grounded: true, lods: [1, 0.44, 0.24],
  build(b, rnd) {
    const n = b.q > 0.8 ? 30 : b.q > 0.4 ? 20 : 11;
    for (let i = 0; i < n; i++) {
      const a0 = i * 2.39996, d0 = 0.72 * sqrt((i + 0.5 * rnd()) / n), tall = (0.6 + 0.44 * rnd()) * (1 - 0.3 * d0), once = rnd() < 0.3, forks = once || b.q < 0.4 ? 1 : 2;
      const grow = (p: V3, tilt: number, turn: number, len: number, r: number, left: number, y0: number) => {
        const dir: V3 = [sin(tilt) * cos(turn), cos(tilt), sin(tilt) * sin(turn)], q: V3 = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len], y1 = y0 + len / tall, bow: V3 = [(rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.05];
        b.tube(6, 7, (t) => { const k = 4 * t * (1 - t); return [mix(p[0], q[0], t) + bow[0] * k, mix(p[1], q[1], t), mix(p[2], q[2], t) + bow[2] * k]; }, (t) => r * (1 - 0.22 * t), (t) => [0, mix(y0, y1, t), 0, i], [1, 0, 0.01]);
        if (!left) {
          // Lo stelo si allarga a tromba e regge il disco delle spore.
          const cap = (0.026 + 0.012 * rnd()) * (b.q < 0.4 ? 1.35 : 1), e = 1.1 * cap;
          b.sheet(9, 12, (u, v) => { const g = v * TAU, w = u < 0.55 ? mix(r * 0.78, cap, smooth(0, 0.55, u)) : cap * sqrt(max(0, 1 - ((u - 0.55) / 0.45) ** 3)), h = u < 0.55 ? (u / 0.55) * e : e + 0.35 * cap * smooth(0.55, 1, u); return [q[0] + cos(g) * w + dir[0] * h, q[1] + h, q[2] + sin(g) * w + dir[2] * h]; }, (u) => [1, u, 0, i]);
          return;
        }
        // La seconda biforcazione è girata di un quarto rispetto alla prima.
        const next = turn + PI / 2 + (rnd() - 0.5) * 0.7, open = 0.34 + 0.16 * rnd();
        for (const s of [-1, 1]) grow(q, open * (0.8 + 0.4 * rnd()), next + (s < 0 ? PI : 0), len * (0.62 + 0.2 * rnd()), r * 0.8, left - 1, y1);
      };
      grow([cos(a0) * d0, -0.03, sin(a0) * d0], 0.1 + 0.3 * d0 * rnd(), a0, tall * (forks === 1 ? 0.6 : 0.44), b.q < 0.4 ? 0.019 : 0.0135, forks, 0);
    }
  },
  // Un filo di brezza, e chi passa in mezzo scosta gli steli.
  deform: /* glsl */ `vec3 toBody(vec3 w){ return rot(vec4(-iQuat.xyz,iQuat.w),w); }
vec3 deform(vec3 p){ float k=p.y*p.y, a=uTime*1.7+dot(iPos.xz,vec2(.8,.5)); vec2 d=iPos.xz-uCam.xz; float l=max(length(d),.02), near=smoothstep(.5,.08,l); p+=toBody(k*vec3(.05*sin(a)+.02*sin(a*2.7+iVar.y*20.)+d.x/l*near*.5,0.,.04*sin(a*.8+2.)+d.y/l*near*.5)); return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float h=hash12(vec2(vRig.w,floor(vVar.y*99.))), n=vnoise(vL.xy*60.+vL.z*50.); vec3 stem=mix(vec3(.1,.17,.03),vec3(.16,.21,.045),h*.6+.4*n);
  stem=mix(vec3(.115,.085,.035),stem,smoothstep(.0,.28,vRig.y)); s.rough=.42; s.sss=stem*2.2; thin=.5;
  if(vRig.x<.5) s.alb=stem; else { vec3 ripe=h<.45?vec3(.19,.075,.028):h<.8?vec3(.25,.15,.04):vec3(.13,.16,.04); s.alb=mix(stem,ripe,smoothstep(.3,.62,vRig.y))*(.85+.3*n); s.sss=s.alb*.5; thin=.2; }
  s.ao=mix(.62,1.,smoothstep(.0,.3,vL.y)); }`,
};

/** Centopiedi dalle zampe lunghissime, sul modello delle scutigere: di quelli siluriani restano pezzi di zampa. */
const centopiede: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.3],
  build(b) {
    const N = 15, w = (t: number) => curve([0.02, 0.031, 0.036, 0.037, 0.036, 0.033, 0.027, 0.014], t);
    b.tube(76, 14, (t) => [0, 0.085 + 0.012 * sin(t * PI), mix(-0.44, 0.47, t)], (t) => { const f = (t * N) % 1, r = w(t) * (0.86 + 0.16 * sin(f * PI) ** 0.4); return [r, r * 0.72]; }, (t) => [0, t, 0, 0]);
    b.ball([0, 0.086, -0.462], [0.034, 0.024, 0.04], [1, 0, 0, 0], 12);
    for (const s of [-1, 1] as const) {
      b.ball([s * 0.026, 0.094, -0.472], [0.011, 0.012, 0.016], [3, 0, s, 0], 8);
      b.tube(26, 5, (t) => [s * (0.018 + 0.2 * t - 0.06 * t * t), 0.095 + 0.1 * sin(t * 2.4), -0.49 - 0.42 * t], (t) => 0.0058 * (1 - 0.75 * t), (t) => [2, t, s, 0]);
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1), z = mix(-0.4, 0.43, k), l = mix(0.25, 0.37, k), lean = mix(-0.42, 0.62, k), last = i === N - 1;
        // Coscia in su, ginocchio alto, poi un tarso che si assottiglia come una frusta.
        const leg = (t: number): V3 => last ? [s * (0.02 + 0.12 * t), 0.085 + 0.05 * sin(t * PI) - 0.06 * t, z + 0.62 * t] : [s * (0.025 + l * (0.62 * t + 0.38 * sin(t * 1.5))), 0.085 + 0.15 * sin(min(1, t * 1.55) * PI * 0.62) * (1 - 0.5 * t) - 0.16 * t ** 1.5, z + lean * l * t * (0.7 + 0.5 * t)];
        b.tube(b.q > 0.4 ? 18 : 12, 5, leg, (t) => mix(0.0105, 0.0022, smooth(0, 0.85, t)), (t) => [4, t, s, i]);
      }
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832;
  if(rig.x>3.5){ float a=ph-rig.w*1.05+rig.z*.6, k=smoothstep(.05,1.,rig.y)*(rig.w>13.5?.2:1.); p.z+=k*.075*sin(a); p.y+=k*.05*max(0.,cos(a)); }
  else if(rig.x>1.5&&rig.x<2.5){ float k=rig.y*rig.y; p.x+=k*.05*sin(uTime*2.3+rig.z*1.7+iVar.y*30.); p.y+=k*(.03+.04*sin(uTime*3.1+rig.z+iVar.y*20.)); }
  p.x+=.012*sin(ph*.5+p.z*7.); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*60.+vVar.y*30.); vec3 b=mix(vec3(.2,.1,.035),vec3(.13,.075,.04),smoothstep(.3,.7,vVar.y)); s.rough=.36; s.f0=.045;
  if(vRig.x<.5){ float f=fract(vRig.y*15.), d=sin(vT.y*6.2832); vec3 c=b*(.6+.5*n); c=mix(c,b*.3,smoothstep(.14,.0,f)); c=mix(c,vec3(.36,.22,.09),smoothstep(.55,.9,d)*smoothstep(.2,.45,f)*.6); s.alb=mix(vec3(.28,.2,.1),c,smoothstep(-.6,.0,d)); }
  else if(vRig.x<1.5) s.alb=b*.8; else if(vRig.x<2.5) s.alb=mix(b,vec3(.3,.19,.08),vRig.y);
  else if(vRig.x<3.5){ s.alb=vec3(.012); s.rough=.12; }
  else { float bd=step(.5,fract(vRig.y*4.5)); s.alb=mix(vec3(.33,.21,.09),b*.55,bd*(1.-.6*vRig.y)); s.sss=vec3(.05,.03,.01); } }`,
};

/** Millepiedi primitivo: capo ovale diviso sulla mezzeria, dieci anelli che si stringono verso il capo, coda gonfia. */
const kampecaride: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.3],
  build(b) {
    const N = 10, Z0 = -0.36, Z1 = 0.36, r = (t: number) => mix(0.062, 0.092, t ** 0.8);
    b.tube(90, 20, (t) => [0, 0.085 + 0.01 * t, mix(Z0, Z1, t)], (t) => { const f = (t * N) % 1, k = r(t) * (0.84 + 0.18 * sin(f * PI) ** 0.45); return [k, k * 0.86]; }, (t) => [0, t, 0, 0]);
    b.sheet(18, 20, (u, v) => { const g = v * TAU, w = sin(u * PI) ** 0.62 * 0.104; return [cos(g) * w, 0.096 + sin(g) * w * 0.84, mix(Z1 - 0.012, 0.5, u)]; }, (u, v) => [1, u, 0, v]);
    b.sheet(20, 24, (u, v) => { const g = v * TAU, w = sin(u * PI) ** 0.6 * 0.07, x = cos(g) * w, dent = 1 - 0.16 * exp(-((x / 0.012) ** 2)) * smooth(-0.2, 0.4, sin(g)); return [x, 0.08 + sin(g) * w * 0.82 * dent, mix(-0.48, Z0 + 0.01, u)]; }, (u, v) => [2, u, 0, v]);
    for (const s of [-1, 1] as const) {
      b.tube(10, 5, (t) => [s * (0.035 + 0.06 * t), 0.085 + 0.03 * sin(t * 3), -0.46 - 0.09 * t], () => 0.008, (t) => [4, t, s, 30]);
      for (let i = 0; i < 2 * N; i++) { const z = mix(Z0, Z1, (i + 0.5) / (2 * N)), w = r((i + 0.5) / (2 * N)); b.tube(7, 5, (t) => [s * (w * 0.6 + 0.05 * sin(t * 1.9)), 0.05 + 0.012 * sin(t * PI) - 0.052 * t, z + 0.008 * t], (t) => 0.0075 * (1 - 0.7 * t), (t) => [3, t, s, i]); }
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832; if(rig.x>2.5&&rig.x<3.5){ float a=ph-rig.w*.75; p.z+=rig.y*.02*sin(a); p.y+=rig.y*.018*max(0.,cos(a)); } p.y+=.003*sin(ph-p.z*16.); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*70.+vL.y*40.), near=smoothstep(1.2,.3,dist), d=sin(vT.y*6.2832); vec3 b=mix(vec3(.115,.062,.036),vec3(.085,.06,.048),smoothstep(.3,.7,vVar.y)), c=b*(.7+.6*n); s.rough=.33; s.f0=.05;
  if(vRig.x<.5){ float f=fract(vRig.y*10.); c=mix(c,b*.25,smoothstep(.12,.0,f)+smoothstep(.93,1.,f)); vec2 q=vec2(vRig.y*110.,vT.y*36.); float tb=smoothstep(.36,.1,length(fract(q+vec2(.5*floor(q.y),0.))-.5)); s.n=bump(s.n,tb*.003,near); c*=1.+.35*tb*near; c=mix(vec3(.2,.13,.075),c,smoothstep(-.8,-.2,d)); }
  else if(vRig.x<2.5) c*=1.12; else c=vec3(.26,.16,.085);
  s.alb=c; s.ao=mix(.5,1.,smoothstep(.0,.07,vL.y)); }`,
};

// ————— Euripteridi

/** Scudo del capo più dodici anelli: sette larghi, cinque stretti e appuntiti ai lati. `half` è la semilarghezza. */
const armour = (b: Build, half: (z: number) => number, [head, waist, end]: V3, spikes: number, high: number) => {
  const ring = (z: number) => (z < head ? 0 : z < waist ? ((z - head) / (waist - head)) * 7 : 7 + ((z - waist) / (end - waist)) * 5);
  for (const top of [1, -1] as const) b.sheet(130, top > 0 ? 30 : 12, (u, v) => {
    const z = mix(-0.5, end, u), c = (v * 2 - 1) * top, k = abs(c), w = half(z), g = ring(z), f = g - Math.floor(g), body = z > head, tail = smooth(waist - 0.01, waist + 0.03, z);
    const x = c * w * (body ? 1 + mix(0.05, spikes, tail) * f ** 2 * smooth(0.5, 1, k) : 1), y = (top > 0 ? high : -0.42 * high) * (1 - k ** 2.6) ** 0.75 * min(1, w / 0.05) * (body ? 0.9 + 0.17 * f : 1) + (top > 0 && !body ? 0.1 * high * exp(-((Math.hypot(x, z + 0.4) / 0.018) ** 2)) : 0);
    return [x, y + 0.062, z];
  }, (u, v) => [0, u, (v * 2 - 1) * top, top]);
};
/** Remo: la sesta zampa, sottile alla base e larga e piatta in fondo. */
const paddle = (b: Build, s: 1 | -1, path: (t: number) => V3, wide: number) => b.tube(30, 12, path, (t) => { const f = curve([0.3, 0.27, 0.25, 0.28, 0.5, 0.92, 1, 0.72, 0.06], t) * wide; return [f, f * mix(0.75, 0.16, smooth(0.38, 0.62, t))]; }, (t) => [5, t, s, 0]);
const PLATES = (head: string, waist: string, end: string) => `float g=z<${head}?0.:z<${waist}?(z-(${head}))/(${waist}-(${head}))*7.:7.+(z-${waist})/(${end}-${waist})*5., f=fract(g), bd=step(${head},z);`;

const eurypterus: Anatomy = {
  grounded: true, lods: [1, 0.55, 0.3],
  build(b) {
    const half = (z: number) => (z < -0.3 ? mix(0.108, 0.13, smooth(-0.48, -0.31, z)) * sqrt(max(0, 1 - ((-0.3 - z) / 0.202) ** 6)) : z < 0.01 ? curve([0.128, 0.143, 0.15, 0.15, 0.143, 0.128, 0.106, 0.085], (z + 0.3) / 0.31) : curve([0.079, 0.066, 0.056, 0.048, 0.042, 0.036], (z - 0.01) / 0.255));
    armour(b, half, [-0.3, 0.01, 0.265], 0.42, 0.05);
    b.tube(24, 8, (t) => [0, 0.064 + 0.012 * t, 0.255 + 0.25 * t], (t) => { const r = 0.024 * (1 - t) ** 0.8 + 0.0012; return [r, r * 0.6]; }, (t) => [1, t, 0, 0]);
    for (const s of [-1, 1] as const) {
      // Occhi composti a mezzaluna, sul dorso dello scudo.
      b.tube(14, 9, (t) => { const a = mix(-1.35, 1.35, t); return [s * (0.047 + 0.024 * cos(a)), 0.105 - 0.05 * (1 - cos(a)) * 0.2, -0.408 + 0.034 * sin(a)]; }, (t) => 0.0135 * sin(PI * mix(0.12, 0.88, t)) ** 0.8, [3, 0, s, 0]);
      b.ball([s * 0.008, 0.115, -0.4], [0.005, 0.003, 0.005], [3, 0, s, 1], 6);
      b.spine([s * 0.016, 0.045, -0.485], [s * 0.012, 0.025, -0.53], 0.009, [4, 0.1, s, 0], [s * 0.006, 0, 0], 5, 5);
      // Tre paia di zampe corte e spinose, poi una più lunga quasi liscia.
      ([[-0.46, 0.13, -0.09, 1], [-0.43, 0.165, -0.07, 1], [-0.39, 0.2, -0.02, 1], [-0.345, 0.27, 0.1, 0]] as const).forEach(([z, l, back, spiny], i) => {
        const leg = (t: number): V3 => [s * (0.05 + l * (0.4 * t + 0.6 * sin(t * 1.45))), 0.05 + 0.07 * sin(t * 2.4) * (1 - 0.4 * t) - 0.062 * t, z + back * t];
        b.tube(18, 7, leg, (t) => mix(0.0135, 0.0042, t) * (0.84 + 0.22 * abs(sin(t * 6 * PI))), (t) => [4, t, s, i]);
        if (spiny && b.q > 0.4) for (let k = 2; k < 7; k++) { const p = leg(k / 7), h = k / 7; for (const e of [-1, 1]) b.spine(p, [p[0] + s * 0.016, max(0.002, p[1] - 0.03), p[2] - 0.016 + 0.018 * e], 0.0034, [4, h, s, i], [0, 0, 0], 3, 4); }
      });
      paddle(b, s, (t) => [s * (0.07 + 0.25 * sin(t * 1.35)), 0.05 + 0.024 * sin(t * PI), -0.315 + 0.05 * t + 0.13 * t * t], 0.05);
    }
  },
  // Sul fondo cammina; appena si stacca, raccoglie le zampe e batte i remi.
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832, up=smoothstep(.45,1.4,(iPos.y-terrainH(iPos.xz))/iPos.w);
  if(rig.x>3.5&&rig.x<4.5){ float a=ph+rig.w*2.1+(rig.z>0.?3.14:0.), k=smoothstep(.12,1.,rig.y); p.z+=k*mix(.04*sin(a),.09+.02*rig.w,up); p.y+=k*mix(.034*max(0.,cos(a)),.02,up); p.x-=rig.z*k*up*(.05+.025*rig.w); }
  else if(rig.x>4.5){ float k=smoothstep(.0,1.,rig.y), st=sin(ph), rec=cos(ph); p.z+=k*mix(.02*sin(ph*.5+rig.z),.13*st+.05,up); p.y+=k*mix(.01*sin(uTime*.8+rig.z*2.),.07*rec,up); p.x-=rig.z*k*up*.05*st; }
  float tail=max(0.,p.z-.02); p.y+=tail*(.05+.05*sin(uTime*.5+iVar.y*20.)+up*.09*sin(ph-p.z*3.)); p.x+=tail*.1*sin(uTime*.6+iVar.y*31.); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*42.+vVar.y*50.)*.6+vnoise(vL.xz*130.)*.4, near=smoothstep(2.6,.5,dist), z=vL.z; vec3 b=mix(vec3(.21,.155,.062),vec3(.145,.1,.05),smoothstep(.25,.75,vVar.y)), c=b*(.62+.7*n); s.rough=.34; s.f0=.05;
  if(vRig.x<.5){ ${PLATES('-.3', '.01', '.265')} c=mix(c,b*.26,bd*smoothstep(.13,.0,f)); c=mix(c,vec3(.36,.26,.115),bd*smoothstep(.68,1.,f)*.5); c*=mix(1.,.72,smoothstep(.02,.1,z)*.7);
    // File di squamette a mezzaluna, come sulla cuticola fossile; più scura la mezzeria.
    vec2 q=vec2(vL.x*64.,z*52.); q.x+=.5*floor(q.y); vec2 m=fract(q)-.5; float sc=smoothstep(.12,.04,abs(length(m*vec2(1.,1.3)-vec2(0.,-.1))-.3))*step(0.,m.y); c=mix(c,b*.22,sc*.7*near); c*=1.-.3*smoothstep(.035,.0,abs(vL.x))*bd; s.n=bump(s.n,sc*.003+n*.003,near);
    float rim=smoothstep(.9,.97,abs(vRig.z)); c=mix(c,vec3(.34,.24,.11),rim*.5*(1.-bd)); if(vRig.w<0.) c=mix(c,vec3(.38,.3,.17),.75); s.ao=mix(.55,1.,smoothstep(.035,.075,vL.y)); }
  else if(vRig.x<1.5){ c=mix(c*.7,vec3(.05,.03,.018),smoothstep(.5,1.,vRig.y)); }
  else if(vRig.x<3.5){ c=vec3(.016,.014,.013); s.rough=.12; s.f0=.08; }
  else if(vRig.x<4.5) c=mix(c,vec3(.33,.24,.11),smoothstep(.55,.95,fract(vRig.y*6.))*.6);
  else { float sg=vRig.y*7.; c=mix(c,vec3(.32,.23,.1),.35+.3*smoothstep(.8,1.,fract(sg))); c*=1.-.45*smoothstep(.1,.0,fract(sg)); s.sss=vec3(.06,.045,.015)*smoothstep(.5,.7,vRig.y); }
  s.alb=c; }`,
};

/** Pterigotide: snello, due metri, occhi agli angoli del capo, pinze protese in avanti e una coda a paletta. */
const acutiramus: Anatomy = {
  grounded: false, lods: [1, 0.55, 0.3],
  build(b) {
    const half = (z: number) => (z < -0.33 ? 0.086 * (1 - max(0, (-0.33 - z) / 0.172) ** 9) ** 0.5 * mix(0.9, 1, smooth(-0.5, -0.35, z)) : z < 0.07 ? curve([0.088, 0.098, 0.103, 0.104, 0.101, 0.094, 0.084, 0.073], (z + 0.33) / 0.4) : curve([0.07, 0.061, 0.054, 0.049, 0.045, 0.042], (z - 0.07) / 0.27));
    armour(b, half, [-0.33, 0.07, 0.34], 0.1, 0.045);
    // Telson largo e piatto, con una cresta di nodi sulla mezzeria e il margine seghettato.
    for (const top of [1, -1] as const) b.sheet(30, 18, (u, v) => { const c = (v * 2 - 1) * top, w = curve([0.04, 0.052, 0.066, 0.076, 0.076, 0.06, 0.03, 0.002], u) * (1 + 0.05 * abs(((u * 13) % 1) - 0.5) * smooth(0.3, 0.6, u)); return [c * w, 0.064 + top * 0.009 * (1 - c * c) + (top > 0 ? 0.014 * exp(-(((c * w) / 0.006) ** 2)) * (0.6 + 0.4 * sin(u * 60)) * (1 - u) : 0), 0.335 + 0.165 * u]; }, (u, v) => [1, u, (v * 2 - 1) * top, top]);
    for (const s of [-1, 1] as const) {
      b.ball([s * 0.066, 0.074, -0.462], [0.024, 0.02, 0.034], [3, 0, s, 0], 14);
      // Cheliceri in tre pezzi: un braccio lungo e due dita con denti di lunghezza diversa.
      const arm = (t: number): V3 => [s * (0.028 + 0.075 * sin(t * 2.1)), 0.045 - 0.018 * sin(t * PI), -0.47 - 0.24 * t];
      b.tube(22, 10, arm, (t) => { const r = mix(0.016, 0.028, smooth(0.45, 1, t)) * (1 - 0.18 * exp(-(((t - 0.5) / 0.05) ** 2))); return [r, r * 0.8]; }, (t) => [2, t, s, 0]);
      const root = arm(0.97);
      for (const free of [0, 1] as const) {
        const e = free ? -1 : 1, ram = (t: number): V3 => [root[0] + s * e * (0.012 + 0.03 * sin(t * PI) - 0.018 * t), root[1] + 0.004, root[2] - 0.145 * t - (free ? 0 : 0.012 * t)];
        b.tube(18, 8, ram, (t) => { const r = 0.0165 * (1 - t) ** 0.6 + 0.0015; return [r, r * 0.55]; }, (t) => [2, t, s, 1 + free]);
        for (let k = 1; k < 11; k++) { const t = k / 11.5, p = ram(t), l = (k % 4 === 2 ? 0.024 : 0.011) * (1 - 0.4 * t); b.spine(p, [p[0] - s * e * (l + 0.008), p[1], p[2] - 0.002 + 0.007 * t], 0.0048, [6, t, s, 1 + free], [0, 0, 0], 4, 5); }
      }
      ([[-0.44, 0.13, -0.05], [-0.41, 0.17, 0], [-0.385, 0.2, 0.06], [-0.36, 0.22, 0.13]] as const).forEach(([z, l, back], i) => b.tube(18, 6, (t) => [s * (0.045 + l * (0.5 * t + 0.45 * sin(t * 1.4))), 0.045 + 0.05 * sin(t * 2.4) * (1 - 0.4 * t) - 0.07 * t, z + back * t], (t) => mix(0.0088, 0.0024, t) * (0.86 + 0.2 * abs(sin(t * 6 * PI))), (t) => [4, t, s, i]));
      paddle(b, s, (t) => [s * (0.055 + 0.2 * sin(t * 1.35)), 0.045 + 0.018 * sin(t * PI), -0.345 + 0.05 * t + 0.13 * t * t], 0.037);
    }
  },
  deform: /* glsl */ `vec3 deform(vec3 p){ float ph=iVar.z*6.2832;
  if(rig.x>3.5&&rig.x<4.5){ float k=smoothstep(.1,1.,rig.y); p.z+=k*(.07+.02*sin(uTime*.9+rig.w*1.3+rig.z)); p.y-=k*.012*sin(uTime*1.1+rig.w+rig.z*2.); p.x-=rig.z*k*.05; }
  else if(rig.x>4.5&&rig.x<5.5){ float k=rig.y; p.z+=k*(.1*sin(ph)+.03); p.y+=k*.055*cos(ph); p.x-=rig.z*k*.035*sin(ph); }
  else if(rig.x>5.5||(rig.x>1.5&&rig.x<2.5)){ float far=rig.w<.5?rig.y:1., g=.5+.5*sin(uTime*.33+iVar.y*40.); p.y+=far*.02*sin(uTime*.41+rig.z*.9+iVar.y*17.); p.x+=rig.z*far*.014*sin(uTime*.3+rig.z); if(rig.w>.5) p.x+=rig.z*(rig.w<1.5?1.:-1.)*rig.y*.03*g; }
  float tail=max(0.,p.z+.05); p.y+=tail*tail*(.16*sin(ph-p.z*2.6)+.05*sin(uTime*.4+iVar.y*20.)); ${BEND} return p; }`,
  surface: /* glsl */ `void liveSurface(inout Surf s, float dist){ float n=vnoise(vL.xz*30.+vVar.y*50.)*.6+vnoise(vL.xz*90.)*.4, near=smoothstep(7.,1.6,dist), z=vL.z; vec3 b=mix(vec3(.13,.095,.055),vec3(.1,.075,.055),vVar.y), c=b*(.6+.75*n); s.rough=.36; s.f0=.05;
  float blot=smoothstep(.5,.68,vnoise(vL.xz*vec2(16.,11.)+vVar.y*30.)); c=mix(c,vec3(.24,.175,.09),blot*.45);
  if(vRig.x<.5){ ${PLATES('-.33', '.07', '.34')} c=mix(c,b*.22,bd*smoothstep(.1,.0,f)); c=mix(c,vec3(.27,.19,.095),bd*smoothstep(.78,1.,f)*.5);
    vec2 q=vec2(vL.x*105.,z*64.); q.x+=.5*floor(q.y); vec2 m=fract(q)-.5; float sc=smoothstep(.13,.04,abs(length(m*vec2(1.,1.2)-vec2(0.,-.1))-.32))*step(0.,m.y); c=mix(c,b*.2,sc*.75*near); s.n=bump(s.n,sc*.0018+n*.0015,near); if(vRig.w<0.) c=mix(c,vec3(.37,.3,.2),.7); }
  else if(vRig.x<1.5){ c=mix(c,vec3(.27,.19,.095),.4*smoothstep(.75,1.,abs(vRig.z))); if(vRig.w<0.) c=mix(c,vec3(.37,.3,.2),.6); }
  else if(vRig.x<2.5) c=mix(c*1.15,vec3(.09,.045,.025),step(.5,vRig.w)*smoothstep(.4,1.,vRig.y));
  else if(vRig.x<3.5){ c=vec3(.02,.019,.02); s.rough=.13; s.f0=.09; }
  else if(vRig.x<4.5) c=mix(c,vec3(.27,.19,.1),.4); else if(vRig.x<5.5){ c=mix(c,vec3(.27,.19,.095),.3); c*=1.-.4*smoothstep(.1,.0,fract(vRig.y*7.)); } else { c=mix(vec3(.16,.09,.045),vec3(.03,.018,.014),vRig.y); s.rough=.25; }
  s.alb=c; }`,
};

// ————— Pesci con le mascelle

/** Quasi completo nella roccia: 26 cm senza la coda, corpo alto, tre piastre sulla schiena, spine davanti alle pinne. */
const guiyu = pesce({
  wide: [0.03, 0.052, 0.066, 0.076, 0.08, 0.078, 0.07, 0.056, 0.04, 0.025, 0.013], high: [0.035, 0.085, 0.125, 0.158, 0.172, 0.168, 0.148, 0.117, 0.082, 0.056, 0.043], low: 0.9, end: 0.34, tail: [0.175, 0.13, 0.16], eye: [0.105, 0.34, 0.021], thick: 0.0145,
  fins: [[-0.12, 'su', 0.13, 0.095, 0.085, 0.165], [0.12, 'su', 0.13, 0.085, 0.07, 0.125], [0.18, 'giu', 0.12, 0.075, 0.065, 0.095], [-0.24, 'petto', 0.075, 0.12, 0.1, 0.17], [0, 'ventre', 0.07, 0.065, 0.06, 0.095]],
  tone: `vec3 back=mix(vec3(.105,.115,.05),vec3(.15,.115,.045),smoothstep(.3,.7,vVar.y)), belly=vec3(.46,.38,.2);`,
  skin: `float head=smoothstep(.275,.262,t-.035*(1.-d)*step(d,1.)*.3); ${RHOMBS('27.', '15.')} float ridge=.5+.5*sin(vT.y*330.+sin(t*40.)*.6); vec3 v=voro(vec2(t*22.,vT.y*9.),4.); float plate=smoothstep(.0,.05,v.x);
    c=mix(c,vec3(.42,.32,.12),smoothstep(-.35,.1,d)*smoothstep(.75,.25,d)*.55); c*=mix(1.,mix(mix(.38,1.,seam),mix(.45,1.,plate),head),near*.9)*(.75+.45*n); c*=1.+.22*(ridge-.5)*near;
    float band=smoothstep(.15,.6,sin(t*34.+vVar.y*6.)+.6*n)*smoothstep(.0,.5,d)*(1.-head); c=mix(c,back*.45,band*.55); ${FACE('.275', '.12')} s.n=bump(s.n,(seam*.0035*(1.-head)+plate*.003*head+ridge*.0006),near); s.rough=.21; s.f0=.075;`,
});

/** Se ne conoscono mascelle e capo: denti a cono sul bordo, tozzi e tondi all'interno. Il corpo segue i parenti stretti. */
const megamastax = pesce({
  wide: [0.03, 0.058, 0.07, 0.078, 0.083, 0.082, 0.075, 0.062, 0.046, 0.03, 0.016], high: [0.028, 0.06, 0.08, 0.094, 0.104, 0.106, 0.1, 0.086, 0.066, 0.048, 0.037], low: 0.95, end: 0.33, tail: [0.18, 0.135, 0.14], eye: [0.075, 0.52, 0.0125], thick: 0.009, chin: 0.26,
  fins: [[0.02, 'su', 0.1, 0.075, 0.075, 0.075], [0.19, 'su', 0.1, 0.075, 0.07, 0.06], [0.2, 'giu', 0.1, 0.07, 0.07, 0.05], [-0.21, 'petto', 0.065, 0.11, 0.085, 0.09], [0.06, 'ventre', 0.06, 0.06, 0.06, 0.05]],
  more(b, o) {
    const { T, edge } = jaw(b, o, { to: 0.235, open: 0.026 });
    for (const s of [-1, 1] as const) {
      for (let i = 0; i < 17; i++) { const u = 0.03 + 0.86 * (i / 16), t = T(u), x = s * o.w(t), l = 0.0085 + 0.004 * ((i * 7) % 3 === 0 ? 1 : 0), z = o.z(t), roof = o.roof(t); b.spine([x * 0.93, edge(u) - 0.002, z], [x * 0.9, edge(u) + l, z + 0.002], 0.0032, [4, 0, s, 0], [0, 0, 0], 4, 5); b.spine([x * 0.62, roof + 0.007, z], [x * 0.66, roof - l, z + 0.002], 0.0032, [4, 0, s, 0], [0, 0, 0], 4, 5); }
      for (let i = 0; i < 5; i++) { const u = 0.16 + 0.13 * i, t = T(u); b.ball([s * o.w(t) * 0.66, edge(u) - 0.003, o.z(t)], [0.0075, 0.0085, 0.0095], [4, 0, s, 1], 7); }
    }
  },
  tone: `vec3 back=mix(vec3(.075,.08,.062),vec3(.1,.08,.05),smoothstep(.3,.7,vVar.y)), belly=vec3(.42,.37,.27);`,
  skin: `if(vRig.w>1.) d=-sqrt(max(0.,1.-vRig.z*vRig.z)); float head=smoothstep(.29,.275,t); ${RHOMBS('34.', '17.')} float ridge=.5+.5*sin(vT.y*300.); vec3 v=voro(vec2(t*20.+vRig.w*9.,(vRig.w>1.?vRig.z*1.7:vT.y*9.)),4.); float plate=smoothstep(.0,.05,v.x), pit=smoothstep(.3,.12,length(fract(vec2(t*120.,vT.y*60.))-.5));
    c=mix(belly,back,smoothstep(-.6,.15,d)); c*=mix(1.,mix(mix(.4,1.,seam),mix(.5,1.,plate)*(1.-.3*pit),head),near*.9)*(.7+.55*n);
    float blot=smoothstep(.52,.66,vnoise(vec2(t*17.,vT.y*11.)+vVar.y*20.))*smoothstep(-.2,.3,d); c=mix(c,vec3(.035,.034,.028),blot*.75); c=mix(c,vec3(.13,.045,.035),step(vRig.w,1.)*smoothstep(.215,.2,t)*smoothstep(-.12,-.3,d));
    float gl=t-(.285-.03*d*d); c=mix(c,back*.25,smoothstep(.008,.0,abs(gl))*smoothstep(.8,.5,d)); s.n=bump(s.n,(seam*.0022*(1.-head)+plate*.002*head+ridge*.0003),near); s.rough=.24; s.f0=.07;`,
});

/** Corazza da placoderma, ma le ossa della bocca sono già quelle dei pesci ossei, e le nostre. */
const entelognathus = pesce({
  wide: [0.055, 0.098, 0.124, 0.136, 0.137, 0.124, 0.096, 0.066, 0.043, 0.026, 0.013], high: [0.05, 0.092, 0.122, 0.142, 0.144, 0.128, 0.102, 0.078, 0.057, 0.042, 0.034], low: 0.62, end: 0.35, tail: [0.16, 0.1, 0.12], eye: [0.075, 0.3, 0.02], thick: 0.014,
  fins: [[0.02, 'su', 0.15, 0.075, 0.07, 0.1], [0.2, 'giu', 0.1, 0.06, 0.055, 0.07], [-0.13, 'petto', 0.08, 0.12, 0.08, 0], [0.07, 'ventre', 0.06, 0.06, 0.05, 0]],
  tone: `vec3 back=mix(vec3(.2,.13,.07),vec3(.15,.115,.075),smoothstep(.3,.7,vVar.y)), belly=vec3(.45,.36,.24);`,
  skin: `float arm=smoothstep(.485,.47,t+.03*d); ${RHOMBS('21.', '11.')} vec3 v=voro(vec2(t*11.+.4,vT.y*6.),7.); float plate=smoothstep(.0,.035,v.x), tub=smoothstep(.42,.16,length(fract(vec2(t*95.,vT.y*62.+.5*floor(t*95.)))-.5));
    c*=mix(1.,mix(mix(.42,1.,seam),mix(.35,1.,plate),arm),near*.9)*(.7+.5*n); c=mix(c,c*1.7+.02,tub*arm*near*.6); c=mix(c,vec3(.075,.048,.03),smoothstep(.55,.72,vnoise(vec2(t*10.,vT.y*8.)+vVar.y*20.))*.55*smoothstep(-.1,.4,d));
    float jo=abs(t-.262-.02*d); c=mix(c,back*.2,smoothstep(.012,.004,jo)*smoothstep(-.4,-.1,d)); ${FACE('.262', '.11')} s.n=bump(s.n,(tub*.0025+plate*.004)*arm+seam*.003*(1.-arm),near); s.rough=.42;`,
});

/** Undici centimetri nella roccia dell'Ontario: spine diritte e costolate davanti a ogni pinna. */
const nerepisacanthus = pesce({
  wide: [0.026, 0.045, 0.055, 0.06, 0.06, 0.055, 0.047, 0.037, 0.027, 0.018, 0.01], high: [0.034, 0.076, 0.103, 0.122, 0.13, 0.126, 0.11, 0.087, 0.062, 0.044, 0.034], low: 0.95, end: 0.35, tail: [0.17, 0.11, 0.13], eye: [0.075, 0.3, 0.031], thick: 0.0125,
  fins: [[-0.11, 'su', 0.085, 0.075, 0.06, 0.143], [0.15, 'su', 0.08, 0.055, 0.045, 0.1], [0.14, 'giu', 0.08, 0.055, 0.045, 0.1], [-0.26, 'petto', 0.05, 0.085, 0.11, 0.188], [0.02, 'ventre', 0.045, 0.036, 0.032, 0.063]],
  tone: `vec3 back=mix(vec3(.12,.15,.13),vec3(.16,.155,.1),smoothstep(.3,.7,vVar.y)), belly=vec3(.44,.43,.34);`,
  skin: `${RHOMBS('58.', '30.')} float head=smoothstep(.235,.22,t); c=mix(c,vec3(.33,.35,.29),smoothstep(-.5,-.1,d)*smoothstep(.55,.1,d)*.7); c*=mix(1.,mix(.6,1.05,seam),near*.8*(1.-head))*(.85+.25*n); c=mix(c,back*.45,smoothstep(.14,.05,abs(d-.12))*.4*smoothstep(.2,.35,t)); ${FACE('.235', '.13')} s.n=bump(s.n,seam*.0016*(1.-head),near); s.rough=.2; s.f0=.09;`,
});

export const SILURIANO = { cooksonia, centopiede, kampecaride, eurypterus, acutiramus, nerepisacanthus, guiyu, megamastax, entelognathus };
