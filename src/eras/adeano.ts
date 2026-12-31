import { FRESH_CRATER, LAVA_LAKE, LAVA_RIVER } from './layout';
import type { EraDef } from './types';

const lavaAt = (s: { x: number; z: number; field: { maskAt(x: number, z: number, c: number): number } }) => s.field.maskAt(s.x, s.z, 2);

/** Piede della cascata, dove il fiume entra nel lago. */
const FALL = LAVA_RIVER.at(-2)!;

export const adeano: EraDef = {
  id: 'adeano',
  content: {
    eon: 'Adeano', epithet: 'Fuoco', span: '4.600 – 4.000 Ma', moment: '4.420 milioni di anni fa', scene: 'La prima crosta',
    intro: 'Un corpo grande come Marte ha colpito la Terra pochi milioni di anni fa. L’oceano di magma si è appena richiuso sotto una pelle di basalto.',
    facts: [
      { label: 'Durata del giorno', value: '≈ 6 ore', note: 'dalla conservazione del momento angolare Terra–Luna' },
      { label: 'Distanza della Luna', value: '≈ 64.000 km', note: '10 raggi terrestri: nel cielo è 6 volte più larga di oggi' },
      { label: 'Atmosfera', value: '≈ 100 bar di CO₂', note: 'con vapore acqueo e azoto; ossigeno assente' },
      { label: 'Temperatura al suolo', value: '≈ 230 °C', note: 'circa 500 K, l’equilibrio sotto 100 bar di CO₂' },
      { label: 'Luminosità del Sole', value: '72 %', note: 'rispetto a oggi' },
      { label: 'Vita', value: 'nessuna traccia' },
    ],
    observations: [
      { title: 'Lago di lava', place: { on: (h) => lavaAt(h) > 0.5 && h.h < LAVA_LAKE.level + 1, reach: 460 }, source: 'Arndt & Lesher', data: [{ label: 'temperatura di una lava basaltica', value: '1.100 – 1.250 °C' }],
        text: 'La crosta galleggia in zolle scure sul fuso. Dove le zolle si separano riaffiora il magma, dove si scontrano una scivola sotto l’altra: è una tettonica in miniatura.' },
      { title: 'Fiume di lava', place: { on: (h) => lavaAt(h) > 0.5 && h.h >= LAVA_LAKE.level + 1, reach: 460 }, source: 'Arndt & Lesher', data: [{ label: 'viscosità delle lave ultramafiche, in Pa·s', value: '1 – 2' }, { label: 'quella dei basalti di oggi', value: '500 – 1.000' }],
        text: 'Le lave più calde dell’epoca erano centinaia di volte più fluide di quelle di oggi. Scorrono veloci e, raffreddandosi ai bordi, costruiscono da sole i propri argini.' },
      { title: 'Zolle di crosta', place: { on: (h) => h.face === 'suolo' && lavaAt(h) < 0.02 && h.field.maskAt(h.x, h.z, 3) < 0.3, reach: 13 }, source: 'Valley et al. 2014', data: [{ label: 'età del più antico zircone datato', value: '4.374 Ma' }],
        text: 'Lastre di basalto appena solidificate, spezzate e inclinate dal mantello ancora in moto. Di questa crosta non resta nulla: la testimoniano solo minuscoli cristalli di zircone, trovati nelle Jack Hills, in Australia.' },
      { title: 'Scorie', place: { on: (h) => h.face === 'suolo' && lavaAt(h) < 0.02 && h.field.maskAt(h.x, h.z, 3) >= 0.3, reach: 13 }, source: 'Tilling, Volcanoes',
        text: 'Frammenti di lava pieni di bolle. Ogni bolla è gas che cercava di uscire mentre la roccia si raffreddava: è così che l’interno della Terra continua a rifornire l’atmosfera.' },
      { title: 'Massi di basalto', place: { thing: 'masso', reach: 14 }, source: 'Marchi et al. 2014',
        text: 'Pezzi di crosta strappati e rimescolati dagli impatti e dalle colate. A 230 °C la roccia è solida, ma troppo calda per qualunque forma di vita che conosciamo.' },
      { title: 'Cratere da impatto', place: { x: FRESH_CRATER.x, z: FRESH_CRATER.z, r: FRESH_CRATER.r, up: 7, reach: 190 }, source: 'Marchi et al. 2014', data: [{ label: 'diametro', value: `${FRESH_CRATER.r * 2} m` }],
        text: 'I resti della formazione dei pianeti cadono di continuo. Sulla Terra l’erosione e la tettonica cancelleranno questi crateri; sulla Luna, dove nulla li consuma, sono ancora visibili.' },
      { title: 'Fumarole', place: { on: (h) => [[-20, -52], [102, -28]].some(([x, z]) => Math.hypot(h.x - x!, h.z - z!) < 9), reach: 90 }, source: 'Zahnle et al. 2007',
        text: 'Da queste fratture escono vapore acqueo, anidride carbonica e gas di zolfo. Il vapore dei primi tempi è già caduto in pioggia: altrove c’è un oceano caldo, che il peso dell’aria tiene liquido anche a 230 °C.' },
      { title: 'Vulcano a scudo', place: { x: -2700, z: -3900, r: 900, up: 40, reach: 7000 }, source: 'Tilling, Volcanoes', data: [{ label: 'altezza', value: '≈ 1 km' }],
        text: 'Lave così fluide non costruiscono coni ripidi, ma scudi larghi e bassi, una colata sopra l’altra. Il pennacchio porta in quota cenere e gas; fra i grani di cenere scoccano i fulmini.' },
      { title: 'Una Luna vicinissima', place: { sky: [-13, 25], r: 1.6 }, source: 'Zahnle et al. 2015', data: [{ label: 'distanza', value: '≈ 64.000 km' }, { label: 'larghezza nel cielo, contro 0,5° di oggi', value: '≈ 3°' }],
        text: 'È nata da poco, dai resti di un impatto gigante, e si sta allontanando. Così vicina solleva maree enormi, anche nella roccia fusa. Mancano ancora le macchie scure: sono colate di basalto più recenti.' },
      { title: 'Il giovane Sole', place: { sky: [104, 7.5], r: 0.6 }, source: 'Gough 1981', data: [{ label: 'luminosità rispetto a oggi', value: '72 %' }],
        text: 'Le stelle come il Sole diventano più luminose invecchiando. Qui scalda meno di tre quarti di oggi: a tenere rovente la superficie è l’atmosfera, non lui.' },
      { title: 'Un cielo di anidride carbonica', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.62 }, source: 'Zahnle et al. 2007', data: [{ label: 'pressione, come a 1.000 m sott’acqua', value: '≈ 100 bar' }, { label: 'ossigeno', value: 'assente' }],
        text: 'L’aria pesa cento volte quella di oggi e trattiene il calore come una coperta. Quasi tutta questa CO₂ finirà un po’ alla volta nelle rocce, attraverso gli oceani.' },
    ],
    tour: ['Scorie', 'Cratere da impatto', 'Massi di basalto', 'Fumarole', 'Zolle di crosta', 'Lago di lava', 'Fiume di lava'],
    licence: 'Con un’atmosfera così densa il cielo sarebbe stato quasi opaco: qui la foschia è diradata perché Luna e orizzonte si possano vedere.',
    sources: ['Zahnle et al. 2015, The Tethered Moon, EPSL', 'Farhat et al. 2022, A&A 665, L1', 'Valley et al. 2014, Nature Geoscience 7', 'Gough 1981, Solar Physics 74', 'Zahnle et al. 2007, Emergence of a Habitable Planet, Space Science Reviews 129', 'Marchi et al. 2014, Nature 511', 'Tilling, Volcanoes, U.S. Geological Survey', 'Arndt & Lesher, Komatiite, Encyclopedia of Geology'],
  },
  sky: {
    sun: { az: 104, el: 7.5, radius: 0.5, irradiance: 5.2, tint: [0.96, 0.98, 1] },
    moon: { az: -13, el: 25, radius: 1.56, maria: 0, glow: 0.16, brightness: 1.5 },
    atmosphere: { rayleigh: [0.008, 0.017, 0.036], rayleighH: 9, mie: [0.028, 0.027, 0.0255], mieAbs: [0.012, 0.0135, 0.0155], mieH: 2.6, g: 0.72, ozone: [0, 0, 0] },
    clouds: { base: 1.7, top: 4.2, coverage: 0.86, density: 1.5, scale: 1.25, cirrus: 0, tint: [0.3, 0.3, 0.325], hole: 0.34, glow: [0.13, 0.034, 0.004], fade: 0.045 },
    plume: { x: -2.7, z: -3.9, y: 0.86, radius: 0.24, density: 3.2, color: [0.16, 0.145, 0.14], glow: [1.5, 0.24, 0.03] },
    groundAlbedo: [0.05, 0.042, 0.038], stars: 0.35, halo: 0, wind: 0.0055,
  },
  layers: ['crosta', 'scorie', 'basalto', 'lava4'],
  emissive: ['crosta', 'lava4'],
  layer: {
    scale: [3.4, 2.1, 5.2, 9], disp: [0.34, 0.12, 0.7, 0.3], rough: [1.25, 1.1, 1.1, 0.9], normal: [1.25, 1.1, 1.2, 0.8],
    tint: [[1, 1, 1], [0.2, 0.245, 0.33], [0.95, 0.9, 0.9], [1, 1, 1]],
  },
  lavaColor: [5.6, 1.5, 0.27],
  glsl: {
    weights: /* glsl */ `
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ float lava=smoothstep(.38,.62,mk.b+(vnoise(p*.8)-.5)*.3*step(.02,mk.b)*step(mk.b,.98)), st=smoothstep(.86,.68,n.y+(vnoise(p*.23)-.5)*.12), sc=smoothstep(.55,.74,fbm(p*.045)+mk.a*.36-.02);
  vec4 w=vec4(1.-sc,sc,0.,0.); w=mix(w,vec4(0.,.12,.88,0.),st); return mix(w,vec4(0,0,0,1),lava); }`,
    surface: /* glsl */ `
vec3 heatCol(float T){ return vec3(1.,1.3,.8)*blackbody(max(T,1000.))*pow(sat((T-760.)/760.),3.2)*46.; }
float lavaT(vec2 p, vec2 fl, vec2 wq, bool river){ float T=0.;
  for(int k=0;k<2;k++){ float ph=fract(uTime*(river?.16:.018)+float(k)*.5), wt=1.-abs(ph*2.-1.); vec2 q=p-fl*(ph-.5)*(river?16.:22.)+wq+float(k)*31.; vec3 v1=voro(wobble(q*(river?.21:.062)),uTime*.03),v2=voro(wobble(q*(river?.6:.23)+v1.y*4.),uTime*.05); float tx=texture(tLayB,vec3(q/7.5,3.)).a, tc=texture(tLayB,vec3(q/4.2,0.)).a, wd=.6+.9*vnoise(q*.05+9.);
    float cr=exp(-v1.x*(river?17.:38.)/wd)+.5*exp(-v2.x*52.)*smoothstep(.35,.7,vnoise(q*.13+2.)), up=smoothstep(.62,.86,fbm(q*.021+uTime*.004)), open=river?.42+.4*vnoise(q*.15):up*.8; T+=wt*mix(765.+190.*tc*tc+50.*v1.y,1210.+380.*tx,sat(cr*(.55+.7*tx)+open)); }
  return T; }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float heat=lavaField(p).w, near=smoothstep(.02,.95,mk.b+(vnoise(p*.37)-.5)*.2)*(1.-b.w);
  if(b.x>0.){ float em=t[0].ao, l=lum(t[0].alb); vec3 crust=vec3(.046,.047,.052)*(.45+l*3.8)*(1.-.72*smoothstep(.05,.5,em)); crust=mix(crust,crust*vec3(1.35,1.02,.84),smoothstep(.55,.75,fbm(p*.11+3.))*.6); s.alb=mix(s.alb,crust,b.x); s.ao+=b.x*(1.-em);
    // Le crepe restano incandescenti solo dove sotto c'è ancora fuso.
    float seep=smoothstep(.045,.32,heat+(fbm(p*.07)-.5)*.14)+near; s.emis+=b.x*heatCol(780.+640.*smoothstep(.12,.85,em)*sat(seep))*sat(seep)*.5; }
  if(b.w>0.){ vec2 fl=mk.rg*2.-1., wq=vec2(vnoise(p*.06),vnoise(p*.06+7.))*3.;
    // Il fiume resta fuso fino in fondo alla cascata, poi si apre a ventaglio nel lago e si copre di crosta.
    float rv=max(smoothstep(-16.5,-11.,p0.y),.9*smoothstep(46.,8.,distance(p,vec2(${FALL[0].toFixed(1)},${FALL[1].toFixed(1)}))+14.*(vnoise(p*.11)-.5))), T=0.;
    if(rv<1.) T+=(1.-rv)*lavaT(p,fl,wq,false); if(rv>0.) T+=rv*lavaT(p,fl,wq,true);
    float edge=smoothstep(.55,1.,mk.b); T=mix(1010.,T,edge); vec3 e=heatCol(T); vec4 pn=texture(tLayB,vec3((p-fl*uTime*(rv>.5?.9:.05))/4.2,0.)); s.alb=mix(s.alb,vec3(.013,.012,.012)*(.6+pn.z),b.w); s.rough=mix(s.rough,mix(.34,.7,pn.z),b.w); s.ao+=b.w*(1.-t[3].ao); s.emis+=b.w*e; s.n=normalize(mix(s.n,normalize(s.gn+vec3(pn.x*2.-1.,0.,pn.y*2.-1.)*1.1),b.w)); }
  if(nearK(p)<1.){ float f=texture(tFmask,p/FS+.5).r; s.emis+=heatCol(960.+520.*f*(.7+.3*vnoise(p*.02-uTime*.05)))*smoothstep(.12,.6,f)*.8; }
  s.alb*=mix(1.,1.45,smoothstep(.45,.8,s.n.y)*.3); s.ao=sat(s.ao); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan); vec3 c=vec3(.05,.05,.054)*(.35+.75*l)*mix(.75,1.3,vVar.y)*(.55+2.4*dA.a*.6); c=mix(c,c*vec3(1.7,1.05,.75),smoothstep(.55,.8,vnoise(vW.xz*.7+vW.y*.9))*.5);
  float ash=smoothstep(.55,.92,s.n.y+(vnoise(vW.xz*3.1)-.5)*.35); c=mix(c,vec3(.075,.07,.069),ash*.55); s.alb=c; s.rough=mix(.72,.95,ash); s.alb=mix(s.alb,vec3(.045,.041,.04),smoothstep(.22,.0,above+(vnoise(vW.xz*4.)-.5)*.18)); }`,
  },
  rocks: {
    models: ['boulder_01', 'rock_07', 'rock_09', 'namaqualand_boulder_03', 'namaqualand_boulder_06', 'namaqualand_boulder_02'],
    count: 11000, size: [0.3, 4.8], power: 3.8, sink: 0.38, tilt: 0.2,
    chance: (s) => (lavaAt(s) > 0.02 || s.slope > 1.1 || Math.hypot(s.x - 57, s.z + 74) < 8 ? 0 : 0.3 + 0.7 * s.field.maskAt(s.x, s.z, 3)),
    pebbles: { models: ['boulder_01', 'rock_09'], density: 3.2, size: [0.03, 0.24], chance: (s) => (lavaAt(s) > 0.02 ? 0 : 0.35 + s.field.maskAt(s.x, s.z, 3)) },
  },
  particles: [
    { kind: 'drift', count: 4200, box: [150, 44, 150], velocity: [1.2, 1.7, 0.7], turbulence: 0.9, size: [0.012, 0.042], color: [1, 0.33, 0.06], emissive: 42, nearLava: true, streak: 0.8 },
    { kind: 'drift', count: 2600, box: [44, 20, 44], velocity: [0.7, -0.38, 0.35], turbulence: 0.5, size: [0.006, 0.022], color: [0.22, 0.2, 0.19], emissive: 0 },
    { kind: 'plume', color: [0.5, 0.43, 0.4], opacity: 0.2, wind: [3, 1], glow: 1.4, sources: [
      { x: 70, y: -16, z: -330, r: 26, h: 90, n: 16 }, { x: -78, y: -15, z: -300, r: 14, h: 60, n: 14 }, { x: 150, y: -16, z: -210, r: 20, h: 70, n: 12 }, { x: -20, y: 8, z: -52, r: 2.4, h: 14, n: 9 }, { x: 102, y: 6, z: -28, r: 2, h: 11, n: 8 },
    ] },
  ],
  post: {
    exposure: 3.7, adapt: 0.8, heat: 1,
    fog: { density: 0.0007, falloff: 0.012, base: -20, g: 0.7, mist: 0.0012, sky: 0.75 },
    grade: { slope: [1.07, 1, 0.95], power: [1.2, 1.15, 1.08], saturation: 1.02, bloom: 0.06, vignette: 0.55 },
  },
  storm: { lightning: 0.07, meteors: 0.16 },
  audio: { wind: 0.4, windTone: 210, sea: 0, lava: 1, bubbling: 0.35, thunder: 1, creak: 0 },
  surfaceAt: (s) => (s.slope > 0.75 ? 'roccia' : s.field.maskAt(s.x, s.z, 3) > 0.4 ? 'ghiaia' : 'crosta'),
  blocked: (s) => lavaAt(s) > 0.3,
};
