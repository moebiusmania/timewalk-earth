import { HOT_SPRINGS, IRON_SCARP, SEA_LEVEL } from './layout';
import type { EraDef, Site } from './types';

const springGlsl = HOT_SPRINGS.map((p) => `vec3(${p.x.toFixed(1)},${p.z.toFixed(1)},${p.r.toFixed(1)})`).join(',');
const nearSpring = (s: Site) => HOT_SPRINGS.some((p) => Math.hypot(s.x - p.x, s.z - p.z) < p.r * 1.12);

export const archeano: EraDef = {
  id: 'archeano',
  content: {
    eon: 'Archeano', epithet: 'Ferro', span: '4.000 – 2.500 Ma', moment: '3.430 milioni di anni fa', scene: 'La costa delle stromatoliti',
    intro: 'Le prime terre emerse sono isole vulcaniche in un oceano carico di ferro. Sulla piana di marea, tappeti di microbi costruiscono roccia.',
    facts: [
      { label: 'Durata del giorno', value: '≈ 13 – 15 ore', note: 'ritmiti di marea del Moodies Group, 3.200 Ma' },
      { label: 'Distanza della Luna', value: '≈ 296.000 km', note: '46 raggi terrestri: maree più ampie di oggi' },
      { label: 'Atmosfera', value: 'N₂, CO₂, metano', note: 'CH₄ oltre 5.000 ppmv, circa 2.500 volte oggi' },
      { label: 'Ossigeno', value: '< 1 milionesimo', note: 'del livello attuale' },
      { label: 'Temperatura media', value: '0 – 40 °C' },
      { label: 'Luminosità del Sole', value: '77 %', note: 'rispetto a oggi' },
      { label: 'Vita', value: 'solo microbica', note: 'stromatoliti di Strelley Pool, Australia' },
    ],
    observations: [
      { title: 'Stromatoliti', place: { thing: 'stromatolite', reach: 18 }, source: 'Allwood et al. 2006', data: [{ label: 'età di quelle di Strelley Pool, in Australia', value: '3.430 Ma' }],
        text: 'Non sono rocce qualunque: sono strati di sedimento intrappolati, lamina dopo lamina, da tappeti di microbi. Crescono di pochissimo ogni anno. A Strelley Pool se ne riconoscono forme a cono e a cupola.' },
      { title: 'Tappeti microbici', place: { on: (h) => h.field.maskAt(h.x, h.z, 2) > 0.45 && h.h > -0.5, reach: 11 }, source: 'Noffke et al. 2013', data: [{ label: 'età delle tracce più antiche, Dresser Formation', value: '3.480 Ma' }],
        text: 'Questa pellicola scura è viva: miliardi di microbi in strati sottili, incollati alla sabbia. Tengono insieme il fondo a ogni marea e vi lasciano grinze e strappi che la roccia ha conservato.' },
      { title: 'Sorgenti idrotermali', place: { on: (h) => HOT_SPRINGS.some((p) => Math.hypot(h.x - p.x, h.z - p.z) < p.r * 1.15), reach: 130 }, source: 'Djokic et al. 2017', data: [{ label: 'età di sorgenti simili, già abitate', value: '3.480 Ma' }],
        text: 'Acqua quasi bollente risale dal calore di un vulcano. I colori attorno alla pozza sono microbi diversi, ognuno alla temperatura che sopporta: è una delle ipotesi su dove la vita abbia preso piede.' },
      { title: 'Terrazze di geyserite', place: { on: (h) => h.face === 'suolo' && h.field.maskAt(h.x, h.z, 1) > 0.22, reach: 20 }, source: 'Djokic et al. 2017',
        text: 'Raffreddandosi, l’acqua lascia la silice che portava disciolta e costruisce gradini bianchi. È una roccia che si forma solo attorno a geyser e sorgenti calde sulla terraferma: per questo, dove la si trova, si sa che cosa c’era.' },
      { title: 'Mare verde', place: { on: (h) => h.face === 'mare' && h.h < -0.9, reach: 900 }, source: 'Matsuo et al. 2025',
        text: 'Senza ossigeno il ferro resta disciolto nell’acqua. Dove si ossida, gli idrossidi assorbono il blu e l’acqua il rosso: all’occhio resta il verde.' },
      { title: 'Ferro a bande', place: { x: IRON_SCARP.x, z: IRON_SCARP.z, r: 26, up: 4, reach: 150 }, source: 'Klein 2005',
        text: 'Ferro precipitato in fondo al mare, a strati alternati di ematite rossa e selce, poi sollevato fin qui. Gran parte dell’acciaio di oggi viene da sedimenti nati così.' },
      { title: 'Sabbia nera', place: { on: (h) => h.face === 'suolo' && h.h > 0.1 && h.h < 2.4 && h.slope < 0.5 && h.field.maskAt(h.x, h.z, 2) < 0.25 && h.field.maskAt(h.x, h.z, 1) < 0.1, reach: 11 }, source: 'Arndt & Lesher',
        text: 'Niente sabbia chiara di quarzo: per farla servono grandi continenti di granito da consumare. Questi grani vengono da lave scure, basalti e komatiiti, ricche di ferro e di un minerale verde, l’olivina.' },
      { title: 'Isole vulcaniche', place: { x: -3300, z: -5200, r: 1300, up: -120, reach: 7600 }, source: 'Arndt & Lesher', data: [{ label: 'temperatura delle lave più calde, le komatiiti', value: '≈ 1.600 °C' }],
        text: 'Le prime terre emerse sono soprattutto vulcani. Il mantello è molto più caldo di oggi e ne escono komatiiti, lave quasi 400 °C più calde dei basalti: dopo l’Archeano diventeranno rarissime.' },
      { title: 'Foschia di metano', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.66 }, source: 'Catling & Zahnle 2020', data: [{ label: 'metano rispetto a oggi', value: '× 2.500' }, { label: 'ossigeno rispetto a oggi', value: '< 1 milionesimo' }],
        text: 'Il metano dei microbi, colpito dai raggi ultravioletti, può formare una nebbia di molecole organiche come quella di Titano. Scalda il pianeta e tinge il cielo d’arancione. Quest’aria per noi sarebbe irrespirabile.' },
      { title: 'La Luna e le maree', place: { sky: [34, 33], r: 0.6 }, source: 'Farhat et al. 2022', data: [{ label: 'distanza', value: '≈ 296.000 km' }, { label: 'durata del giorno', value: '13 – 15 ore' }],
        text: 'È più vicina di oggi di quasi un quarto, e la sua attrazione solleva maree più che doppie. Il giorno è breve: l’acqua copre e scopre questa piana molto più spesso.' },
      { title: 'Il Sole debole', place: { sky: [-30, 17], r: 0.6 }, source: 'Gough 1981', data: [{ label: 'luminosità rispetto a oggi', value: '77 %' }],
        text: 'Con un Sole così la Terra di oggi gelerebbe da un polo all’altro. Eppure qui l’acqua è liquida: a scaldare sono l’anidride carbonica e il metano, molto più abbondanti.' },
    ],
    tour: ['Tappeti microbici', 'Stromatoliti', 'Mare verde', 'Sabbia nera', 'Ferro a bande', 'Terrazze di geyserite', 'Sorgenti idrotermali'],
    licence: 'Il tono arancione della foschia è un’ipotesi: dipende dal rapporto fra metano e CO₂, che è ancora discusso. Colori e densità dei tappeti microbici sono ricostruiti da analoghi attuali.',
    sources: ['Catling & Zahnle 2020, Science Advances 6', 'Matsuo et al. 2025, Nature Ecology & Evolution 9', 'Farhat et al. 2022, A&A 665, L1', 'Allwood et al. 2006, Nature 441', 'Djokic et al. 2017, Nature Communications 8', 'Noffke et al. 2013, Astrobiology 13', 'Klein 2005, American Mineralogist 90', 'Arndt & Lesher, Komatiite, Encyclopedia of Geology', 'Gough 1981, Solar Physics 74'],
  },
  sky: {
    sun: { az: -30, el: 17, radius: 0.27, irradiance: 15.4, tint: [1, 0.97, 0.92] },
    moon: { az: 34, el: 33, radius: 0.34, maria: 0.55, glow: 0, brightness: 5 },
    atmosphere: { rayleigh: [0.0036, 0.0084, 0.0205], rayleighH: 8.5, mie: [0.0085, 0.0074, 0.005], mieAbs: [0.0003, 0.0044, 0.0125], mieH: 6.5, g: 0.7, ozone: [0, 0, 0] },
    clouds: { base: 1.1, top: 3.3, coverage: 0.33, density: 1.2, scale: 1.0, cirrus: 0.22, tint: [1, 0.96, 0.9], hole: 0, glow: [0, 0, 0], fade: 0.05 },
    plume: { x: -3.3, z: -5.2, y: 1.1, radius: 0.2, density: 2.8, color: [0.62, 0.57, 0.52], glow: [0.6, 0.12, 0.02] },
    groundAlbedo: [0.07, 0.085, 0.06], stars: 0, halo: 0, wind: 0.0075,
  },
  layers: ['sabbia', 'ciottoli', 'ferro', 'tappeto'],
  emissive: [],
  layer: {
    scale: [2.2, 2.4, 4.4, 2.3], disp: [0.05, 0.1, 0.75, 0.11], rough: [1, 1, 1, 1], normal: [1, 1.1, 1.3, 1.2],
    tint: [[0.25, 0.3, 0.41], [0.36, 0.36, 0.36], [0.5, 0.44, 0.4], [0.42, 0.4, 0.33]],
  },
  lavaColor: [0, 0, 0],
  glsl: {
    weights: /* glsl */ `
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ float st=smoothstep(.90,.74,n.y+(vnoise(p*.21)-.5)*.14), in1=smoothstep(4.5,9.,h+4.*(fbm(p*.03)-.5)), pb=smoothstep(.5,.66,fbm(p*.06+2.)+.22*smoothstep(1.,2.2,h)*smoothstep(4.4,3.,h)+mk.a*.25);
  float rk=max(st,in1*smoothstep(.36,.58,fbm(p*.05+8.)+st*.4)); vec4 w=vec4(1.-pb,pb,0.,0.); w=mix(w,vec4(0.,.08,.92,0.),rk*step(mk.g,.3)); float mt=max(smoothstep(.25,.7,mk.b+(vnoise(p*1.7)-.5)*.45),smoothstep(.08,.35,mk.g)); return mix(w,vec4(.0,.0,0.,1.),mt*(1.-st*.8*step(mk.g,.05))); }`,
    surface: /* glsl */ `
const vec3 SP[${HOT_SPRINGS.length}]=vec3[](${springGlsl});
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float fine=vnoise(p*5.3)*.5+vnoise(p*13.)*.5;
  if(b.z>0.){ // Diaspri e ferro a bande: strati di pochi decimetri che seguono la giacitura.
    float y=p0.y+.16*p.x+.07*p.y+1.6*fbm(p*.045); float bd=vnoise(vec2(y*3.1,1.)), bf=vnoise(vec2(y*13.+vnoise(p*.9)*.6,4.)), bl=vnoise(vec2(y*47.,7.)); float q=smoothstep(.36,.62,bd*.52+bf*.36+bl*.12), zone=max(smoothstep(.42,.6,vnoise(p*.006+3.)),smoothstep(85.,60.,distance(p,vec2(${IRON_SCARP.x.toFixed(1)},${IRON_SCARP.z.toFixed(1)})))); float l=lum(t[2].alb)*4.; vec3 bif=mix(vec3(.052,.054,.062),mix(vec3(.118,.044,.034),vec3(.165,.074,.042),bl),q)*(.42+l)*(.82+.36*bl), green=mix(vec3(.066,.078,.062),vec3(.12,.1,.072),smoothstep(.4,.7,fbm(p*.09)))*(.35+l); s.alb=mix(s.alb,mix(green,bif,zone),b.z*.92); s.rough=mix(s.rough,mix(.82,.52,q*zone),b.z); }
  float tide=.5+.28*sin(p.x*.05)*sin(p.y*.04)+(fbm(p*.22)-.5)*.9, wet=smoothstep(tide+.42,tide-.12,p0.y)*(1.-b.z*.4);
  if(b.w>0.){ float sp=0.,ring=9.; for(int i=0;i<${HOT_SPRINGS.length};i++){ float d=length(p-SP[i].xy)/SP[i].z*(1.+.3*(vnoise(p*.35)-.5)); ring=min(ring,d); }
    float n1=fbm(p*.42),n2=fbm(p*1.9+4.); vec3 mat=mix(vec3(.034,.046,.03),vec3(.105,.088,.04),smoothstep(.36,.64,n1)); mat=mix(mat,vec3(.085,.035,.05),smoothstep(.56,.72,fbm(p*.17+11.))*.8); mat*=.45+1.5*t[3].h; mat=mix(mat,vec3(.19,.17,.12),smoothstep(.72,.9,t[3].h+n2*.25-.1)*.45); vec3 c=mat; float r=.42;
    if(mk.g>.02){ float q=ring+(n2-.5)*.35+(n1-.5)*.3; vec3 si=vec3(.54,.5,.43)*(.55+.6*t[3].h); vec3 rc=si; rc=mix(rc,vec3(.56,.37,.075)*(.5+.7*t[3].h),smoothstep(1.02,1.2,q)); rc=mix(rc,vec3(.45,.155,.03)*(.5+.7*t[3].h),smoothstep(1.35,1.7,q)); rc=mix(rc,vec3(.17,.08,.03)*(.5+.8*t[3].h),smoothstep(1.95,2.5,q)); rc=mix(rc,mix(vec3(.33,.3,.25),vec3(.09,.1,.05),n1)*(.5+.7*t[3].h),smoothstep(2.6,3.6,q)); c=mix(mat,rc,smoothstep(.02,.2,mk.g)); wet=max(wet,smoothstep(3.2,1.4,q+n1*.6)*.9); r=.3; }
    s.alb=mix(s.alb,c,b.w); s.rough=mix(s.rough,r,b.w*.8); s.sss=vec3(.06)*b.w; }
  // Sabbia nera: grani di olivina e ossidi che luccicano appena.
  s.alb*=mix(1.,.78+.44*fine,b.x*smoothstep(30.,6.,dist));
  wet=max(wet,smoothstep(.08,-.05,p0.y)); s.alb*=mix(1.,.46,wet); s.rough=mix(s.rough,mix(.16,.3,t[0].h*b.x+b.w),wet*.92); s.f0=mix(.04,.026,wet); s.n=normalize(mix(s.n,s.gn,wet*.45*(1.-b.z*.6))); float sub=smoothstep(0.,-.12,p0.y); s.ao=mix(s.ao,1.,sat(-p0.y)); s.f0*=1.-sub; s.rough=mix(s.rough,.95,sub); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan), y=vW.y; float wet=smoothstep(.62,.16,y+(vnoise(vW.xz*2.1)-.5)*.35);
  if(vVar.w>.5){ // Stromatolite: film microbico scuro in cima, carbonato laminato e consunto ai fianchi.
    float hh=above/max(vVar.z,.05), lam=vnoise(vec2(above*68./(1.+vVar.z)+vnoise(vW.xz*5.)*2.2,vVar.y*40.)), gr=dA.a; vec3 carb=mix(vec3(.2,.165,.115),vec3(.34,.29,.215),lam)*(.5+.75*gr), film=mix(vec3(.04,.046,.028),vec3(.095,.072,.036),smoothstep(.35,.7,fbm(vW.xz*4.+vVar.y*20.)))*(.45+1.1*gr); film=mix(film,vec3(.07,.032,.043),smoothstep(.55,.75,vnoise(vW.xz*3.+vVar.y*90.))*.6); float top=smoothstep(.12,.62,s.gn.y+(gr-.5)*.7+(vnoise(vW.xz*7.)-.5)*.4); s.alb=mix(carb,film,top); s.rough=mix(.88,.55,top); s.sss=vec3(.07,.08,.04)*top; s.alb=mix(s.alb,s.alb*vec3(.5,.56,.36),smoothstep(.32,.06,y)); }
  else { vec3 g=mix(vec3(.062,.068,.058),vec3(.115,.085,.062),smoothstep(.35,.7,vVar.y+(vnoise(vW.xz*.6)-.5)*.5)); s.alb=g*(.3+.8*l)*(.6+.9*dA.a); s.alb=mix(s.alb,vec3(.17,.066,.034)*(.4+.8*l),smoothstep(.56,.8,vnoise(vW.xz*1.1+vW.y*1.7))*.6); s.rough=.8; }
  s.alb*=mix(1.,.45,wet); s.rough=mix(s.rough,.2,wet*.85); s.alb=mix(s.alb,vec3(.036,.04,.042),smoothstep(.09,0.,above+(vnoise(vW.xz*6.)-.5)*.08)*.8); }`,
  },
  rocks: {
    models: ['moon_rock_01', 'moon_rock_05', 'namaqualand_boulder_04', 'namaqualand_boulder_05', 'rock_07', 'boulder_01'],
    count: 6000, size: [0.25, 3.6], power: 4.6, sink: 0.36, tilt: 0.18,
    chance: (s) => (nearSpring(s) || s.h < -3 || s.slope > 1.2 ? 0 : s.h < 1.4 ? 0.07 : s.h < 4 ? 0.3 : 0.75),
    pebbles: { models: ['moon_rock_05', 'namaqualand_boulder_05'], density: 1.1, size: [0.025, 0.13], chance: (s) => (nearSpring(s) || s.h < -0.6 ? 0 : s.h < 0.9 ? 0.14 : 0.8) },
  },
  stromatolites: { count: 9000, size: [0.16, 0.62], chance: (s) => (s.h < -0.75 || s.h > 0.62 || s.slope > 0.4 ? 0 : s.field.maskAt(s.x, s.z, 2) * (s.h < 0.35 ? 1 : 0.35)) },
  sea: { level: SEA_LEVEL, wind: 1, height: 1, absorb: [0.95, 0.22, 0.52], scatter: [0.05, 0.142, 0.078] },
  pools: { pools: HOT_SPRINGS, absorb: [0.75, 0.14, 0.1], scatter: [0.02, 0.12, 0.13], steam: 1, ice: 0 },
  particles: [
    { kind: 'plume', color: [0.95, 0.93, 0.9], opacity: 0.2, wind: [2.2, -0.8], glow: 0, sources: HOT_SPRINGS.map((p) => ({ x: p.x, y: p.level, z: p.z, r: p.r * 0.8, h: 7 + p.r * 1.6, n: Math.round(8 + p.r * 1.6) })) },
    { kind: 'drift', count: 1500, box: [50, 14, 50], velocity: [1.6, 0.05, -0.6], turbulence: 0.5, size: [0.004, 0.012], color: [0.9, 0.82, 0.68], emissive: 0 },
  ],
  post: {
    exposure: 0.5, adapt: 1.1, heat: 0,
    fog: { density: 0.00016, falloff: 0.0038, base: 0, g: 0.74, mist: 0.0004, sky: 1 },
    grade: { slope: [1.03, 1, 0.98], power: [1.1, 1.08, 1.03], saturation: 1.18, bloom: 0.05, vignette: 0.45 },
  },
  storm: { lightning: 0.035, meteors: 0 },
  audio: { wind: 0.35, windTone: 420, sea: 1, shore: [-1, 0], lava: 0, bubbling: 0.8, thunder: 0.35, creak: 0 },
  surfaceAt: (s) => (s.h < 0.04 ? 'acqua' : s.field.maskAt(s.x, s.z, 1) > 0.2 ? 'roccia' : s.slope > 0.62 || s.h > 9 ? 'roccia' : s.h > 1.6 ? 'ghiaia' : 'sabbia'),
  blocked: (s) => s.h < -0.75 || nearSpring(s),
};
