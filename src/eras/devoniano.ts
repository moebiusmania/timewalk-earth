import { MOUTH, riverX, SEA_LEVEL, WALK_RADIUS } from './layout';
import type { EraDef, Site } from './types';

const M = (s: Site, c: 0 | 1 | 2 | 3) => s.field.maskAt(s.x, s.z, c);
/** Dove si è: il bosco con il suo fiume, l'estuario, il pendio della scogliera. */
const land = (s: Site) => s.h > 0.22 && s.slope < 0.7;
const reef = (s: Site) => s.h < -3.6 && s.z < -118 && s.slope < 1.1;
/** Riva del fiume e degli stagni, dove l'acqua arriva appena alla caviglia. */
const shallows = (s: Site) => s.h < -0.02 && s.h > -0.34 && s.z > 14 && s.slope < 0.5;
/** Un punto a metà del fiume, dove l'alveo è più fondo. */
const stream = (z: number, dx = 0) => ({ x: riverX(z) + dx, z });
/** Oltre il cammino il bosco serve solo a chi guarda da lontano: basta l'orlo, sulla riva della baia. */
const edge = (s: Site) => (Math.hypot(s.x, s.z - 40) < 330 ? 1 : s.field.height(s.x * 0.9, s.z - 55) < 0 || Math.hypot(s.x, s.z) > WALK_RADIUS ? 0.9 : 0.12);

/** Dove è stato trovato il fossile, e quanti anni ha: qui le due cose cambiano insieme. */
const from = (value: string) => ({ label: 'trovato in', value }), RED_HILL = from('Red Hill, Pennsylvania'), MIGUASHA = from('Miguasha, Quebec'), GOGO = from('Gogo, Australia occidentale');
const LATE = { label: 'età', value: '≈ 365 Ma' }, EARLY = { label: 'età', value: '≈ 380 Ma' };

