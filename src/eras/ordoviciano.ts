import { SEA_LEVEL } from './layout';
import type { EraDef, Site } from './types';

const M = (s: Site, c: 0 | 1 | 2 | 3) => s.field.maskAt(s.x, s.z, c);

/** Il prato: ogni specie fissa si addensa nelle sue chiazze, ma di rado un punto buono resta vuoto. */
const bed = (s: Site, k: number, low = 0.12) => (s.h > -2.4 || s.slope > 0.95 ? 0 : M(s, 1) * Math.max(low, Math.min(1, 0.6 + 0.8 * Math.sin(s.x * 0.29 + k * 4) * Math.sin(s.z * 0.25 + k * 7))));
/** Sui rialzi costruiti da coralli e briozoi il fondo è duro e tutti trovano un appiglio. */
const reef = (s: Site) => (s.h > -2.4 ? 0 : M(s, 3));

export const ordoviciano: EraDef = {
  id: 'ordoviciano',
  content: {
    eon: 'Ordoviciano', epithet: 'Un mare affollato', span: '486,9 – 443,1 Ma', moment: '450 milioni di anni fa', scene: 'Il mare sopra il Nord America',
    intro: 'Il Nord America è quasi tutto sott’acqua, sotto un mare caldo e basso, a sud dell’equatore. Sulla riva c’è il primo velo verde della storia. Sotto, un prato di animali che ondeggia fino a dove arriva lo sguardo.',
    facts: [
      { label: 'Durata del giorno', value: '≈ 22 ore', note: 'da cicli nelle rocce di Pingliang, Cina, 455 Ma' },
      { label: 'Distanza della Luna', value: '≈ 371.000 km', note: 'stessa fonte; oggi 384.000' },
      { label: 'Luminosità del Sole', value: '96 %', note: 'rispetto a oggi' },
      { label: 'Ossigeno nell’aria', value: '4 – 10 %', note: 'stima da modello, e non tutti i modelli concordano; oggi 21 %' },
      { label: 'Diversità del mare', value: '× 3', note: 'ordini, famiglie e generi marini nel corso dell’Ordoviciano' },
      { label: 'Il gigante', value: '≈ 5,7 m', note: 'Endoceras, lunghezza ricostruita della conchiglia' },
      { label: 'Pendenza del fondale', value: '10 – 20 cm al km', note: 'nella regione di Cincinnati; qui è molto più ripido' },
      { label: 'Che cosa sta per succedere', value: 'un’estinzione', note: 'fra 5 milioni di anni il ghiaccio, poi scompare circa metà dei generi marini' },
    ],
    observations: [
      { title: 'Gigli di mare', place: { thing: 'crinoide', reach: 9 }, source: 'Brower 2010', data: [{ label: 'altezza di Rhaphanocrinus sul fondo', value: '≥ 30 cm' }, { label: 'stelo di Merocrinus', value: '≥ 80 cm' }],
        text: 'Sembrano fiori, ma sono animali, parenti dei ricci e delle stelle di mare. Lo stelo è una pila di anelli di calcite, le braccia filtrano il cibo portato dalla corrente. Le specie alte e quelle basse pescano a quote diverse: è un bosco a più piani.' },
      { title: 'Endoceras, il gigante', place: { thing: 'endoceras', reach: 30 }, source: 'Klug et al. 2015', data: [{ label: 'conchiglia, ricostruita', value: '≈ 5,7 m' }, { label: 'pezzo più lungo conservato', value: '≈ 3 m' }],
        text: 'Un cefalopode, lontano parente di seppie e nautili, dentro una conchiglia dritta lunga più di un’automobile. È fra gli animali più grandi vissuti fino a quel momento. Probabilmente cacciava vicino al fondo, con le braccia: trilobiti, molluschi, tutto ciò che trovava.' },
      { title: 'Treptoceras', place: { thing: 'treptoceras', reach: 9 }, source: 'Peterman & Ritterbush 2021',
        text: 'Il parente piccolo e comune. Le camere vuote della conchiglia lo tengono sospeso, un getto d’acqua dall’imbuto lo spinge all’indietro, con la punta in avanti. Se nuotasse davvero così disteso si discute: senza contrappesi una conchiglia dritta tende a stare in verticale.' },
      { title: 'Isotelus', place: { thing: 'isotelus', reach: 9 }, source: 'Rudkin et al. 2003', data: [{ label: 'Isotelus rex, il più grande', value: '> 70 cm' }],
        text: 'Un trilobite largo e liscio, con capo e coda quasi uguali. Il più grande trilobite completo mai trovato è un Isotelus, e viene da una riva calcarea come questa, in Canada. Crescendo cambia guscio: le mute vuote sono fra i fossili più comuni di questo mare.' },
      { title: 'Flexicalymene', place: { thing: 'flexicalymene', reach: 4 }, source: 'Hunda et al. 2006',
        text: 'Avvicinati: si chiude a palla, capo contro coda, con le zampe al sicuro all’interno. In Ohio se ne trovano molti ancora arrotolati. Il fango sollevato dalle tempeste li seppellì vivi, e quella fu la loro ultima difesa.' },
      { title: 'Megalograptus', place: { thing: 'megalograptus', reach: 12 }, source: 'Peter 2021', data: [{ label: 'lunghezza', value: 'fino a 75 cm' }],
        text: 'Uno scorpione di mare, parente di ragni e scorpioni. Le due grandi appendici davanti sono irte di spine lunghe e sottili, che si chiudono sulla preda come una gabbia. In fondo alla coda due lame curve formano una specie di pinza.' },
      { title: 'Astraspis', place: { thing: 'astraspis', reach: 8 }, source: 'Sansom et al. 1997', data: [{ label: 'lunghezza', value: '≈ 20 cm' }, { label: 'aperture branchiali per lato', value: '8' }],
        text: 'Un pesce senza mascelle e senza pinne pari, con il capo coperto da un mosaico di piastrine dure. È fra i primi vertebrati di cui si conosca uno scheletro mineralizzato. Vive in acqua bassa, vicino alla riva: cercalo prima di scendere.' },
      { title: 'Graptoliti', place: { thing: 'graptolite', reach: 6 }, source: 'Maletz 2017',
        text: 'Quei bastoncini seghettati alla deriva sono colonie: ogni dente è un tubo, e in ogni tubo vive un animale minuscolo che filtra l’acqua. Si trovano nelle rocce di mezzo mondo e cambiano forma in fretta, perciò i geologi li usano come un calendario.' },
      { title: 'Briozoi', place: { thing: 'briozoo', reach: 6 }, source: 'Key et al. 2016',
        text: 'Sembrano coralli, ma sono un altro gruppo. Ogni forellino di questi rami ospita un animale più piccolo di un millimetro, con la sua corona di tentacoli. Crescono a cespugli rigidi e fragili: le rocce attorno a Cincinnati sono piene dei loro rami spezzati.' },
      { title: 'Colonie a favo', place: { thing: 'favo', reach: 7 }, source: 'Paton et al. 2020',
        text: 'I coralli hanno cominciato a costruire. Ogni celletta di questa cupola è la casa di un polipo, che si posa sul tetto di quello di prima. Quando muoiono, gli scheletri diventano terreno solido per chi arriva dopo: è la vita che si fabbrica il fondale da sola.' },
      { title: 'Coralli a corno', place: { thing: 'corno', reach: 4 }, source: 'Elias 1983',
        text: 'Un solo polipo in un calice a forma di corno, con la punta posata nel sedimento. Grewingkia è uno dei due soli coralli solitari di queste rocce. Sparirà alla fine del periodo, quando il mare si ritirerà dal continente.' },
      { title: 'Brachiopodi', place: { thing: 'brachiopode', reach: 5 }, source: 'Freeman et al. 2013',
        text: 'Hanno due valve ma non sono vongole: dentro c’è una corona di tentacoli che filtra l’acqua. Rafinesquina è piatta come un ventaglio. Dopo una tempesta i suoi gusci formavano un pavimento così fitto da bloccare sotto gli animali che vivevano sepolti.' },
      { title: 'Receptaculiti', place: { thing: 'receptaculites', reach: 6 }, source: 'Finney, Fisher & Nitecki 1993',
        text: 'Una cupola di piastrine a rombo, disposte in due famiglie di spirali come i semi di un girasole. Che cosa fosse non lo sa nessuno: è stata creduta una spugna, un corallo, un’alga calcarea. Oggi si preferisce lasciare la domanda aperta.' },
      { title: 'Le prime piante', place: { thing: 'epatica', reach: 6 }, source: 'Wellman et al. 2003', data: [{ label: 'spore più antiche', value: '≈ 470 Ma' }],
        text: 'Questo velo verde è una novità assoluta. Le prime piante di terra somigliano alle epatiche: poche lamine stese sul suolo bagnato, senza radici né foglie. Di loro restano soltanto spore e frammenti minuscoli, trovati nelle rocce dell’Oman.' },
      { title: 'Un fondo di scheletri', place: { on: (h) => h.face === 'suolo' && h.h < -2.4, reach: 7 }, source: 'Taylor & Wilson 2003',
        text: 'Quasi tutto ciò che calpesti è stato vivo: anelli di gigli di mare, rami di briozoi, valve. In questo mare il calcare si salda in fretta e il fondo diventa una lastra dura, dove chi vuole fissarsi trova posto. Mai prima ce n’erano stati così tanti.' },
      { title: 'Un mare sopra il continente', place: { on: (h) => h.face === 'mare' && h.h < -0.7, reach: 900 }, source: 'Brett et al. 2015', data: [{ label: 'pendenza del fondale', value: '10 – 20 cm al km' }],
        text: 'Non è un oceano: è un continente allagato. Il livello del mare è altissimo e l’acqua ricopre gran parte del Nord America, spesso profonda solo pochi metri. In queste distese calde e piene di luce la vita marina non è mai stata così varia. Entra e scendi.' },
      { title: 'I monti Taconici', place: { on: (h) => h.d > 1500 && h.dir.z > 0.7 && h.dir.y < 0.16 && (h.face === 'suolo' || h.face === 'cielo') }, source: 'Huff et al. 1992', data: [{ label: 'cenere di una sola eruzione', value: '≈ 1.140 km³' }],
        text: 'Verso sud-est un arco di vulcani si scontra con il continente e alza una catena, antenata degli Appalachi. Pochi milioni di anni fa da lì è partita una delle più grandi piogge di cenere conosciute: ne resta uno strato d’argilla dall’America alla Scandinavia.' },
      { title: 'Un anello attorno alla Terra?', place: { sky: [50, 44], r: 11 }, source: 'Tomkins et al. 2024', data: [{ label: 'crateri studiati', value: '21' }, { label: 'latitudine di tutti', value: '≤ 30°' }, { label: 'rottura dell’asteroide', value: '≈ 466 Ma' }],
        text: 'È un’ipotesi, non un fatto. Un asteroide passato troppo vicino si sarebbe sbriciolato, lasciando detriti in orbita sull’equatore. L’indizio: tutti i crateri di questo periodo stanno vicino all’equatore di allora. Non tutti gli studiosi sono convinti.' },
      { title: 'La Luna', place: { sky: [120, 30], r: 0.6 }, source: 'Zhou et al. 2022', data: [{ label: 'distanza', value: '≈ 371.000 km' }, { label: 'durata del giorno', value: '22,06 ± 0,23 ore' }],
        text: 'Distanza e durata del giorno si leggono nelle rocce: strati deposti a ritmo regolare seguono le oscillazioni dell’asse terrestre, e quel ritmo dipende da quanto è lontana la Luna. Questi valori vengono da una successione cinese di 455 milioni di anni fa.' },
      { title: 'Aria ancora sottile', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.86 }, source: 'Lenton et al. 2016', data: [{ label: 'ossigeno nell’aria, contro il 21 % di oggi', value: '4 – 10 %' }],
        text: 'Per noi sarebbe ancora poco. A cambiare l’aria potrebbero essere proprio quelle macchie verdi sulla riva: secondo un modello le prime piante, seppellendo carbonio nei sedimenti, portarono l’ossigeno verso i livelli di oggi molto prima delle foreste.' },
    ],
    tour: ['Le prime piante', 'Un mare sopra il continente', 'Un fondo di scheletri', 'Brachiopodi', 'Astraspis', 'Gigli di mare', 'Flexicalymene', 'Briozoi', 'Treptoceras', 'Coralli a corno', 'Isotelus', 'Graptoliti', 'Receptaculiti', 'Colonie a favo', 'Megalograptus', 'Endoceras, il gigante'],
    licence: 'I colori sono ipotesi. L’anello è un’idea discussa, e forma, larghezza e luce sono inventate. Il fondale vero scendeva di pochi centimetri ogni cento metri: qui è ripido, perché tu possa percorrerlo. Specie di rocce vicine nel tempo ma non identiche convivono, più fitte del normale: Astraspis è un po’ più antico, Isotelus rex e i coralli un po’ più recenti. Delle prime piante restano solo spore e briciole: l’aspetto è preso dalle epatiche di oggi. La posizione orizzontale dei cefalopodi è una delle ricostruzioni possibili.',
    sources: ['Tomkins et al. 2024, Earth and Planetary Science Letters 646, 118991', 'Zhou et al. 2022, Geophysical Research Letters 49', 'Servais et al. 2009, GSA Today 19', 'Klug et al. 2015, Lethaia 48', 'Brower 2010, Journal of Paleontology 84', 'Brett et al. 2015, Estonian Journal of Earth Sciences 64', 'Rudkin et al. 2003, Journal of Paleontology 77', 'Hunda et al. 2006, Palaios 21', 'Peter 2021, Ohio Geological Survey GeoFacts 34', 'Sansom et al. 1997, Palaeontology 40', 'Peterman & Ritterbush 2021, PeerJ 9', 'Maletz 2017, Graptolite Paleobiology', 'Key et al. 2016, Journal of Paleontology 90', 'Paton et al. 2020, Palaeogeography, Palaeoclimatology, Palaeoecology 537', 'Elias 1983, USGS Professional Paper 1066-N', 'Freeman et al. 2013, Palaios 28', 'Finney, Fisher & Nitecki 1993, Acta Palaeontologica Polonica 38', 'Wellman et al. 2003, Nature 425', 'Rubinstein et al. 2010, New Phytologist 188', 'Taylor & Wilson 2003, Earth-Science Reviews 62', 'Huff et al. 1992, Geology 20', 'Lenton et al. 2016, PNAS 113', 'Harper et al. 2014, Gondwana Research 25', 'Gough 1981, Solar Physics 74', 'Scotese & Wright 2018, PALEOMAP PaleoDEMs'],
  },
  // Siamo a 20° sud, di pomeriggio: il nord è a destra (azimut 50) e il Sole a ovest, un po' a sud dell'equatore, dalla parte illuminata dell'anello.
  sky: {
    sun: { az: -45, el: 46, radius: 0.27, irradiance: 19.4, tint: [1, 0.985, 0.955] },
    moon: { az: 120, el: 30, radius: 0.268, maria: 1, glow: 0, brightness: 7 },
    ring: { north: 50, lat: -20, inner: 1.5, outer: 2.2, brightness: 0.8 },
    atmosphere: { rayleigh: [0.0058, 0.0135, 0.0331], rayleighH: 8, mie: [0.0046, 0.0044, 0.004], mieAbs: [0.0003, 0.0006, 0.001], mieH: 1.4, g: 0.78, ozone: [0.0005, 0.0014, 0.00006] },
    clouds: { base: 0.9, top: 3.1, coverage: 0.2, density: 1.15, scale: 1.2, cirrus: 0.12, tint: [1, 1, 1], hole: 0, glow: [0, 0, 0], fade: 0.03 },
    groundAlbedo: [0.2, 0.2, 0.17], stars: 0, halo: 0, wind: 0.009,
  },
  layers: ['sabbia', 'ferro', 'arenaria', 'tappeto'],
  emissive: [],
  layer: {
    scale: [2.2, 3.6, 5.5, 2.3], disp: [0.03, 0.12, 0.5, 0.05], rough: [1, 1, 1, 1], normal: [1, 1.2, 1.2, 1.1],
    tint: [[2.0, 3.1, 6.4], [1.7, 2.3, 3.4], [2.1, 3.4, 6.5], [0.62, 0.7, 0.62]],
  },
  lavaColor: [0, 0, 0],
  glsl: {
    weights: /* glsl */ `
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ // Calcare: lastre piatte dove è in piano, testate degli strati dove il gradino è ripido.
  float ns=vnoise(p*.23)-.5, st=smoothstep(.86,.66,n.y+ns*.1), rk=max(st,smoothstep(.36,.62,mk.a+ns*.4+(vnoise(p*1.4)-.5)*.3));
  vec4 w=mix(vec4(1.,0.,0.,0.),vec4(0.,1.-st,st,0.),rk); return mix(w,vec4(0.,0.,0.,1.),smoothstep(.25,.95,mk.b+(fbm(p*1.3)-.5)*.7+(fbm(p*.23+9.)-.5)*.6*step(0.,h))*(1.-rk*mix(.25,1.,step(h,0.)))); }`,
    surface: /* glsl */ `
/** Increspature di sabbia: creste sinuose e asimmetriche, di traverso alle onde. */
float ripple(vec2 p, float w){ float x=p.y/w+.9*fbm(p*.42)*1.6+.35*vnoise(p*1.7), f=fract(x); return smoothstep(0.,.62,f)*smoothstep(1.,.62,f); }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float y=p0.y, sub=smoothstep(0.,-.25,y), deep=smoothstep(-1.2,-4.,y), rk=b.y+b.z, soft=b.x+b.w*.6;
  // Le scansioni sono di arenarie rosse: qui diventano calcare, chiaro e quasi neutro.
  s.alb=mix(s.alb,lum(s.alb)*vec3(1.05,1.,.87),rk*.86+b.x*.35);
  if(rk>0.){ // Banchi grigi e livelli di marna più scuri, secondo la giacitura.
    float v=y+.012*p.x+.9*fbm(p*.03), bd=vnoise(vec2(v*3.1,2.)), bf=vnoise(vec2(v*13.+vnoise(p*.7)*.5,6.)), far=smoothstep(35.,140.,y), h0=b.z>b.y?t[2].h:t[1].h; s.alb*=mix(vec3(1),mix(vec3(.6,.62,.62),vec3(1.12,1.08,.98),smoothstep(.3,.62,bd*.55+bf*.45))*(.6+.75*h0),(b.z*.95+b.y*.55)*(1.-far)); s.alb=mix(s.alb,mix(vec3(.13,.125,.115),vec3(.2,.165,.13),fbm(p*.004+y*.003))*(.7+.6*h0),far*.9);
    // All'aria una patina scura di microbi e licheni nelle conche; sott'acqua croste d'alghe e di briozoi.
    s.alb*=mix(1.,.5,smoothstep(.5,.75,fbm(p*.6+3.))*smoothstep(.6,.3,h0)*(1.-sub)*rk);
    float fe=smoothstep(.3,.66,fbm(p*1.3+y)+.25*s.gn.y-.06)*deep, c1=vnoise(p*1.1+7.), c2=vnoise(p*2.3+19.); vec3 cr=mix(mix(vec3(.13,.12,.05),vec3(.2,.075,.06),smoothstep(.45,.6,c1)),vec3(.3,.2,.1),smoothstep(.6,.72,c2)); s.alb=mix(s.alb,cr*(.5+1.*h0),fe*rk*.8); }
  float near=smoothstep(26.,7.,dist), rp=near*soft*mix(.4*smoothstep(.75,.2,y),1.,sub)*(1.-.8*b.w)*(1.-.6*mk.g);
  if(rp>.01){ float e=.012, wv=mix(.11,.19,smoothstep(-1.,-6.,y)), r0=ripple(p,wv); vec2 g=vec2(ripple(p+vec2(e,0),wv)-r0,ripple(p+vec2(0,e),wv)-r0)/e; float a=.02*rp*smoothstep(.2,.55,vnoise(p*.17+3.)+.3*sub); s.n=normalize(s.n-vec3(g.x,0.,g.y)*a); s.ao*=mix(1.,.74+.26*r0,rp); s.alb*=mix(1.,.88+.2*r0,rp*.8); }
  s.alb=mix(s.alb,vec3(.3,.275,.2)*(.8+.4*t[0].h),smoothstep(.42,.72,fbm(p*.33+11.))*soft*.5*mix(.4,1.,deep));
  if(b.w>0.){ float k=fbm(p*.7+3.), green=1.-sub; vec3 film=mix(mix(vec3(.12,.112,.05),vec3(.2,.15,.08),smoothstep(.35,.65,k)),mix(vec3(.045,.07,.018),vec3(.11,.105,.04),smoothstep(.38,.66,fbm(p*2.1+8.))),green); s.alb=mix(s.alb,film*(.45+1.1*t[3].h),b.w*mix(.86,.7,deep)); s.sss+=vec3(.04,.06,.02)*b.w; s.rough=mix(s.rough,.5,green*b.w*.6); }
  if(sub>.5&&dist<13.){ // Tritume di scheletri: anelli di stelo, schegge di valve e di rami. Ce n'è ovunque.
    for(int i=0;i<2;i++){ float k0=i==0?74.:128.; vec2 q=p*k0+float(i)*31.,c=floor(q),h=hash22(c),k=hash22(c+71.),o=fract(q)-.5-(h-.5)*.4; float a=k.x*6.283, ring=step(.78,k.y); vec2 u=vec2(cos(a)*o.x+sin(a)*o.y,(cos(a)*o.y-sin(a)*o.x)*(ring>.5?1.:1.5+2.4*k.y)); float r=length(u), sh=step(i==0?.72:.6,h.x)*smoothstep(.36,.26,r+.1*(vnoise(q*5.)-.5)*(1.-ring)); vec3 cc=mix(mix(vec3(.42,.36,.27),vec3(.28,.19,.13),step(.4,h.y)),vec3(.19,.16,.14),step(.82,h.y)); cc*=1.-.65*ring*smoothstep(.13,.07,r); s.alb=mix(s.alb,cc*(.7+.5*h.y),sh*(soft+.5*b.y)*smoothstep(13.,3.,dist)*.85*smoothstep(.25,.6,vnoise(p*.9)+.5*mk.g)); } }
  float tide=.24+.12*sin(p.x*.05)*sin(p.y*.04)+(fbm(p*.22)-.5)*.45, wet=smoothstep(tide+.3,tide-.1,y)*(1.-b.z*.4); s.alb*=mix(1.,.6,wet); s.rough=mix(s.rough,.24,wet*.85); s.f0=mix(.04,.026,wet); s.n=normalize(mix(s.n,s.gn,wet*(1.-sub)*.4)); s.ao=mix(s.ao,1.,sub*.4); s.rough=mix(s.rough,.95,sub); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan), y=vW.y, sub=smoothstep(-.2,-1.4,y), wet=smoothstep(.55,.1,y+(vnoise(vW.xz*2.1)-.5)*.35);
  vec3 c=mix(vec3(.4,.375,.31),vec3(.29,.285,.265),step(.6,vVar.y))*(.35+.8*l)*(.6+.85*dA.a); c*=mix(.8,1.12,vnoise(vec2(y*9.+vnoise(vW.xz)*2.,vVar.y*9.)));
  float n1=fbm(vW.xz*2.3+y*1.7), fe=smoothstep(.25,.7,s.n.y*.5+n1*.7+(dA.a-.5)*.4)*sub, c1=vnoise(vW.xz*2.6+vW.y*2.+vVar.y*50.); c=mix(c,mix(vec3(.13,.115,.05),vec3(.2,.13,.06),n1)*(.4+1.2*dA.a),fe*.85); c=mix(c,vec3(.24,.075,.07)*(.5+.9*dA.a),smoothstep(.55,.7,c1)*sub*(1.-fe*.5)*.85); c=mix(c,vec3(.34,.24,.13)*(.5+.9*dA.a),smoothstep(.36,.26,c1)*sub*.7);
  c=mix(c,vec3(.075,.095,.03)*(.4+1.1*dA.a),smoothstep(.5,.75,n1+.25*s.n.y)*mk.g*(1.-sub)*.7);
  s.alb=c*mix(1.,.58,wet); s.rough=mix(.85,.3,wet*(1.-sub)); s.sss=vec3(.05)*fe; s.alb=mix(s.alb,vec3(.26,.24,.18)*(.5+.7*dA.a),smoothstep(.1,0.,above+(vnoise(vW.xz*6.)-.5)*.08)*mix(.7,.35,sub)); }`,
  },
  rocks: {
    models: ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_05', 'namaqualand_boulder_06', 'rock_07', 'boulder_01'],
    count: 6000, size: [0.18, 1.9], power: 4.6, sink: 0.42, tilt: 0.16,
    chance: (s) => (s.slope > 1.2 ? 0 : s.h < -1.2 ? 0.01 + 0.42 * M(s, 3) : s.h < 0.2 ? 0.02 + 0.35 * M(s, 3) : 0.015 + 0.22 * M(s, 3)),
    pebbles: { models: ['namaqualand_boulder_05', 'namaqualand_boulder_03'], density: 0.8, size: [0.02, 0.11], chance: (s) => (s.h < -1.5 ? 0.05 + 0.5 * M(s, 3) : s.h < 0.15 ? 0.06 : 0.06 + 0.4 * M(s, 3) + (s.h > 0.4 && s.h < 1.1 ? 0.2 : 0)) },
  },
  sea: { level: SEA_LEVEL, wind: 0.6, height: 0.6, surf: 0.42, absorb: [0.125, 0.046, 0.044], scatter: [0.0065, 0.031, 0.038], dive: { caustics: 1.05, exposure: 1.75 } },
  // Taglie vere. Le densità sono quelle di un punto affollato: vedi la licenza.
  life: [
    { species: 'crinoide', habit: 'fisso', size: [0.3, 0.92], density: 4.6, shapes: 5, bias: 2.2, chance: (s) => bed(s, 0.4, 0.25) },
    { species: 'briozoo', habit: 'fisso', size: [0.11, 0.36], density: 1.5, shapes: 4, bias: 2.4, chance: (s) => Math.max(bed(s, 1.9), 0.7 * reef(s)) },
    { species: 'favo', habit: 'fisso', size: [0.14, 0.62], density: 0.42, shapes: 4, bias: 2, chance: (s) => Math.max(0.35 * bed(s, 3.3), 0.9 * reef(s)) },
    { species: 'corno', habit: 'fisso', size: [0.06, 0.15], density: 1, shapes: 3, bias: 2.6, chance: (s) => Math.max(bed(s, 4.7), 0.6 * reef(s)) },
    { species: 'brachiopode', habit: 'fisso', size: [0.1, 0.22], density: 1.3, shapes: 5, bias: 2.4, chance: (s) => Math.max(bed(s, 5.6), 0.35 * M(s, 2) * (s.h < -2 ? 1 : 0)) },
    { species: 'receptaculites', habit: 'fisso', size: [0.08, 0.26], density: 0.3, shapes: 2, bias: 2.6, chance: (s) => bed(s, 2.6) },
    { species: 'epatica', habit: 'fisso', size: [0.07, 0.2], density: 6, shapes: 4, bias: 2.4, chance: (s) => (s.h < 0.5 || s.slope > 0.8 ? 0 : Math.min(1, 1.3 * M(s, 1))) },
    { species: 'flexicalymene', habit: 'striscia', size: [0.028, 0.06], density: 0.6, bias: 4.5, curls: true, chance: (s) => (s.h > -2.4 ? 0 : 0.2 + 0.7 * M(s, 1)) },
    { species: 'isotelus', habit: 'striscia', size: [0.16, 0.7], density: 0.06, bias: 3, chance: (s) => (s.h > -1.8 || M(s, 1) > 0.22 ? 0 : 1) },
    { species: 'megalograptus', habit: 'striscia', size: [0.5, 0.75], density: 0.014, bias: 3, chance: (s) => (s.h > -1.8 || s.slope > 0.7 || M(s, 1) > 0.22 ? 0 : 1) },
    { species: 'endoceras', habit: 'nuota', homes: [{ x: 6, z: -100 }, { x: -46, z: -134 }, { x: 62, z: -152 }, { x: -6, z: -196 }], members: 1, size: [4.6, 5.7], spread: [0, 0], height: [1.75, 3], speed: 0.5, range: 26, berth: 4.6, agility: 0.2, beat: 0.28, tilt: 0.1, bias: 2.4 },
    { species: 'treptoceras', habit: 'nuota', homes: [{ x: 14, z: -58 }, { x: -20, z: -90 }, { x: 34, z: -100 }, { x: 0, z: -132 }, { x: -60, z: -120 }, { x: 60, z: -176 }], members: 6, size: [0.12, 0.24], spread: [2.4, 0.7], height: [0.7, 2.2], speed: 0.34, range: 14, berth: 2.4, agility: 0.8, beat: 0.9, bias: 3.6 },
    { species: 'astraspis', habit: 'nuota', homes: [{ x: 14, z: -36 }, { x: -24, z: -42 }, { x: 56, z: -44 }, { x: -70, z: -48 }], members: 9, size: [0.13, 0.2], spread: [1.6, 0.25], height: [0.3, 0.8], speed: 0.3, range: 11, berth: 2.2, agility: 1, beat: 1.9, bias: 4 },
    { species: 'graptolite', habit: 'nuota', homes: [{ x: 12, z: -70 }, { x: -28, z: -88 }, { x: 40, z: -96 }, { x: -4, z: -118 }, { x: 10, z: -160 }, { x: -70, z: -140 }], members: 46, size: [0.025, 0.05], spread: [5, 1.5], height: [2, 4], speed: 0.05, range: 9, berth: 1.2, agility: 0.3, beat: 0.2, bias: 5 },
  ],
  particles: [
    { kind: 'drift', count: 700, box: [46, 12, 46], velocity: [1, 0.04, -0.4], turbulence: 0.4, size: [0.003, 0.008], color: [0.95, 0.92, 0.84], emissive: 0 },
    { kind: 'drift', count: 5600, box: [18, 9, 18], velocity: [0.05, -0.012, 0.07], turbulence: 0.12, size: [0.0011, 0.0044], color: [0.86, 0.86, 0.78], emissive: 0, inWater: true },
  ],
  post: {
    exposure: 0.36, adapt: 1.05, heat: 0,
    fog: { density: 0.00012, falloff: 0.0036, base: 0, g: 0.76, mist: 0.0003, sky: 1 },
    grade: { slope: [1.01, 1, 0.99], power: [1.12, 1.1, 1.09], saturation: 1.18, bloom: 0.055, vignette: 0.4 },
  },
  storm: { lightning: 0, meteors: 0 },
  audio: { wind: 0.35, windTone: 440, sea: 0.8, shore: [0, -1], lava: 0, bubbling: 0, thunder: 0, creak: 0 },
  surfaceAt: (s) => (s.h < 0.03 && s.h > -1.7 ? 'acqua' : M(s, 3) > 0.42 || s.slope > 0.62 ? 'roccia' : s.h > 0.45 && s.h < 1 ? 'ghiaia' : 'sabbia'),
  blocked: () => false,
};
