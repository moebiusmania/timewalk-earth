import { dirFrom } from '../engine/sky';
import { MELT_PONDS } from './layout';
import type { EraDef, Site } from './types';

const SUN = { az: 27, el: 23 }, sunward = dirFrom(SUN.az, SUN.el);
/** Gradi fra una direzione e il Sole. */
const fromSun = (d: { x: number; y: number; z: number }) => (Math.acos(Math.min(1, d.x * sunward.x + d.y * sunward.y + d.z * sunward.z)) * 180) / Math.PI;
const inPond = (s: Site) => s.field.maskAt(s.x, s.z, 0) > 0.9;

export const proterozoico: EraDef = {
  id: 'proterozoico',
  content: {
    eon: 'Proterozoico', epithet: 'Ghiaccio', span: '2.500 – 539 Ma', moment: '680 milioni di anni fa', scene: 'Terra a palla di neve',
    intro: 'L’ossigeno ha già tinto di rosso i continenti e d’azzurro il cielo. Poi il gelo ha raggiunto l’equatore: siamo ai tropici.',
    facts: [
      { label: 'Durata del giorno', value: '≈ 22 ore', note: 'ritmiti di marea di Elatina, 620 Ma' },
      { label: 'Distanza della Luna', value: '≈ 371.000 km', note: '58 raggi terrestri' },
      { label: 'Atmosfera', value: 'N₂, CO₂ in accumulo', note: 'senza piogge né suoli, la CO₂ dei vulcani non viene riassorbita' },
      { label: 'Ossigeno', value: 'pochi centesimi', note: 'del livello attuale, secondo molte stime' },
      { label: 'Ghiaccio marino', value: '≈ 1 km', note: 'nei modelli di Ashkenazy et al. 2013' },
      { label: 'Luminosità del Sole', value: '94 – 95 %', note: 'rispetto a oggi' },
      { label: 'Vita', value: 'alghe e batteri', note: 'negli oceani e nelle pozze di fusione' },
    ],
    observations: [
      { title: 'Pozze a crioconite', place: { on: (h) => h.field.maskAt(h.x, h.z, 0) > 0.45, reach: 70 }, source: 'Hoffman 2016', data: [{ label: 'superficie che potevano coprire in tutto', value: '60 milioni di km²' }],
        text: 'Polvere scura e cenere vulcanica assorbono il sole e sciolgono il ghiaccio. In queste pozze cianobatteri e alghe possono aver superato milioni di anni di gelo: forse discendiamo da chi viveva qui.' },
      { title: 'Fronte glaciale', place: { on: (h) => h.face === 'suolo' && h.z < -262 && h.h > 6 && h.field.maskAt(h.x, h.z, 3) < 0.35, reach: 700 }, source: 'Hoffman et al. 2017',
        text: 'Ghiaccio compresso fino a espellere l’aria: assorbe il rosso e restituisce l’azzurro. Scorre dal continente verso un mare gelato fino all’orizzonte, e siamo vicini all’equatore.' },
      { title: 'Strati rossi', place: { on: (h) => h.face === 'suolo' && h.h > 7 && h.field.maskAt(h.x, h.z, 3) > 0.5, reach: 1100 }, source: 'Lyons, Reinhard & Planavsky 2014', data: [{ label: 'inizio del Grande Evento Ossidativo', value: '≈ 2.400 Ma' }],
        text: 'Sabbie arrossate dall’ossido di ferro, la stessa ruggine che conosciamo. Rocce così esistono solo da quando nell’aria c’è ossigeno libero: lo hanno prodotto i cianobatteri.' },
      { title: 'Alone di 22°', place: { on: (h) => h.face === 'cielo' && Math.abs(fromSun(h.dir) - 22) < 3 }, source: 'Tape 1994', data: [{ label: 'raggio dell’arco attorno al Sole', value: '22°' }],
        text: 'Cristalli di ghiaccio esagonali sospesi nell’aria piegano la luce di almeno 22 gradi, e disegnano un cerchio. Ai lati del Sole, alla sua stessa altezza, nascono due falsi soli: i pareli.' },
      { title: 'Ghiaccio marino', place: { on: (h) => h.face === 'suolo' && h.h < 6 && h.field.maskAt(h.x, h.z, 2) > 0.45, reach: 13 }, source: 'Ashkenazy et al. 2013', data: [{ label: 'spessore nei modelli', value: '≈ 1 km' }],
        text: 'Sotto i tuoi piedi c’è un oceano. Il calore interno della Terra gli impedisce di gelare fino al fondo e, secondo i modelli, forti correnti lo rimescolano di continuo.' },
      { title: 'Neve rara', place: { on: (h) => h.face === 'suolo' && h.h < 6 && h.slope < 0.5 && h.field.maskAt(h.x, h.z, 2) < 0.3 && h.field.maskAt(h.x, h.z, 3) < 0.35, reach: 13 }, source: 'Hoffman et al. 2017',
        text: 'Ai tropici della Terra ghiacciata sparisce nell’aria più ghiaccio di quanta neve cada: passa direttamente da solido a vapore. Il vento raduna la poca neve in creste dure, tutte nella stessa direzione.' },
      { title: 'Massi viaggiatori', place: { thing: 'masso', reach: 26 }, source: 'Hoffman et al. 2017',
        text: 'Il ghiacciaio strappa rocce al continente e le porta lontano. Quando il ghiaccio si scioglie, cadono nel fango del fondale: trovarle in sedimenti nati ai tropici è una delle prove che il gelo arrivò fin qui.' },
      { title: 'Aria secca, CO₂ in aumento', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.72 && Math.abs(fromSun(h.dir) - 22) > 5 }, source: 'Hoffman et al. 2017', data: [{ label: 'durata della glaciazione Sturtiana', value: '58 milioni di anni' }],
        text: 'Con il mare coperto evapora pochissima acqua: poche nubi, niente pioggia. Così la CO₂ dei vulcani non viene più lavata via e si accumula, finché l’effetto serra scioglierà tutto.' },
      { title: 'La Luna quasi al suo posto', place: { sky: [-58, 30], r: 0.6 }, source: 'Williams 2000', data: [{ label: 'distanza', value: '≈ 371.000 km' }, { label: 'durata del giorno', value: '≈ 22 ore' }],
        text: 'Le misure vengono da rocce australiane di 620 milioni di anni: strati sottili come pagine, uno per marea. Contandoli si ricava quanti giorni aveva un mese.' },
      { title: 'Un Sole che non basta', place: { sky: [SUN.az, SUN.el], r: 1 }, source: 'Hoffman et al. 2017', data: [{ label: 'luminosità rispetto a oggi', value: '94 – 95 %' }],
        text: 'Il Sole è quasi quello di oggi, ma il bianco del ghiaccio ne rimanda indietro gran parte nello spazio. Più ghiaccio c’è, più fa freddo: superata una certa soglia, il gelo si allarga da solo fino all’equatore.' },
    ],
    tour: ['Ghiaccio marino', 'Pozze a crioconite', 'Massi viaggiatori', 'Neve rara', 'Fronte glaciale', 'Strati rossi'],
    licence: 'La scena è nella glaciazione Sturtiana (717–659 Ma). Quanto fosse completa la copertura di ghiaccio è tuttora discusso; giorno e distanza della Luna sono misurati su rocce di 620 Ma, poco più recenti.',
    sources: ['Hoffman et al. 2017, Science Advances 3', 'Ashkenazy et al. 2013, Nature 495', 'Williams 2000, Reviews of Geophysics 38', 'Farhat et al. 2022, A&A 665, L1', 'Hoffman 2016, Geobiology 14', 'Lyons, Reinhard & Planavsky 2014, Nature 506', 'Tape 1994, Atmospheric Halos, AGU Antarctic Research Series 64'],
  },
  sky: {
    sun: { ...SUN, radius: 0.27, irradiance: 19, tint: [1, 0.985, 0.96] },
    moon: { az: -58, el: 30, radius: 0.27, maria: 1, glow: 0, brightness: 9 },
    atmosphere: { rayleigh: [0.0058, 0.0135, 0.0331], rayleighH: 7.4, mie: [0.0022, 0.0022, 0.0023], mieAbs: [0.0002, 0.0002, 0.0002], mieH: 1.4, g: 0.8, ozone: [0.0004, 0.0011, 0.00005] },
    clouds: { base: 2.4, top: 3.3, coverage: 0.16, density: 0.8, scale: 1.2, cirrus: 0.5, tint: [1, 1, 1], hole: 0, glow: [0, 0, 0], fade: 0.03 },
    groundAlbedo: [0.62, 0.66, 0.7], stars: 0, halo: 1, wind: 0.011,
  },
  layers: ['neve', 'detrito', 'arenaria', 'ghiaccio'],
  emissive: [],
  layer: {
    scale: [3.1, 2.4, 6.5, 5.5], disp: [0.13, 0.09, 1.25, 0.03], rough: [1, 1, 1, 0.5], normal: [1.1, 1.1, 1.35, 0.35],
    tint: [[0.93, 0.95, 0.97], [1.15, 0.95, 0.9], [0.92, 0.62, 0.52], [1, 1, 1]],
  },
  lavaColor: [0, 0, 0],
  glsl: {
    weights: /* glsl */ `
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ float rk=mix(texture(tFmask,p/FS+.5).r,mk.a,nearK(p)), ns=(fbm(p*.09)-.5); float st=smoothstep(.80,.60,n.y+ns*.16), sl=smoothstep(.93,.80,n.y+ns*.12);
  vec4 rock=vec4(1.-sl,sl*(1.-st),st,0.); float iceW=max(smoothstep(.28,.62,mk.b+ns*.5),smoothstep(.86,.70,n.y)); vec4 ice=vec4(1.-iceW,0.,0.,iceW); vec4 w=mix(ice,rock,rk); w.y+=.35*smoothstep(.6,.72,fbm(p*.7+5.))*smoothstep(.55,.95,mk.r)*(1.-rk); return w/dot(w,vec4(1)); }`,
    surface: /* glsl */ `
// Vettore verso il centro della cella più vicina: è il pendio di una coppa di ablazione.
vec2 cup(vec2 p, out float d){ vec2 n=floor(p),f=fract(p),m=vec2(0); d=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),r=g+hash22(n+g)-f; float l=dot(r,r); if(l<d){ d=l; m=r; } } return m; }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  vec3 V=normalize(uCam-wp); float rk=mix(texture(tFmask,p/FS+.5).r,mk.a,nearK(p));
  if(b.z>0.){ float y=p0.y+.03*p.x+2.2*fbm(p*.02), bd=vnoise(vec2(y*.42,2.)), bf=vnoise(vec2(y*2.6,6.)); s.alb*=mix(vec3(1),mix(vec3(.62,.5,.5),vec3(1.28,1.12,1.02),smoothstep(.3,.7,bd*.65+bf*.35)),b.z); s.alb*=mix(1.,.72+.5*t[2].h,b.z); }
  if(b.w>0.){ // Ghiaccio: fratture viste a più profondità lungo il raggio rifratto, assorbimento verso l'azzurro.
    vec3 vr=refract(-V,s.gn,1./1.31); bool wall=s.gn.y<.72; float wf=smoothstep(.93,.78,s.gn.y); vec2 q=wall?vec2(p.x*.9+p.y*.5,p0.y*1.4):p; vec2 pv=wall?vec2(vr.x*.9+vr.z*.5,vr.y*1.4)/max(abs(dot(vr,s.gn)),.25):vr.xz/max(-vr.y,.25); vec3 col=vec3(0); float tr=1.;
    for(int i=0;i<4;i++){ float d=.02+.16*float(i)*float(i); vec2 u=(q+pv*d)/(3.1+1.9*float(i))+float(i)*.37; float l=lum(pow(textureLod(tLayA,vec3(u,3.),max(0.,log2(dist*.12)+float(i)*.8)).rgb,vec3(2.2))); float c=smoothstep(.06,.5,l)*(.62-.1*float(i))*(wall?.3:1.); col+=tr*c*vec3(.86,.95,1.)*exp(-vec3(2.1,.55,.24)*d*1.6); tr*=1.-c; }
    vec3 deep=mix(vec3(.035,.17,.27),vec3(.10,.34,.46),fbm(q*.13)); deep=mix(deep,mix(vec3(.16,.44,.60),vec3(.40,.67,.78),fbm(q*vec2(.5,.08))),wf); col+=tr*deep*.8; float bub=smoothstep(.52,.8,fbm(q*.55+3.)); col=mix(col,vec3(.62,.74,.82),bub*.45); if(wall){ float deb=smoothstep(.66,.8,vnoise(vec2(p0.y*1.3+vnoise(p*.05)*4.,3.)))*smoothstep(9.,2.,p0.y); col=mix(col,vec3(.17,.12,.1),deb*.6); col*=.84+.28*vnoise(vec2(q.x*1.7,p0.y*.1));
      // Fronte di distacco: grandi facce di frattura scavate a coppe dal sole, con creste chiare e conche di ghiaccio limpido.
      vec3 fc=voro(wobble(q*vec2(.15,.11))+3.,1.), tg=normalize(cross(vec3(0,1,0),s.gn)); tg*=sign(dot(tg.xz,vec2(.9,.5))+1e-4); vec2 fn=hash22(vec2(fc.y*91.,fc.y*37.+2.))-.5;
      float da,db, fine=smoothstep(70.,18.,dist); vec2 ca=cup(wobble(q*vec2(.62,.44)),da), cb=cup(wobble(q*vec2(2.1,1.5)+5.),db); vec4 ic=textureLod(tLayB,vec3(q/2.6,3.),max(0.,log2(dist)));
      float band=smoothstep(.40,.62,fbm(vec2(p0.y*.30+fbm(q*.04)*3.,q.x*.014))), rim=smoothstep(.12,.62,da)*.65+smoothstep(.1,.6,db)*.35*fine;
      col=mix(col,vec3(.50,.73,.83),band*.3); col*=mix(.62,1.12,rim)*(.9+.35*fn.y)*mix(1.,.72+.56*ic.a,fine); col=mix(col,vec3(.70,.86,.92),smoothstep(.55,.95,rim)*.3+exp(-fc.x*46.)*smoothstep(.35,.7,vnoise(q*.35+5.))*.3);
      vec2 tl=fn*vec2(.5,.36)+ca*.62+(cb*.42+(ic.xy*2.-1.)*.35)*fine; s.n=normalize(mix(s.n,normalize(s.gn+tg*tl.x+vec3(0,tl.y,0)),b.w)); }
    float pond=smoothstep(.55,.95,mk.r); col=mix(col,mix(vec3(.05,.052,.04),vec3(.09,.075,.05),t[1].h),pond*smoothstep(.35,.62,fbm(p*.8)+pond*.15)*.75*float(!wall)); s.alb=mix(s.alb,col,b.w); s.rough=mix(s.rough,mix(.07,.34,sat(bub+fbm(p*2.7)*.5-.1)),b.w); s.f0=mix(s.f0,.018,b.w); s.sss+=b.w*vec3(.12,.3,.42)*mix(.7,2.6,wf); if(!wall) s.n=normalize(mix(s.n,normalize(s.gn+vec3(vnoise(q*1.9)-.5,0.,vnoise(q*1.9+8.)-.5)*.14),b.w*.7)); }
  float snow=b.x; { // Neve: diffusione profonda, scintille dei singoli cristalli, polvere sulle rocce.
    float dust=rk*smoothstep(.55,.86,s.n.y+(fbm(p*.6)-.5)*.5)*(1.-b.x)*.85; vec3 sc=vec3(.86,.885,.91)*(.93+.07*t[0].h*b.x); s.alb=mix(s.alb,sc,dust); snow=max(snow,dust); if(b.x>0.){ s.alb=mix(s.alb,sc,b.x*.7); s.rough=mix(s.rough,.72,b.x); }
    s.sss+=snow*vec3(.16,.21,.27);
    if(dist<26.&&snow>.2){ for(int i=0;i<2;i++){ float sz=i==0?260.:120.; vec2 g=wp.xz*sz, id=floor(g); vec2 h=hash22(id+float(i)*19.); vec3 m=normalize(s.n+vec3(h.x-.5,0.,h.y-.5)*1.5); float sp=pow(sat(dot(m,normalize(V+uSunDir))),420.); s.emis+=uSunCol*sunV*sp*snow*5.*smoothstep(26.,3.,dist)*smoothstep(.5,.2,length(fract(g)-.5)); } } }
  skyV=mix(skyV,1.,snow*.25); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan); vec3 red=vec3(.25,.105,.068), gry=vec3(.17,.155,.145); vec3 c=mix(red,gry,step(.72,vVar.y))*(.35+.8*l)*(.6+.8*dA.a); float bd=vnoise(vec2(vW.y*5.+vnoise(vW.xz)*2.,vVar.y*9.)); c*=mix(.8,1.15,bd);
  float sn=smoothstep(.56,.80,s.n.y+(vnoise(vW.xz*2.7)-.5)*.42+(dA.a-.5)*.25)+smoothstep(.16,.0,above+(vnoise(vW.xz*3.)-.5)*.2); sn=sat(sn); s.alb=mix(c,vec3(.87,.895,.92),sn); s.rough=mix(.85,.7,sn); s.sss=sn*vec3(.16,.21,.27); s.n=normalize(mix(s.n,s.gn,sn*.6)); }`,
  },
  rocks: {
    models: ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_04', 'namaqualand_boulder_06', 'moon_rock_03', 'moon_rock_06'],
    count: 5200, size: [0.25, 4.2], power: 4.4, sink: 0.34, tilt: 0.18,
    chance: (s) => (inPond(s) || s.slope > 1.1 ? 0 : 0.035 + 0.8 * s.field.maskAt(s.x, s.z, 3) + 0.1 * s.field.maskAt(s.x, s.z, 0)),
    pebbles: { models: ['namaqualand_boulder_03', 'moon_rock_06'], density: 0.8, size: [0.025, 0.14], chance: (s) => (inPond(s) ? 0.3 : 0.05 + 0.5 * s.field.maskAt(s.x, s.z, 3) + 0.3 * s.field.maskAt(s.x, s.z, 0)) },
  },
  pools: { pools: MELT_PONDS, absorb: [0.55, 0.12, 0.06], scatter: [0.012, 0.075, 0.1], steam: 0, ice: 1 },
  particles: [
    { kind: 'drift', count: 5200, box: [36, 9, 36], velocity: [3.6, -0.22, 2.1], turbulence: 0.35, size: [0.004, 0.013], color: [0.9, 0.93, 0.97], emissive: 0, streak: 0.6, glint: 0 },
    { kind: 'drift', count: 2600, box: [30, 13, 30], velocity: [0.25, -0.12, 0.15], turbulence: 0.35, size: [0.002, 0.006], color: [0.9, 0.95, 1], emissive: 0, glint: 60 },
  ],
  post: {
    exposure: 0.4, adapt: 0.9, heat: 0,
    fog: { density: 0.00011, falloff: 0.006, base: 0, g: 0.78, mist: 0.0026, sky: 1 },
    grade: { slope: [1, 1.02, 1.02], power: [1.17, 1.15, 1.1], saturation: 1.16, bloom: 0.055, vignette: 0.4 },
  },
  storm: { lightning: 0, meteors: 0 },
  audio: { wind: 1, windTone: 620, sea: 0, lava: 0, bubbling: 0, thunder: 0, creak: 1 },
  surfaceAt: (s) => (inPond(s) ? 'ghiaccio' : s.field.maskAt(s.x, s.z, 3) > 0.5 && s.slope > 0.5 ? 'roccia' : s.field.maskAt(s.x, s.z, 2) > 0.5 ? 'ghiaccio' : 'neve'),
  blocked: () => false,
};