export const devoniano: EraDef = {
  id: 'devoniano',
  content: {
    eon: 'Devoniano', epithet: 'La prima foresta', span: '419,6 – 358,9 Ma', moment: '380 milioni di anni fa', scene: 'Tre luoghi veri in un posto inventato',
intro: 'Questo posto non è mai esistito: unisce tre luoghi veri e due momenti. Il bosco e il fiume vengono dalla Pennsylvania di 365 milioni di anni fa, l’estuario dal Canada e la scogliera dall’Australia di 380 milioni di anni fa. Camminando verso il mare torni indietro nel tempo, e alla foce te ne accorgerai. Piante e animali sono veri.',
    facts: [
      { label: 'Dove siamo', value: 'in nessun luogo', note: 'mappa inventata; ogni scheda dice dove è stato trovato il fossile' },
      { label: 'Età dei fossili', value: '≈ 384 – 363 Ma', note: 'il mare e l’estuario sono più antichi del fiume di circa 15 milioni di anni' },
      { label: 'Durata del giorno', value: '≈ 22 ore', note: 'circa 400 giorni in un anno, contati sui coralli' },
      { label: 'Luminosità del Sole', value: '97 %', note: 'rispetto a oggi' },
      { label: 'Anidride carbonica', value: '≈ 525 – 715 ppm', note: 'fra 410 e 380 Ma, stimata da licopodi fossili; oggi oltre 420' },
      { label: 'Alberi più alti', value: '≈ 20 – 30 m', note: 'Archaeopteris; qui arrivano a 23' },
      { label: 'Vertebrato più grande qui', value: '≈ 3 m', note: 'Hyneria, nel fiume' },
      { label: 'Fra il fiume e il mare', value: 'un’estinzione', note: '372 Ma: la fine delle grandi scogliere' },
    ],
    observations: [
      { title: 'Archaeopteris', place: { thing: 'archaeopteris', reach: 45 }, source: 'Beck 1960', data: [from('Pennsylvania e Quebec'), LATE, { label: 'altezza', value: 'fino a 20 – 30 m' }],
        text: 'Il primo albero che somigli a quelli di oggi: un tronco di legno vero, largo anche più di un metro. Le foglie però sembrano di felce, e al posto dei semi ci sono spore. Per decenni tronchi e fronde, trovati separati, hanno avuto due nomi diversi: nel 1960 un fossile li mostrò attaccati.' },
      { title: 'Radici che cambiano il mondo', place: { on: (h) => h.face === 'suolo' && h.h > 0.4 && M(h, 1) > 0.55, reach: 6 }, source: 'Stein et al. 2020', data: [from('Cairo, stato di New York'), { label: 'età', value: '≈ 386 Ma' }],
        text: 'Sotto i piedi c’è una novità: radici lunghe, legnose e ramificate, come quelle degli alberi di oggi. A Cairo se ne vede la pianta intera, stampata in un suolo antico. Radici così sbriciolano la roccia, trattengono l’acqua e cambiano ciò che i fiumi portano in mare.' },
      { title: 'Rhacophyton', place: { thing: 'rhacophyton', reach: 7 }, source: 'Cressler et al. 2010', data: [RED_HILL, LATE, { label: 'altezza', value: '≈ 1 – 1,5 m' }],
        text: 'Il sottobosco. Sembra una felce, ma non ha ancora vere foglie: solo rametti appiattiti, sempre più fini. Cresce in macchie fitte dove il terreno resta bagnato, sulle rive e attorno agli stagni. Le rocce di Red Hill dicono anche che bruciava spesso.' },
      { title: 'Dopo l’incendio', place: { thing: 'bruciato', reach: 30 }, source: 'Cressler et al. 2010', data: [RED_HILL, LATE, { label: 'calore del fuoco', value: '≈ 575 °C' }],
        text: 'Nelle rocce di Red Hill c’è carbone di legna. Nella stagione secca il fuoco correva nel sottobosco e lo portava via. Nello spazio rimasto libero arrivavano alcune delle prime piante con i semi. Di quelle abbiamo solo resti minuti, quindi qui non sono disegnate.' },
      { title: 'Abitanti che non puoi vedere', place: { on: (h) => h.face === 'suolo' && h.z > MOUTH && h.h > 0.25 && h.h < 1.9 && M(h, 2) > 0.45, reach: 5 }, source: 'Cressler et al. 2010', data: [RED_HILL, LATE],
        text: 'Fra queste piante vivevano scorpioni, un millepiedi e un trigonotarbide, parente dei ragni. A grandezza vera non li troveresti, quindi non ci sono. Di vertebrati che passassero la vita all’asciutto, invece, in queste rocce non c’è traccia.' },
      { title: 'Fango rosso', place: { on: (h) => h.face === 'suolo' && h.z > 16 && h.h > -0.12 && h.h < 0.3 && M(h, 2) < 0.45, reach: 9 }, source: 'Cressler et al. 2010', data: [RED_HILL, LATE, { label: 'distanza dall’equatore', value: 'meno di 20°' }],
        text: 'A ogni piena il fiume stende altro fango sulla pianura. All’aria il ferro che contiene si ossida e lo colora di rosso: oggi è il rosso delle rocce di Red Hill. Siamo ai tropici, con una stagione di piogge e una secca, e il corso d’acqua cambia letto lasciando stagni.' },
      { title: 'Hynerpeton', place: { thing: 'hynerpeton', reach: 9 }, source: 'Daeschler et al. 1994', data: [RED_HILL, { label: 'età', value: '≈ 365 – 363 Ma' }, { label: 'lunghezza stimata', value: '≈ 70 cm' }],
        text: 'Quattro zampe, ma una vita soprattutto in acqua. Il fossile da cui lo conosciamo è una spalla: robusta, con il posto per muscoli forti. Il resto del corpo qui segue Acanthostega, un parente della Groenlandia che aveva otto dita per mano. Le zampe sono nate prima di servire a camminare a terra.' },
      { title: 'Hyneria', place: { thing: 'hyneria', reach: 22 }, source: 'Cressler et al. 2010', data: [RED_HILL, LATE, { label: 'lunghezza', value: '≈ 2,5 – 3 m' }],
        text: 'Il padrone del fiume: un pesce dalle pinne carnose, con zanne dentro la bocca, lontano parente di chi ha quattro zampe. Tutto ciò che nuota qui può finirgli davanti. I resti dicono quanto era grande, ma non bastano per la forma intera: quella è presa da Eusthenopteron.' },
      { title: 'Turrisaspis', place: { thing: 'turrisaspis', reach: 7 }, source: 'Daeschler, Frumes & Mullison 2003', data: [RED_HILL, LATE],
        text: 'Uno degli animali più comuni del fiume. È un placoderma: un pesce con capo e torace chiusi in placche d’osso. Il nome vuol dire «scudo a torre», per la cresta che ha sul dorso. La bocca guarda in basso, forse per frugare nel fango. Conosciamo solo la corazza: lunghezza e coda sono ipotesi.' },
      { title: 'Qui passa un’estinzione', place: { x: riverX(MOUTH), z: MOUTH, r: 14, up: 2.4, reach: 46 }, source: 'Smart et al. 2023', data: [{ label: 'età', value: '≈ 372 Ma' }],
        text: 'Fra questo fiume e quel mare, 372 milioni di anni fa, l’acqua perse ossigeno e molte specie marine sparirono. Un’ipotesi porta a terra: le radici dei nuovi boschi liberavano nutrienti, i fiumi li portavano a valle, le alghe crescevano e marcendo soffocavano il mare. Sulle cause si discute ancora.' },
      { title: 'Dolce o salata?', place: { on: (h) => h.face === 'mare' && h.z < -4 && h.z > -104 && h.h < -0.4, reach: 90 }, source: 'Cloutier 2013', data: [MIGUASHA, EARLY],
        text: 'Sulle rocce di Miguasha si è discusso a lungo: un lago, una laguna, il mare? Gli studi più recenti fanno pensare a un estuario, dove l’acqua del fiume si mescola a quella salata. Il fango ha sepolto in fretta chi ci viveva: ne sono usciti più di 18.000 pesci, di venti specie.' },
      { title: 'Elpistostege', place: { thing: 'elpistostege', reach: 14 }, source: 'Cloutier et al. 2020', data: [MIGUASHA, EARLY, { label: 'lunghezza', value: '1,57 m' }],
        text: 'Un pesce con le dita nascoste nella pinna. Nel 2020 la tomografia di un esemplare intero ha mostrato ossa di braccio, polso e dita, ancora chiuse fra i raggi della pinna. Sono le dita più antiche conosciute. Forse gli servivano a puntellarsi sul fondo, dove l’acqua è bassa.' },
      { title: 'Bothriolepis', place: { thing: 'bothriolepis', reach: 8 }, source: 'Béchard et al. 2014', data: [MIGUASHA, EARLY, { label: 'lunghezza media', value: '≈ 44 cm' }],
        text: 'Una scatola d’osso con la coda libera. Ai lati ha due braccia corazzate, con una giuntura alla spalla e una poco oltre la metà, un po’ come le zampe di un granchio. A che cosa servissero non è chiaro. È uno dei pesci più diffusi del Devoniano: lo si trova in quasi tutti i continenti.' },
      { title: 'Eusthenopteron', place: { thing: 'eusthenopteron', reach: 12 }, source: 'Cloutier 2013', data: [MIGUASHA, EARLY, { label: 'lunghezza stimata', value: 'fino a ≈ 1,5 m' }],
        text: 'Nella pinna davanti ha un osso solo, poi due, poi tanti piccoli: lo stesso ordine del tuo braccio. A lungo lo si è disegnato mentre si trascinava a riva, ma era un cacciatore che viveva in acqua. Quello schema di ossa è nato per nuotare, e solo dopo è servito a camminare.' },
      { title: 'Scaumenacia', place: { thing: 'scaumenacia', reach: 9 }, source: 'Boirot, Challands & Cloutier 2022', data: [MIGUASHA, EARLY, { label: 'esemplari raccolti', value: 'più di 3.000' }],
        text: 'Un dipnoo, cioè un pesce polmonato: i suoi parenti vivono ancora in Australia, Africa e Sud America. La seconda pinna sul dorso è così lunga da arrivare quasi alla coda. Di questa specie si conoscono larve, giovani e adulti: un’intera vita, in pietra.' },
      { title: 'Oltre il fango, un altro continente', place: { on: (h) => (h.face === 'mare' || h.face === 'specchio') && h.z < -134, reach: 400 }, source: 'Long & Trinajstic 2010', data: [GOGO, EARLY],
        text: 'L’acqua si è schiarita, e hai cambiato continente: questi animali vengono da Gogo, in Australia, dove correva una scogliera lunga centinaia di chilometri. I pesci morti cadevano in un fondale calmo e quasi senza ossigeno. Alcuni si sono conservati in tre dimensioni, muscoli compresi.' },
      { title: 'Spugne di pietra', place: { thing: 'stromatoporoide', reach: 14 }, source: 'Wood 2000', data: [from('scogliere del Canning, Australia occidentale'), EARLY, { label: 'vita di un esemplare', value: 'forse fino a 500 anni' }],
        text: 'Non sono massi: sono stromatoporoidi, spugne con uno scheletro massiccio di calcare, cresciuto strato su strato. Insieme ai coralli hanno costruito scogliere fra le più estese di sempre. Dopo l’estinzione di 372 milioni di anni fa non ne faranno più di così grandi.' },
      { title: 'Coralli', place: { thing: 'favo', reach: 7 }, source: 'Copper 2002', data: [{ label: 'gruppo', value: 'coralli tabulati' }],
        text: 'Cupole a cellette, una per polipo: gli stessi costruttori che hai incontrato nel Siluriano. Accanto ci sono i coralli solitari, a forma di corno. Nel Devoniano medio le scogliere arrivano alla massima estensione; per rivederne di simili bisognerà aspettare l’era dei dinosauri.' },
      { title: 'Materpiscis', place: { thing: 'materpiscis', reach: 8 }, source: 'Long et al. 2008', data: [GOGO, EARLY, { label: 'lunghezza', value: '≈ 28 cm' }],
        text: 'Il nome vuol dire «madre pesce». L’unico esemplare descritto aveva un piccolo dentro di sé, con il cordone ombelicale diventato pietra: quando fu trovato era la prova più antica di un vertebrato che partorisce. In bocca ha piastre per schiacciare gusci; la pelle è senza squame.' },
      { title: 'Un parto', place: { thing: 'parto', reach: 9 }, source: 'Long et al. 2008', data: [GOGO, EARLY, { label: 'il piccolo', value: '≈ 25 % della madre' }],
        text: 'Una scena ricostruita dal fossile: nessuna roccia l’ha fermata in questo istante. Il piccolo è uno solo, già grande un quarto della madre, e ancora legato al cordone. Pochi figli, ma pronti a cavarsela: molti squali di oggi fanno la stessa scelta.' },
      { title: 'Eastmanosteus', place: { thing: 'eastmanosteus', reach: 20 }, source: 'Dennis-Bryan 1987', data: [GOGO, EARLY, { label: 'lunghezza', value: '≈ 1,5 m' }],
        text: 'Il grande predatore della scogliera. Al posto dei denti ha lame d’osso, che si affilano chiudendosi l’una sull’altra. Capo e torace sono corazzati, il resto è libero di nuotare. È parente di Dunkleosteus, il placoderma più famoso. Nessun placoderma vedrà il periodo dopo questo.' },
      { title: 'Gogonasus', place: { thing: 'gogonasus', reach: 8 }, source: 'Long et al. 2006', data: [GOGO, EARLY, { label: 'lunghezza', value: '≈ 30 – 40 cm' }],
        text: 'In cima al capo, dietro gli occhi, ha due aperture larghe: forse da lì prendeva aria. Anche le ossa della pinna ricordano quelle dei primi animali a quattro zampe, eppure è un pesce di scogliera. Nel tuo corpo quel passaggio c’è ancora: è diventato la cavità dell’orecchio medio.' },
      { title: 'Tornoceras', place: { thing: 'tornoceras', reach: 8 }, source: 'Glenister 1958', data: [GOGO, EARLY],
        text: 'Un ammonoide: un parente di seppie e calamari dentro una conchiglia a spirale divisa in camere. È un gruppo nuovo, nato nel Devoniano. Le sue specie cambiano così in fretta che ogni strato di roccia ha le proprie: i geologi le usano come un calendario, anche qui a Gogo.' },
      { title: 'Un’aria quasi familiare', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.8 }, source: 'Dahl et al. 2022', data: [{ label: 'anidride carbonica', value: '≈ 525 – 715 ppm' }, { label: 'età', value: '410 – 380 Ma' }],
        text: 'Si pensava che l’aria di allora fosse piena di anidride carbonica e che i boschi l’avessero tolta. Uno studio su licopodi fossili dice altro: già prima degli alberi era meno del doppio di oggi. Forse a cambiare l’aria erano state piante più antiche e basse, come quelle del Siluriano.' },
      { title: 'Un anno di quattrocento giorni', place: { sky: [-72, 24], r: 0.6 }, source: 'Wells 1963', data: [{ label: 'giorni in un anno', value: '≈ 400' }, { label: 'durata del giorno', value: '≈ 22 ore' }],
        text: 'Nel 1963 John Wells contò le righe sottili sui coralli del Devoniano, una per ogni giorno: circa quattrocento all’anno. Il giorno durava quindi due ore di meno. A frenare la Terra è soprattutto la Luna, con le maree, e intanto si allontana. Quanto distasse allora non lo sappiamo con precisione.' },
    ],
    tour: ['Archaeopteris', 'Radici che cambiano il mondo', 'Rhacophyton', 'Abitanti che non puoi vedere', 'Dopo l’incendio', 'Fango rosso', 'Hynerpeton', 'Turrisaspis', 'Hyneria', 'Qui passa un’estinzione', 'Dolce o salata?', 'Bothriolepis', 'Elpistostege', 'Scaumenacia', 'Eusthenopteron', 'Oltre il fango, un altro continente', 'Un parto', 'Materpiscis', 'Tornoceras', 'Spugne di pietra', 'Coralli', 'Gogonasus', 'Eastmanosteus'],
    licence: 'Il luogo è inventato. Mette in fila Red Hill in Pennsylvania, Miguasha in Quebec e la scogliera di Gogo in Australia, che erano lontani fra loro e hanno età diverse: fra il fiume e il mare passano circa 15 milioni di anni e un’estinzione. L’effetto alla foce serve a farlo sentire, non è un fenomeno reale. Colori e parti molli sono ipotesi. Di Hynerpeton si conosce la spalla e di Turrisaspis la corazza: il resto viene dai parenti, e così la forma di Hyneria. La taglia di Turrisaspis e quella di Scaumenacia adulta sono scelte nostre. Chi è noto solo da una mandibola, come Densignathus, o misura pochi centimetri, come Limnomis, non è mostrato. La scogliera vera scendeva in acque più profonde, l’acqua del fiume era forse più torbida e gli animali sono più fitti del normale.',
    sources: ['Beck 1960, Science 131', 'Stein et al. 2020, Current Biology 30', 'Cressler et al. 2010, Geological Society Special Publications 339', 'Daeschler et al. 1994, Science 265', 'Coates & Clack 1990, Nature 347', 'Daeschler, Frumes & Mullison 2003, Records of the Australian Museum 55', 'Smart et al. 2023, Communications Earth & Environment 4', 'Cloutier 2013, Geoscience Canada 40', 'Cloutier et al. 2020, Nature 579', 'Béchard et al. 2014, Palaeontologia Electronica 17', 'Boirot, Challands & Cloutier 2022, Acta Palaeontologica Polonica 67', 'Long & Trinajstic 2010, Annual Review of Earth and Planetary Sciences 38', 'Long et al. 2008, Nature 453', 'Long et al. 2006, Nature 444', 'Dennis-Bryan 1987, Zoological Journal of the Linnean Society 90', 'Glenister 1958, Journal of Paleontology 32', 'Wood 2000, Palaeontology 43', 'Copper 2002, SEPM Special Publication 72', 'Chen et al. 2021, Earth-Science Reviews 222', 'Dahl et al. 2022, Nature Communications 13', 'Wells 1963, Nature 197', 'Gough 1981, Solar Physics 74', 'Scotese & Wright 2018, PALEOMAP PaleoDEMs'],
  },
  sky: {
    sun: { az: 38, el: 41, radius: 0.27, irradiance: 19.5, tint: [1, 0.978, 0.93] },
    moon: { az: -72, el: 24, radius: 0.266, maria: 1, glow: 0, brightness: 7 },
    atmosphere: { rayleigh: [0.0058, 0.0135, 0.0331], rayleighH: 8, mie: [0.0085, 0.0079, 0.0068], mieAbs: [0.0003, 0.0006, 0.001], mieH: 1.4, g: 0.78, ozone: [0.0006, 0.0018, 0.00008] },
    clouds: { base: 1.1, top: 3.8, coverage: 0.26, density: 1.1, scale: 1.4, cirrus: 0.12, tint: [1, 1, 1], hole: 0, glow: [0, 0, 0], fade: 0.03 },
    groundAlbedo: [0.08, 0.09, 0.045], stars: 0, halo: 0, wind: 0.008,
  },
  layers: ['sabbia', 'sottobosco', 'arenaria', 'tappeto'],
  emissive: [],
  layer: {
    scale: [2.2, 2.1, 5.5, 2.3], disp: [0.03, 0.09, 0.5, 0.05], rough: [1, 1, 1, 1], normal: [1, 1.3, 1.2, 1.1],
    tint: [[2.0, 3.1, 6.4], [1, 1, 1], [2.1, 3.4, 6.5], [0.62, 0.7, 0.62]],
  },
  lavaColor: [0, 0, 0],
  glsl: {
    weights: /* glsl */ `
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ // Sul fondo sabbia e fango, nel bosco rametti e lettiera, roccia sulle scogliere e dove la riva è ripida.
  float ns=vnoise(p*.23)-.5, land=smoothstep(.1,.35,h), rk=max(smoothstep(.62,.45,n.y+ns*.1),smoothstep(.38,.7,mk.a+ns*.4+(vnoise(p*1.4)-.5)*.3)*(1.-land)*smoothstep(-2.6,-3.8,h));
  float lt=smoothstep(.16,.55,max(mk.g,.45*mk.b)+(fbm(p*.9)-.5)*.5)*land; float top=smoothstep(.62,.8,n.y)*(1.-land); vec4 w=mix(vec4(1.-lt,lt,0.,0.),vec4(0.,0.,1.-top,top),rk);
  return mix(w,vec4(0.,0.,0.,1.),smoothstep(.25,.9,mk.b*mix(1.,.8,land)+(fbm(p*1.3)-.5)*.7)*(1.-rk*.6)*(1.-lt*.6)); }`,
    surface: /* glsl */ `
float ripple(vec2 p, float w){ float x=p.y/w+.9*fbm(p*.42)*1.6+.35*vnoise(p*1.7), f=fract(x); return smoothstep(0.,.62,f)*smoothstep(1.,.62,f); }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float y=p0.y, land=smoothstep(.02,.3,y), sub=smoothstep(0.,-.25,y), out_=smoothstep(-78.,-130.,p.y), flat_=b.w*out_*smoothstep(.3,.6,mk.a), rk=b.z+flat_, soft=b.x+b.w*.6, wood=mk.g*land, near=smoothstep(26.,7.,dist);
  // Fango rosso del fiume, limo grigio nell'estuario, sabbia di gusci sulla scogliera: tre rocce diverse, tre colori.
  float l0=lum(s.alb), n0=fbm(p*.12); vec3 red=mix(vec3(.44,.205,.125),vec3(.34,.185,.125),n0), grey=mix(vec3(.5,.45,.34),vec3(.4,.38,.31),n0), pale=vec3(1.04,.98,.82);
  vec3 soil=mix(mix(grey,red,smoothstep(-26.,18.,p.y+30.*(n0-.5))),pale,out_); s.alb=mix(s.alb,l0*soil,.92*(1.-b.y));
  if(b.y>0.){ float l1=lum(t[1].alb), g=smoothstep(.42,.7,fbm(p*.5+9.)+.3*mk.b); vec3 dead=mix(vec3(1.1,.66,.38),vec3(.86,.6,.42),fbm(p*.8+4.)); s.alb=mix(s.alb,mix(l1*dead*1.05,t[1].alb*vec3(.85,.9,.6),g*.8)*.82,b.y*.96); }
  if(rk>0.){ float h0=b.z>flat_?t[2].h:t[3].h, c1=vnoise(p*1.1+7.), v=y+.02*p.x+.8*fbm(p*.03), bd=vnoise(vec2(v*4.1,2.)); vec3 bankc=mix(vec3(.72,.4,.26),vec3(1.,.62,.42),bd)*(.6+.7*h0), lime=mix(vec3(.62,.6,.5),vec3(1.05,1.,.85),bd)*(.6+.7*h0); s.alb*=mix(vec3(1),mix(bankc,lime,out_),rk*.95);
    float f1=fbm(p*1.3+y), f2=vnoise(p*9.)*.6+vnoise(p*23.)*.4, fe=smoothstep(.34,.6,f1*.75+.3*f2)*out_; vec3 cr=mix(mix(vec3(.12,.115,.055),vec3(.2,.165,.1),f2),vec3(.2,.085,.075),smoothstep(.5,.66,c1*.6+f2*.45)); s.alb=mix(s.alb,cr*(.5+1.*h0),fe*rk*.78); }
  // Dove è passato il fuoco: carbone, cenere chiara a chiazze.
  float fire=smoothstep(.25,.7,mk.a+(fbm(p*.7)-.5)*.6)*land; if(fire>0.){ float a=smoothstep(.5,.72,fbm(p*1.1+31.)); s.alb=mix(s.alb,mix(vec3(.02,.018,.017),vec3(.1,.094,.088),a*.45)*(.5+1.1*t[1].h*b.y+.5*(1.-b.y)),fire*.93); s.rough=mix(s.rough,.85,fire); }
  // Crosta verde di epatiche e muschi dove l'ombra è umida; molto lontano il bosco si legge solo come colore.
  float k1=fbm(p*1.7+3.), k3=vnoise(p*31.), g=smoothstep(.5,.78,mk.b*.7+(k1-.5)*.9+.2*wood)*land*(1.-fire)*smoothstep(.5,.8,s.gn.y); if(g>0.){ vec3 gc=mix(vec3(.034,.062,.013),vec3(.075,.1,.022),k1)*mix(1.,.6+.65*k3,smoothstep(11.,2.5,dist)); s.alb=mix(s.alb,gc,g*.8); s.sss+=vec3(.03,.05,.012)*g; }
  float far=smoothstep(240.,620.,dist)*land*smoothstep(.45,.8,s.gn.y); if(far>0.){ float c=vnoise(p*.11)*.6+vnoise(p*.31)*.4; s.alb=mix(s.alb,mix(vec3(.022,.036,.012),vec3(.055,.078,.022),c),far*.94); s.rough=mix(s.rough,1.,far); s.n=normalize(s.n+far*.5*vec3(vnoise(p*.11+3.)-.5,0.,vnoise(p*.11+8.)-.5)); }
  // Sotto gli alberi si vede meno cielo.
  skyV*=mix(1.,.5,wood*(1.-far)); s.ao*=mix(1.,.85,wood);
  float bare=land*(1.-g)*soft*(1.-b.y)*smoothstep(16.,4.,dist)*smoothstep(1.2,.6,y); if(bare>.01){ vec3 v=voro(wobble(p*2.1),0.); float cr=smoothstep(.055,.0,v.x)*smoothstep(.4,.6,fbm(p*.35+5.)); s.alb*=1.-.55*cr*bare; s.ao*=1.-.4*cr*bare; }
  float rp=near*soft*sub*(1.-.7*b.w)*(1.-.6*mk.g);
  if(rp>.01){ float e=.012, wv=mix(.09,.17,smoothstep(-2.,-6.,y)), r0=ripple(p,wv); vec2 gr=vec2(ripple(p+vec2(e,0),wv)-r0,ripple(p+vec2(0,e),wv)-r0)/e; float a=.017*rp*smoothstep(.2,.55,vnoise(p*.17+3.)); s.n=normalize(s.n-vec3(gr.x,0.,gr.y)*a); s.ao*=mix(1.,.76+.24*r0,rp); s.alb*=mix(1.,.88+.2*r0,rp*.8); }
  if(b.w>flat_){ float k=fbm(p*.7+3.); vec3 film=mix(vec3(.12,.1,.055),vec3(.17,.12,.07),smoothstep(.35,.65,k)); s.alb=mix(s.alb,film*(.45+1.1*t[3].h),(b.w-flat_)*.75*max(sub,.5*land)); }
  if(out_>.3&&dist<13.){ // Sulla scogliera: tritume di gusci, coralli e spugne.
    for(int i=0;i<2;i++){ float k0=i==0?58.:112.; vec2 q=p*k0+float(i)*31.,c=floor(q),h=hash22(c),k=hash22(c+71.),o=fract(q)-.5-(h-.5)*.4; float a=k.x*6.283; vec2 u=vec2(cos(a)*o.x+sin(a)*o.y,(cos(a)*o.y-sin(a)*o.x)*(1.4+2.2*k.y)); float r=length(u), sh=step(i==0?.72:.6,h.x)*smoothstep(.36,.26,r+.1*(vnoise(q*5.)-.5)); vec3 cc=mix(vec3(.5,.45,.35),vec3(.3,.22,.16),step(.45,h.y)); s.alb=mix(s.alb,cc*(.7+.5*h.y),sh*out_*(soft+.5*b.z)*smoothstep(13.,3.,dist)*.85*smoothstep(.25,.6,vnoise(p*.9)+.5*mk.g)); } }
  float tide=.2+(fbm(p*.22)-.5)*.2, wet=smoothstep(tide+.24,tide-.1,y); s.alb*=mix(1.,.58,wet*(1.-g*.5)); s.rough=mix(s.rough,.3,wet*.8*(1.-g)); s.f0=mix(s.f0,.026,wet*(1.-g)); s.n=normalize(mix(s.n,s.gn,wet*(1.-sub)*.35)); s.ao=mix(s.ao,1.,sub*.4); s.rough=mix(s.rough,.95,sub); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan), y=vW.y, sub=smoothstep(-.05,-.5,y), wet=smoothstep(.35,.02,y+(vnoise(vW.xz*2.1)-.5)*.2), out_=smoothstep(-78.,-130.,vW.z);
  vec3 c=mix(mix(vec3(.3,.19,.13),vec3(.22,.17,.14),step(.6,vVar.y)),mix(vec3(.42,.395,.32),vec3(.3,.285,.245),step(.6,vVar.y)),out_)*(.35+.8*l)*(.6+.85*dA.a); c*=mix(.8,1.12,vnoise(vec2(y*9.+vnoise(vW.xz)*2.,vVar.y*9.)));
  float n1=fbm(vW.xz*2.3+y*1.7), fe=smoothstep(.25,.7,s.n.y*.5+n1*.7+(dA.a-.5)*.4)*sub, c1=vnoise(vW.xz*2.6+vW.y*2.+vVar.y*50.); c=mix(c,mix(vec3(.13,.115,.05),vec3(.2,.13,.06),n1)*(.4+1.2*dA.a),fe*.8); c=mix(c,vec3(.25,.08,.075)*(.5+.9*dA.a),smoothstep(.55,.7,c1)*out_*.8);
  c=mix(c,vec3(.05,.08,.02)*(.4+1.1*dA.a),smoothstep(.36,.66,n1+.3*s.n.y)*(1.-sub)*(.5+.5*mk.g)); s.alb=c*mix(1.,.6,wet); s.rough=mix(.85,.28,wet*(1.-sub)); if(sub<.5) s.ao*=mix(1.,.7,mk.g);
  s.alb=mix(s.alb,mix(vec3(.13,.07,.04),mix(vec3(.13,.115,.08),vec3(.3,.28,.22),out_),sub)*(.5+.7*dA.a),smoothstep(.1,0.,above+(vnoise(vW.xz*6.)-.5)*.08)*.6); }`,
  },
  rocks: {
    models: ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_05', 'namaqualand_boulder_06', 'rock_07', 'boulder_01'],
    count: 5000, size: [0.16, 1.9], power: 4.2, sink: 0.44, tilt: 0.16,
    chance: (s) => (s.slope > 1.2 ? 0 : reef(s) ? 0.02 + 0.5 * M(s, 3) : s.h > 0.2 ? 0.006 : 0),
    pebbles: { models: ['namaqualand_boulder_05', 'namaqualand_boulder_03'], density: 0.8, size: [0.015, 0.09], chance: (s) => (reef(s) ? 0.06 + 0.5 * M(s, 3) : s.h < 0.15 ? 0.02 : 0.02) },
  },
  crossings: [{
    line: () => MOUTH, ages: [365, 380],
    back: { title: 'Indietro di quindici milioni di anni', text: 'Alle tue spalle il fiume scorre 365 milioni di anni fa. Il mare che hai davanti è di 380 milioni di anni fa. In mezzo c’è una delle grandi estinzioni della storia, 372 milioni di anni fa: chi nuota da questa parte non l’ha ancora incontrata.' },
    forth: { title: 'Avanti, oltre l’estinzione', text: 'Risalendo il fiume torni a 365 milioni di anni fa. Hai scavalcato l’estinzione di 372 milioni di anni fa: le scogliere di spugne e coralli sono crollate, e i pesci corazzati di questo fiume sono fra gli ultimi.' },
  }],
  // Alberi a grandezza vera; il fusto ferma chi cammina, la chioma fa ombra.
  stands: [
    { species: 'archaeopteris', count: 16000, size: [11, 23], shapes: 4, gap: 4.6, bias: 0.3, solid: { r: 0.027, top: 1 }, chance: (s) => (land(s) && s.h > 0.45 ? M(s, 1) * 0.9 * edge(s) : 0) },
    { species: 'archaeopteris', count: 2600, size: [2.2, 6], shapes: 2, gap: 2.6, bias: 0.5, solid: { r: 0.03, top: 1 }, chance: (s) => (land(s) && s.h > 0.4 ? 0.5 * (1 - M(s, 3)) * (1 - 0.6 * M(s, 1)) * edge(s) : 0) },
    // Fuori dal fiume si è già 380 milioni di anni fa: lì, come a Miguasha, restano gli alberi ma non questo sottobosco.
    { species: 'rhacophyton', count: 90000, size: [0.6, 1.5], shapes: 4, gap: 0.7, bias: 0.5, within: { x: 0, z: 96, r: 210 }, chance: (s) => (land(s) && s.z > MOUTH && s.h < 1.9 ? Math.min(1, Math.max(1.3 * M(s, 2), s.h < 0.85 ? 0.42 : 0.07)) * (1 - M(s, 3)) : 0) },
    { species: 'bruciato', count: 5000, size: [2, 11], shapes: 4, gap: 3.4, bias: 0.8, solid: { r: 0.055, top: 0.9 }, chance: (s) => (land(s) ? M(s, 3) * 0.9 : 0) },
    { species: 'tronco', count: 2600, size: [2.6, 6.5], shapes: 3, gap: 5, bias: 0.8, align: 0.9, chance: (s) => (land(s) ? 0.1 + 0.25 * M(s, 3) : s.h < -0.3 && s.z > -100 && s.slope < 0.4 ? 0.07 : 0) },
    { species: 'stromatoporoide', count: 60000, size: [0.3, 1.7], shapes: 6, gap: 0.85, bias: 0.9, align: 0.6, solid: { r: 0.42, top: 0.3 }, within: { x: 0, z: -215, r: 165 }, chance: (s) => (reef(s) ? 0.03 + 0.9 * M(s, 3) : 0) },
  ],
  sea: { level: SEA_LEVEL, wind: 0.42, height: 0.4, surf: 0.14, swash: 0.01, absorb: [0.125, 0.046, 0.044], scatter: [0.0065, 0.031, 0.036], dive: { caustics: 1.05, exposure: 1.75 },
    murk: { from: -14, to: -132, absorb: [0.27, 0.32, 0.5], scatter: [0.05, 0.042, 0.0235] } },
  life: [
    { species: 'fronda', habit: 'fisso', size: [0.35, 0.95], density: 1.1, shapes: 3, bias: 1.6, chance: (s) => (land(s) ? 0.85 * M(s, 1) + 0.03 : 0) },
    { species: 'epatica', habit: 'fisso', size: [0.06, 0.17], density: 5, shapes: 4, bias: 2, chance: (s) => (land(s) && s.h < 3 ? Math.min(1, 0.8 * M(s, 2) + 0.04) : 0) },
    { species: 'alga', habit: 'fisso', size: [0.07, 0.2], density: 1.6, shapes: 4, bias: 2.4, chance: (s) => (s.h < -0.7 && s.z < 0 && s.z > -130 ? 0.03 + 0.8 * M(s, 2) : 0) },
    { species: 'favo', habit: 'fisso', size: [0.14, 0.55], density: 2.2, shapes: 4, bias: 1.8, chance: (s) => (reef(s) ? 0.03 + 0.9 * M(s, 3) : 0) },
    { species: 'corno', habit: 'fisso', size: [0.05, 0.15], density: 2.6, shapes: 3, bias: 2.6, chance: (s) => (reef(s) ? 0.05 + 0.6 * M(s, 3) : 0) },
    { species: 'brachiopode', habit: 'fisso', size: [0.08, 0.17], density: 1, shapes: 5, bias: 2.4, chance: (s) => (reef(s) ? 0.1 + 0.4 * M(s, 3) : 0) },
    { species: 'crinoide', habit: 'fisso', size: [0.3, 0.75], density: 0.9, shapes: 4, bias: 2.2, chance: (s) => (reef(s) ? 0.03 + 0.5 * M(s, 3) : 0) },
    { species: 'hynerpeton', habit: 'striscia', size: [0.6, 0.72], density: 0.06, bias: 2.4, chance: (s) => (shallows(s) ? (s.h > -0.25 ? 1 : 0.25) : 0) },
    { species: 'hyneria', habit: 'nuota', homes: [stream(112), stream(66), stream(34)], members: 1, size: [2.4, 3], spread: [0, 0], height: [0.75, 1.3], speed: 0.55, range: 16, berth: 3, agility: 0.5, beat: 0.42, tilt: 0.12, bias: 2 },
    { species: 'turrisaspis', habit: 'nuota', homes: [stream(120, 2), stream(96, -2), stream(74, 2), stream(50), stream(26, 3)], members: 5, size: [0.15, 0.24], spread: [1.6, 0.08], height: [0.22, 0.45], speed: 0.16, range: 8, berth: 1.5, agility: 0.7, beat: 1.2, bias: 3.4 },
    { species: 'elpistostege', habit: 'nuota', homes: [{ x: 4, z: -26 }, { x: -24, z: -44 }, { x: 28, z: -52 }, { x: -4, z: -72 }], members: 1, size: [1.4, 1.57], spread: [0, 0], height: [0.32, 0.6], speed: 0.3, range: 13, berth: 2.4, agility: 0.5, beat: 0.5, tilt: 0.12, bias: 2.2 },
    { species: 'bothriolepis', habit: 'nuota', homes: [{ x: 10, z: -22 }, { x: -12, z: -36 }, { x: 18, z: -44 }, { x: -34, z: -56 }, { x: 38, z: -64 }, { x: 4, z: -84 }], members: 6, size: [0.26, 0.5], spread: [2, 0.05], height: [0.16, 0.3], speed: 0.14, range: 8, berth: 1.5, agility: 0.6, beat: 0.9, bias: 2.8 },
    { species: 'eusthenopteron', habit: 'nuota', homes: [{ x: 0, z: -34 }, { x: -30, z: -66 }, { x: 32, z: -80 }, { x: 8, z: -100 }], members: 3, size: [0.45, 0.95], spread: [2.2, 0.25], height: [0.6, 1.1], speed: 0.5, range: 14, berth: 2.2, agility: 0.8, beat: 1, bias: 2.6 },
    { species: 'scaumenacia', habit: 'nuota', homes: [{ x: 14, z: -32 }, { x: -20, z: -54 }, { x: 22, z: -70 }, { x: -10, z: -92 }], members: 4, size: [0.3, 0.42], spread: [1.8, 0.2], height: [0.45, 0.9], speed: 0.3, range: 11, berth: 1.8, agility: 0.8, beat: 1.2, bias: 2.8 },
    { species: 'parto', habit: 'nuota', homes: [{ x: 5, z: -152 }], members: 1, size: [0.28, 0.28], spread: [0, 0], height: [0.7, 1.1], speed: 0.1, range: 4, berth: 1.3, agility: 0.5, beat: 1.1, bias: 3.6 },
    { species: 'materpiscis', habit: 'nuota', homes: [{ x: 8, z: -158 }, { x: -20, z: -172 }, { x: 30, z: -184 }, { x: -6, z: -204 }, { x: 16, z: -226 }], members: 3, size: [0.2, 0.28], spread: [1.5, 0.2], height: [0.5, 1], speed: 0.2, range: 9, berth: 1.6, agility: 0.8, beat: 1.4, bias: 3.4 },
    { species: 'eastmanosteus', habit: 'nuota', homes: [{ x: 0, z: -186 }, { x: -44, z: -210 }, { x: 46, z: -214 }], members: 1, size: [1.35, 1.5], spread: [0, 0], height: [1.2, 2.6], speed: 0.6, range: 26, berth: 2.8, agility: 0.5, beat: 0.7, tilt: 0.2, bias: 2.2 },
    { species: 'gogonasus', habit: 'nuota', homes: [{ x: -8, z: -160 }, { x: 24, z: -172 }, { x: -30, z: -190 }, { x: 6, z: -214 }], members: 4, size: [0.3, 0.4], spread: [1.9, 0.3], height: [0.8, 1.7], speed: 0.42, range: 13, berth: 2, agility: 0.9, beat: 1.3, bias: 3 },
    { species: 'tornoceras', habit: 'nuota', homes: [{ x: 12, z: -146 }, { x: -14, z: -166 }, { x: 34, z: -180 }, { x: -2, z: -196 }, { x: -36, z: -224 }], members: 7, size: [0.07, 0.12], spread: [2.2, 0.6], height: [1, 2.2], speed: 0.09, range: 7, berth: 1.4, agility: 0.5, beat: 0.5, bias: 4 },
  ],
  particles: [
    { kind: 'drift', count: 1100, box: [40, 14, 40], velocity: [0.35, 0.02, -0.15], turbulence: 0.5, size: [0.003, 0.009], color: [0.95, 0.9, 0.75], emissive: 0 },
    { kind: 'drift', count: 5600, box: [18, 9, 18], velocity: [0.05, -0.012, 0.07], turbulence: 0.12, size: [0.0011, 0.0044], color: [0.86, 0.84, 0.74], emissive: 0, inWater: true },
  ],
  post: {
    exposure: 0.42, adapt: 1.15, heat: 0,
    fog: { density: 0.0003, falloff: 0.006, base: 0, g: 0.76, mist: 0.0011, sky: 1 },
    grade: { slope: [1.012, 1, 0.98], power: [1.12, 1.1, 1.1], saturation: 1.12, bloom: 0.06, vignette: 0.42 },
  },
  storm: { lightning: 0, meteors: 0 },
  audio: { wind: 0.42, windTone: 520, sea: 0.28, shore: [0, -1], lava: 0, bubbling: 0, thunder: 0, creak: 0 },
  surfaceAt: (s) => (s.h < 0.03 && s.h > -1.7 ? 'acqua' : s.slope > 0.62 || (reef(s) && M(s, 3) > 0.42) ? 'roccia' : 'sabbia'),
  blocked: () => false,
};
