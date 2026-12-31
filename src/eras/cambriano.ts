import { SEA_LEVEL } from './layout';
import type { EraDef, Site } from './types';

const M = (s: Site, c: 0 | 1 | 2 | 3) => s.field.maskAt(s.x, s.z, c);

/** Ogni specie fissa preferisce le sue chiazze di fondale. */
const patch = (s: Site, k: number) => (s.h > -2.2 || s.slope > 0.9 ? 0 : M(s, 1) * Math.max(0.08, Math.min(1, 0.55 + 0.9 * Math.sin(s.x * 0.31 + k * 4) * Math.sin(s.z * 0.27 + k * 7))));

export const cambriano: EraDef = {
  id: 'cambriano',
  content: {
    eon: 'Cambriano', epithet: 'Animali', span: '538,8 – 486,9 Ma', moment: '518 milioni di anni fa', scene: 'Il mare di Chengjiang',
    intro: 'La terraferma è ancora nuda. Ma basta entrare in acqua: davanti a questo delta, sul margine della Cina del Sud, quasi tutti i grandi gruppi animali sono già qui. Scendi fino al fondale.',
    facts: [
      { label: 'Durata del giorno', value: '≈ 22 ore', note: 'dai cicli di Luoyixi, Cina, 500 Ma' },
      { label: 'Distanza della Luna', value: '≈ 368.000 km', note: 'stessa fonte; oggi 384.000' },
      { label: 'Luminosità del Sole', value: '96 %', note: 'rispetto a oggi' },
      { label: 'Ossigeno nell’aria', value: '4 – 7 %', note: 'stima da modello per 521 Ma; oggi 21 %' },
      { label: 'Fauna di Chengjiang', value: '114 specie', note: 'su 18.406 fossili contati a Haikou' },
      { label: 'Chi domina', value: 'gli artropodi', note: '37 % delle specie, 52 % degli individui' },
      { label: 'Vita sul fondale', value: '68 % degli individui', note: 'posati sul fango, non sepolti' },
      { label: 'Il predatore', value: '≈ 90 cm', note: 'Amplectobelua, un gigante fra animali di pochi centimetri' },
    ],
    observations: [
      { title: 'Trilobiti', place: { thing: 'trilobite', reach: 6 }, source: 'Hou et al. 2008', data: [{ label: 'segmenti del torace', value: '15' }, { label: 'paia di zampe', value: '21' }],
        text: 'Eoredlichia è fra i più antichi: un guscio di calcite e occhi a mezzaluna. Nelle rocce di Chengjiang restano perfino le antenne e le zampe, perché il fango lo seppellì di colpo.' },
      { title: 'Il primo grande predatore', place: { thing: 'amplectobelua', reach: 22 }, source: 'Cong et al. 2017', data: [{ label: 'lunghezza', value: '≈ 90 cm' }],
        text: 'Amplectobelua nuota ondeggiando i lobi ai lati del corpo. Le due appendici davanti alla bocca si chiudono come una pinza, con una lunga spina uncinata. Prima del Cambriano nessun animale cacciava così.' },
      { title: 'Parenti nostri', place: { thing: 'haikouichthys', reach: 7 }, source: 'Shu et al. 2003', data: [{ label: 'lunghezza', value: '≈ 2,5 cm' }],
        text: 'Haikouichthys è uno dei primi pesci: ha una testa con gli occhi, un abbozzo di vertebre e muscoli a zigzag, ma niente mascelle. Fra tutti gli animali di questo mare è il più vicino a noi.' },
      { title: 'Vetulicola', place: { thing: 'vetulicola', reach: 8 }, source: 'Ou et al. 2012', data: [{ label: 'aperture su ogni fianco', value: '5' }],
        text: 'Davanti una scatola rigida, dietro una coda a segmenti. L’acqua entra dalla bocca ed esce dai fianchi, come nelle branchie dei pesci. Che cosa sia si discute ancora: forse un lontano parente dei vertebrati.' },
      { title: 'Isoxys', place: { thing: 'isoxys', reach: 7 }, source: 'Vannier et al. 2009', data: [{ label: 'lunghezza', value: '2 – 4,5 cm' }],
        text: 'Un artropode chiuso in un guscio leggero a due valve, con una spina davanti e una dietro. Vive sempre in acqua aperta: gli occhi grandi e sferici fanno pensare a un piccolo cacciatore a vista.' },
      { title: 'Leptomitus', place: { thing: 'leptomitus', reach: 7 }, source: 'Hou et al. 2017',
        text: 'Sembra una pianta, ma è un animale: una spugna a tubo, sorretta da aghi sottili e lunghissimi. Fa passare l’acqua attraverso le pareti e trattiene le particelle di cui si nutre.' },
      { title: 'Choia', place: { thing: 'choia', reach: 5 }, source: 'Hou et al. 2017',
        text: 'Una spugna a forma di disco, appoggiata sul fango senza radici. Le lunghe spicole a raggiera la tengono sollevata, così il sedimento non la soffoca.' },
      { title: 'Allonnia', place: { thing: 'allonnia', reach: 7 }, source: 'Bengtson & Hou 2001',
        text: 'Un sacco morbido fissato al fondo, difeso da spine cave a stella. Da fuori ricorda un cactus. La pelle fa pensare a un animale più complesso di una spugna, la crescita al contrario: il dibattito è aperto.' },
      { title: 'Dinomischus', place: { thing: 'dinomischus', reach: 6 }, source: 'Zhao et al. 2019', data: [{ label: 'tentacoli attorno alla bocca', value: '18' }],
        text: 'Un calice su uno stelo, con una corona di tentacoli che sembrano petali. Portano file di ciglia giganti che spingono il cibo verso la bocca: le stesse con cui oggi nuotano gli ctenofori, di cui sarebbe un antenato fisso.' },
      { title: 'Alghe', place: { thing: 'alga', reach: 6 }, source: 'Hou et al. 2017',
        text: 'Fra tanti animali che sembrano piante, queste vivono davvero di luce. Per questo crescono solo dove il fondale è basso e l’acqua abbastanza limpida. Con i microbi, sono la base di tutto il banchetto.' },
      { title: 'Il fango che conserva', place: { on: (h) => h.face === 'suolo' && h.h < -2, reach: 7 }, source: 'Saleh et al. 2022',
        text: 'Siamo davanti a un delta. Le piene scaricano nubi di fango che seppelliscono tutto in pochi istanti, prima che i corpi si decompongano: per questo a Chengjiang si sono salvati anche occhi, branchie e intestini.' },
      { title: 'La finestra di Snell', place: { on: (h) => h.face === 'specchio' && h.dir.y > 0.45, reach: 40 }, source: 'Lynch 2015', data: [{ label: 'larghezza del cerchio di cielo', value: '97°' }],
        text: 'Da qui sotto il cielo intero sta in un cerchio di luce sopra di te. Più di lato la superficie diventa uno specchio e riflette il fondale. Le ragnatele di luce sulla sabbia sono le onde, che fanno da lente.' },
      { title: 'Un mare affollato', place: { on: (h) => h.face === 'mare' && h.h < -0.7, reach: 900 }, source: 'Zhao, Zhu & Hu 2010', data: [{ label: 'specie contate a Haikou', value: '114' }, { label: 'individui che sono artropodi', value: '52 %' }],
        text: 'Dalla riva non si direbbe, ma là sotto ci sono già quasi tutti i grandi gruppi animali. Entra in acqua e continua a camminare: il fondale scende piano.' },
      { title: 'Una terra senza piante', place: { on: (h) => h.face === 'suolo' && h.h > 0.5, reach: 60 }, source: 'Morris et al. 2018',
        text: 'Nessuna radice trattiene il suolo: a ogni pioggia i fiumi cambiano letto e portano a mare il fango delle colline. Si stima che le piante terrestri nascano fra la metà del Cambriano e l’inizio dell’Ordoviciano.' },
      { title: 'Aria sottile di ossigeno', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.82 }, source: 'Dahl et al. 2019', data: [{ label: 'ossigeno nell’aria, contro il 21 % di oggi', value: '4 – 7 %' }],
        text: 'È molto più di quanto ce ne fosse nel Precambriano, ma per noi non basterebbe: qui un essere umano perderebbe i sensi in pochi minuti. Agli animali piccoli, invece, è sufficiente.' },
      { title: 'La Luna', place: { sky: [62, 24], r: 0.6 }, source: 'Farhat et al. 2022', data: [{ label: 'distanza', value: '≈ 368.000 km' }, { label: 'durata del giorno', value: '≈ 22 ore' }],
        text: 'Ha ormai l’aspetto di oggi. Frenata dalle maree, la Terra gira sempre più piano: un anno cambriano aveva circa 400 giorni, perché ogni giorno durava due ore in meno.' },
      { title: 'Il Sole', place: { sky: [-34, 46], r: 0.7 }, source: 'Gough 1981', data: [{ label: 'luminosità rispetto a oggi', value: '96 %' }],
        text: 'È quasi quello che conosciamo. La sua luce entra nell’acqua bassa e alimenta le alghe, e attraverso di loro tutta la rete di animali che trovi sul fondale.' },
    ],
    tour: ['Una terra senza piante', 'Un mare affollato', 'Il fango che conserva', 'La finestra di Snell', 'Trilobiti', 'Vetulicola', 'Choia', 'Alghe', 'Isoxys', 'Leptomitus', 'Allonnia', 'Parenti nostri', 'Dinomischus', 'Il primo grande predatore'],
    licence: 'I colori degli animali sono ipotesi: i fossili di Chengjiang non li conservano. La costa e le secche rocciose non sono un luogo preciso, l’acqua è più limpida di quella di un vero delta in piena e gli animali sono più fitti del normale, perché li si possa vedere. Il comportamento è dedotto dalla forma del corpo. E tu cammini sul fondo senza dover respirare.',
    sources: ['Saleh et al. 2022, Nature Communications 13, 1569', 'Zhao, Zhu & Hu 2010, Science China Earth Sciences 53', 'Cong et al. 2017, BMC Evolutionary Biology 17', 'Dahl et al. 2019, PNAS 116', 'Farhat et al. 2022, A&A 665, L1', 'Gough 1981, Solar Physics 74', 'Scotese & Wright 2018, PALEOMAP PaleoDEMs', 'Hou et al. 2008, Earth and Environmental Science Transactions 99', 'Hou et al. 2017, The Cambrian Fossils of Chengjiang, China', 'Shu et al. 2003, Nature 421', 'Ou et al. 2012, BMC Biology 10', 'Vannier et al. 2009, Proceedings of the Royal Society B 276', 'Bengtson & Hou 2001, Acta Palaeontologica Polonica 46', 'Zhao et al. 2019, Current Biology 29', 'Morris et al. 2018, PNAS 115', 'Lynch 2015, Applied Optics 54'],
  },
  sky: {
    sun: { az: -34, el: 46, radius: 0.27, irradiance: 19.4, tint: [1, 0.985, 0.955] },
    moon: { az: 62, el: 24, radius: 0.27, maria: 1, glow: 0, brightness: 7 },
    atmosphere: { rayleigh: [0.0058, 0.0135, 0.0331], rayleighH: 8, mie: [0.0052, 0.0049, 0.0044], mieAbs: [0.0003, 0.0007, 0.0013], mieH: 1.5, g: 0.78, ozone: [0.0005, 0.0014, 0.00006] },
    clouds: { base: 1.5, top: 3.4, coverage: 0.3, density: 1.1, scale: 1.05, cirrus: 0.35, tint: [1, 1, 1], hole: 0, glow: [0, 0, 0], fade: 0.035 },
    groundAlbedo: [0.15, 0.13, 0.1], stars: 0, halo: 0, wind: 0.008,
  },
  layers: ['sabbia', 'basalto', 'arenaria', 'tappeto'],
  emissive: [],
  layer: {
    scale: [2.2, 3.4, 6.5, 2.3], disp: [0.035, 0.16, 1.0, 0.05], rough: [1, 1.15, 1, 1], normal: [1, 1.1, 1.3, 1.1],
    tint: [[0.8, 0.9, 1.3], [5.2, 4.5, 3.9], [1.02, 0.86, 0.72], [0.62, 0.56, 0.42]],
  },
  lavaColor: [0, 0, 0],
  glsl: {
    weights: /* glsl */ `
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ // Roccia: piatta e scabra dove è in piano, parete a strati dove è ripida.
  float ns=vnoise(p*.21)-.5, st=smoothstep(.84,.68,n.y+ns*.12), hill=smoothstep(7.,16.,h+5.*(fbm(p*.03)-.5)), rk=max(st,max(smoothstep(.4,.66,mk.a+ns*.4+(vnoise(p*1.3)-.5)*.25),hill*smoothstep(.42,.6,fbm(p*.05+8.))));
  vec4 w=mix(vec4(1.,0.,0.,0.),vec4(0.,1.-st,st,0.),rk); return mix(w,vec4(0.,0.,0.,1.),smoothstep(.3,.75,mk.b+(vnoise(p*1.9)-.5)*.5)*(1.-rk)); }`,
    surface: /* glsl */ `
/** Increspature di sabbia: creste sinuose e asimmetriche, di traverso alle onde. */
float ripple(vec2 p, float w){ float x=p.y/w+.9*fbm(p*.42)*1.6+.35*vnoise(p*1.7), f=fract(x); return smoothstep(0.,.62,f)*smoothstep(1.,.62,f); }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float y=p0.y, sub=smoothstep(0.,-.25,y), deep=smoothstep(-1.,-4.,y), soft=b.x+b.w*.6;
  if(b.y+b.z>0.){ // Dolomia e siltite a strati: bande ocra e grigie che seguono la giacitura.
    float v=y+.05*p.x+1.8*fbm(p*.03), bd=vnoise(vec2(v*.8,2.)), bf=vnoise(vec2(v*4.2+vnoise(p*.7)*.6,6.)); vec3 c=mix(vec3(.72,.66,.6),vec3(1.25,1.05,.82),smoothstep(.3,.7,bd*.65+bf*.35)); s.alb*=mix(vec3(1),c*(.7+.55*(b.z>b.y?t[2].h:t[1].h)),b.z+b.y*.6);
    // Sott'acqua la roccia è coperta da un feltro di alghe incrostanti.
    float fe=smoothstep(.35,.7,fbm(p*1.3+y)+.25*s.gn.y-.1)*deep; s.alb=mix(s.alb,mix(vec3(.085,.07,.035),vec3(.13,.052,.045),smoothstep(.45,.65,vnoise(p*.9+7.)))*(.45+1.1*(b.z>b.y?t[2].h:t[1].h)),fe*(b.z+b.y)*.8); }
  float near=smoothstep(26.,7.,dist), rp=near*soft*mix(.45*smoothstep(.75,.2,y),1.,sub)*(1.-.75*b.w);
  if(rp>.01){ float e=.012, wv=mix(.11,.19,smoothstep(-1.,-6.,y)), r0=ripple(p,wv); vec2 g=vec2(ripple(p+vec2(e,0),wv)-r0,ripple(p+vec2(0,e),wv)-r0)/e; float a=.021*rp*smoothstep(.2,.55,vnoise(p*.17+3.)+.3*sub); s.n=normalize(s.n-vec3(g.x,0.,g.y)*a); s.ao*=mix(1.,.72+.28*r0,rp); s.alb*=mix(1.,.86+.22*r0,rp*.8); }
  // Fango del delta: un velo più chiaro nelle conche, briciole di gusci sulle creste.
  s.alb=mix(s.alb,vec3(.235,.2,.145)*(.8+.4*t[0].h),smoothstep(.42,.72,fbm(p*.33+11.))*soft*.55*mix(.5,1.,deep));
  if(b.w>0.){ vec3 film=mix(vec3(.075,.078,.036),vec3(.13,.095,.045),smoothstep(.35,.65,fbm(p*.7+3.))); s.alb=mix(s.alb,film*(.45+1.1*t[3].h),b.w*mix(.6,.85,deep)); s.sss+=vec3(.05)*b.w; }
  if(sub>.5&&dist<12.){ // Tritume di gusci: schegge minute, ognuna con la sua forma e il suo colore.
    vec2 q=p*95.,c=floor(q),h=hash22(c),k=hash22(c+71.),o=fract(q)-.5-(h-.5)*.5; float a=k.x*6.283; o=vec2(cos(a)*o.x+sin(a)*o.y,(cos(a)*o.y-sin(a)*o.x)*(1.3+2.6*k.y)); float sh=step(.86,h.x)*smoothstep(.34,.2,length(o)+.2*(vnoise(q*5.)-.5)); s.alb=mix(s.alb,mix(vec3(.33,.27,.19),vec3(.16,.1,.065),step(.55,k.y))*(.7+.5*h.y),sh*soft*smoothstep(12.,3.,dist)*.8*smoothstep(.42,.62,vnoise(p*.8))); }
  float tide=.26+.14*sin(p.x*.05)*sin(p.y*.04)+(fbm(p*.22)-.5)*.5, wet=smoothstep(tide+.3,tide-.1,y)*(1.-b.z*.4); s.alb*=mix(1.,.55,wet); s.rough=mix(s.rough,.24,wet*.85); s.f0=mix(.04,.026,wet); s.n=normalize(mix(s.n,s.gn,wet*(1.-sub)*.4)); s.ao=mix(s.ao,1.,sub*.4); s.rough=mix(s.rough,.95,sub); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan), y=vW.y, sub=smoothstep(-.2,-1.4,y), wet=smoothstep(.55,.1,y+(vnoise(vW.xz*2.1)-.5)*.35);
  vec3 c=mix(vec3(.27,.215,.155),vec3(.2,.185,.165),step(.6,vVar.y))*(.35+.8*l)*(.6+.85*dA.a); c*=mix(.82,1.14,vnoise(vec2(y*7.+vnoise(vW.xz)*2.,vVar.y*9.)));
  // Feltro di alghe sulle facce in luce, incrostazioni rosse in ombra.
  float n1=fbm(vW.xz*2.3+y*1.7), fe=smoothstep(.3,.75,s.n.y*.5+n1*.7+(dA.a-.5)*.4)*sub; c=mix(c,mix(vec3(.062,.066,.026),vec3(.12,.092,.036),n1)*(.4+1.2*dA.a),fe*.85); c=mix(c,vec3(.16,.045,.052)*(.5+.9*dA.a),smoothstep(.55,.72,vnoise(vW.xz*3.1+vW.y*3.+vVar.y*50.))*sub*(1.-fe*.6)*.8);
  s.alb=c*mix(1.,.55,wet); s.rough=mix(.85,.3,wet*(1.-sub)); s.sss=vec3(.05)*fe; s.alb=mix(s.alb,vec3(.16,.135,.1)*(.5+.7*dA.a),smoothstep(.1,0.,above+(vnoise(vW.xz*6.)-.5)*.08)*mix(.7,.35,sub)); }`,
  },
  rocks: {
    models: ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_05', 'namaqualand_boulder_06', 'rock_07', 'boulder_01'],
    count: 7000, size: [0.2, 3.2], power: 4.4, sink: 0.36, tilt: 0.18,
    chance: (s) => (s.slope > 1.2 ? 0 : s.h < -1.2 ? 0.012 + 0.6 * M(s, 3) : s.h < 0.2 ? 0.01 + 0.5 * M(s, 3) : 0.02 + 0.5 * M(s, 3) + (s.h > 9 ? 0.35 : 0)),
    pebbles: { models: ['namaqualand_boulder_05', 'namaqualand_boulder_03'], density: 0.9, size: [0.02, 0.12], chance: (s) => (s.h < -1.5 ? 0.05 + 0.75 * M(s, 3) : s.h < 0.15 ? 0.05 : 0.1 + 0.5 * M(s, 3) + (s.h > 0.5 && s.h < 1.3 ? 0.25 : 0)) },
  },
  sea: { level: SEA_LEVEL, wind: 0.75, height: 0.8, surf: 0.5, absorb: [0.135, 0.06, 0.056], scatter: [0.0085, 0.036, 0.046], dive: { caustics: 1, exposure: 1.7 } },
  // Taglie vere. Le densità sono quelle di un punto affollato: vedi la licenza.
  life: [
    { species: 'trilobite', habit: 'striscia', size: [0.045, 0.115], density: 0.55, bias: 4, chance: (s) => (s.h > -2.4 ? 0 : 0.2 + 0.75 * M(s, 1)) },
    { species: 'amplectobelua', habit: 'nuota', homes: [{ x: -4, z: -104 }, { x: 14, z: -168 }, { x: -70, z: -150 }, { x: 80, z: -160 }], members: 1, size: [0.78, 0.92], spread: [0, 0], height: [1.3, 3.2], speed: 0.62, range: 34, berth: 3.4, agility: 0.62, beat: 0.75, bias: 3 },
    { species: 'haikouichthys', habit: 'nuota', homes: [{ x: 50, z: -122 }, { x: 2, z: -56 }, { x: 20, z: -88 }, { x: -8, z: -106 }, { x: -52, z: -108 }, { x: 8, z: -160 }], members: 90, size: [0.02, 0.03], spread: [1.5, 0.45], height: [0.6, 1.7], speed: 0.24, range: 7, berth: 1.6, agility: 1.1, beat: 3.6, bias: 5 },
    { species: 'vetulicola', habit: 'nuota', homes: [{ x: 5, z: -40 }, { x: -30, z: -98 }, { x: 34, z: -118 }, { x: -10, z: -150 }], members: 13, size: [0.055, 0.095], spread: [1.7, 0.5], height: [0.7, 1.9], speed: 0.2, range: 10, berth: 2, agility: 0.7, beat: 1.5, bias: 4 },
    { species: 'isoxys', habit: 'nuota', homes: [{ x: -8, z: -62 }, { x: 28, z: -100 }, { x: -60, z: -128 }, { x: 60, z: -140 }, { x: -6, z: -136 }], members: 40, size: [0.018, 0.045], spread: [3, 1], height: [1.4, 3], speed: 0.16, range: 12, berth: 2, agility: 0.9, beat: 2.6, bias: 4.5 },
    { species: 'leptomitus', habit: 'fisso', size: [0.1, 0.32], density: 1.1, shapes: 4, chance: (s) => patch(s, 0.3) },
    { species: 'choia', habit: 'fisso', size: [0.03, 0.09], density: 1.2, shapes: 2, chance: (s) => patch(s, 1.7) },
    { species: 'allonnia', habit: 'fisso', size: [0.07, 0.22], density: 0.8, shapes: 3, chance: (s) => patch(s, 3.1) },
    { species: 'dinomischus', habit: 'fisso', size: [0.06, 0.14], density: 1.3, shapes: 2, chance: (s) => patch(s, 4.6) },
    { species: 'alga', habit: 'fisso', size: [0.1, 0.36], density: 3, shapes: 3, chance: (s) => Math.max(patch(s, 5.8), 0.25 * M(s, 2) * (s.h < -2 ? 1 : 0)) },
  ],
  particles: [
    { kind: 'drift', count: 1100, box: [46, 12, 46], velocity: [1.3, 0.04, -0.5], turbulence: 0.45, size: [0.003, 0.009], color: [0.9, 0.82, 0.7], emissive: 0 },
    { kind: 'drift', count: 5200, box: [18, 9, 18], velocity: [0.05, -0.012, 0.07], turbulence: 0.12, size: [0.0011, 0.0046], color: [0.8, 0.8, 0.72], emissive: 0, inWater: true },
  ],
  post: {
    exposure: 0.42, adapt: 1.05, heat: 0,
    fog: { density: 0.00012, falloff: 0.0045, base: 0, g: 0.76, mist: 0.0004, sky: 1 },
    grade: { slope: [1.01, 1, 0.99], power: [1.12, 1.1, 1.08], saturation: 1.18, bloom: 0.055, vignette: 0.4 },
  },
  storm: { lightning: 0, meteors: 0 },
  audio: { wind: 0.45, windTone: 460, sea: 0.85, shore: [0, -1], lava: 0, bubbling: 0, thunder: 0, creak: 0 },
  // Lo sciabordio finisce quando anche la testa è sotto.
  surfaceAt: (s) => (s.h < 0.03 && s.h > -1.7 ? 'acqua' : M(s, 3) > 0.45 || s.slope > 0.62 ? 'roccia' : s.h > 0.6 && s.h < 1.3 ? 'ghiaia' : 'sabbia'),
  blocked: () => false,
};
