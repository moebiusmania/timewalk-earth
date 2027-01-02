import { BEAT } from '../engine/life/permiano';
import { FORD_GLSL, fordZ, fromFord, LAST_POOL, LAST_WOOD, MEADOW, RED_PONDS, SEA_LEVEL } from './layout';
import type { EraDef, Site } from './types';

const M = (s: Site, c: 0 | 1 | 2 | 3) => s.field.maskAt(s.x, s.z, c);
const land = (s: Site) => s.h > 0.2 && s.slope < 0.7;
/** Da che parte del fiume si è, seguendone le anse: di qua il Texas, di là il Karoo, e oltre la seconda soglia il Karoo un milione di anni dopo. */
const texas = (p: { x: number; z: number }) => fromFord(p.x, p.z) > 0, karoo = (p: { x: number; z: number }) => !texas(p) && p.z > LAST_WOOD, after = (z: number) => z < LAST_WOOD - 4;
/** Oltre il cammino gli alberi servono solo a chi guarda da lontano. */
const edge = (s: Site) => (Math.hypot(s.x, s.z) < 300 ? 1 : 0.3);
/** Il letto asciutto, oltre la soglia. */
const bed = (s: Site) => after(s.z) && M(s, 3) > 0.45;
const at = (...l: [number, number][]) => l.map(([x, z]) => ({ x, z }));

/** Dove è stato trovato il fossile, e quanti anni ha: qui le due cose cambiano insieme. */
const from = (value: string) => ({ label: 'trovato in', value }), TEXAS = from('Texas, Stati Uniti'), KAROO = from('Karoo, Sudafrica');
const age = (value: string) => ({ label: 'età', value }), RED = age('≈ 275 Ma'), GREEN = age('≈ 255 – 253 Ma'), LAST = age('≈ 252 Ma');

export const permiano: EraDef = {
  id: 'permiano',
  content: {
    eon: 'Permiano', epithet: 'Prima e dopo la grande estinzione', span: '298,9 – 251,9 Ma', moment: '255 milioni di anni fa', scene: 'Due luoghi veri in un posto inventato',
    intro: 'Questo posto non è mai esistito: mette in fila due luoghi veri. La pianura rossa viene dal Texas di circa 275 milioni di anni fa, i boschi oltre il fiume dal Karoo, in Sudafrica, di 253. Più avanti è ancora il Karoo, un milione di anni dopo, quando la più grande estinzione conosciuta ha svuotato tutto. Camminando avanti vai avanti nel tempo.',
    facts: [
      { label: 'Dove siamo', value: 'in nessun luogo', note: 'mappa inventata; ogni scheda dice dove è stato trovato il fossile' },
      { label: 'Età dei fossili', value: '≈ 275 – 252 Ma', note: 'dalla partenza al letto asciutto passano circa 23 milioni di anni' },
      { label: 'Durata del giorno', value: '≈ 22 ore', note: 'dai cicli del clima nelle rocce cinesi; i coralli del Carbonifero ne danno 22 e mezza' },
      { label: 'Luminosità del Sole', value: '98 %', note: 'rispetto a oggi' },
      { label: 'Ossigeno nell’aria', value: 'più del 26 %', note: 'stima dal carbone di legna; cala di colpo verso l’estinzione. Oggi 21 %' },
      { label: 'Anidride carbonica', value: '≈ 430 ppm', note: 'prima dell’estinzione; poi circa sei volte tanto. Oggi oltre 420' },
      { label: 'Specie marine scomparse', value: '≈ 81 %', note: 'alla fine del Permiano; stime più vecchie arrivano al 96 %' },
      { label: 'Animale di terra più grande qui', value: '≈ 3 m', note: 'Dimetrodon e Inostrancevia' },
    ],
    observations: [
      { title: 'Dimetrodon', place: { thing: 'dimetrodon', reach: 34 }, source: 'Angielczyk 2009', data: [TEXAS, RED, { label: 'lunghezza', value: 'fino a ≈ 3,2 m' }],
        text: 'Non è un dinosauro: i primi arriveranno decine di milioni di anni dopo. Dietro l’occhio il cranio ha una sola apertura, come il nostro: sta sul ramo che porta ai mammiferi, quindi è più parente tuo che di una lucertola. È il grande predatore della pianura. Il nome vuol dire «denti di due misure».' },
      { title: 'Diplocaulus', place: { thing: 'diplocaulus', reach: 14 }, source: 'Cruickshank & Skews 1980', data: [TEXAS, RED, { label: 'lunghezza', value: 'fino a ≈ 1 m' }],
        text: 'Un anfibio con la testa a boomerang. Un modello provato nella galleria del vento si comportava come un’ala: con un po’ di corrente poteva sollevarsi dal fondo. Uno studio del 2026 lo descrive come un animale che restava vicino al fango, con un lembo di pelle fra le corna e il corpo.' },
      { title: 'Eryops', place: { thing: 'eryops', reach: 20 }, source: 'Pawley & Warren 2006', data: [TEXAS, RED, { label: 'lunghezza', value: '≈ 1,5 – 2 m' }],
        text: 'Un anfibio lungo come una persona, con una testa piatta che è quasi un quarto di lui. Le zampe sono corte ma robuste: a terra si reggeva bene, senza correre. Sta vicino all’acqua, dove probabilmente aspettava la preda. Oltre ai denti sui bordi ha zanne piantate nel palato.' },
      { title: 'Chi dorme nel fango', place: { on: (h) => h.face === 'suolo' && h.h > 0 && texas(h) && h.z > 74 && M(h, 3) > 0.5, reach: 8 }, source: 'Zoehfeld et al. 2013', data: [from('Craddock, Texas'), RED],
        text: 'Nella stagione secca le pozze sparivano. A Craddock sette Diplocaulus erano sepolti uno sopra l’altro nel fango, con il muso rivolto in su, e lì vicino c’erano denti di Dimetrodon. A tre manca un pezzo di muso: il predatore li afferrava dall’alto, ma non riusciva a tirarli fuori dalla tana.' },
      { title: 'Squali nello stagno', place: { on: (h) => h.face === 'mare' && h.z > 74, reach: 26 }, source: 'Johnson 2018', data: [from('Craddock, Texas'), RED],
        text: 'In queste acque c’era anche uno squalo, Orthacanthus. A Craddock ne restano i denti, a due punte come una piccola forca. Se vivesse sempre in acqua dolce, o andasse e tornasse dal mare, si discute ancora. Qui non c’è: un adulto in una pozza così non ci starebbe.' },
      { title: 'Conifere', place: { thing: 'walchia', reach: 34 }, source: 'Looy 2013', data: [TEXAS, RED],
        text: 'Nelle paludi del Carbonifero i giganti erano parenti dei licopodi. Qui, dove piove solo in una stagione, lungo i corsi d’acqua crescono conifere. Ricordano le araucarie di oggi, con i rami piatti a palchi. In Texas si trovano rami interi con la base liscia: era l’albero a lasciarli cadere.' },
      { title: 'La terra rossa', place: { on: (h) => h.face === 'suolo' && h.h > 0.3 && texas(h) && Math.hypot(h.x, h.z) < 400 && M(h, 3) < 0.3, reach: 7 }, source: 'Tabor & Montañez 2004', data: [TEXAS, RED],
        text: 'Il rosso è ruggine: ferro che si ossida in un suolo asciutto per buona parte dell’anno. È fango portato dalle piene su una pianura bassa, vicino all’equatore di allora. Queste rocce affiorano ancora oggi fra Texas e Oklahoma, e sono fra i posti migliori al mondo per gli animali di terra di quest’età.' },
      { title: 'Una vela contro il sole?', place: { sky: [-58, 36], r: 1.5 }, source: 'Tomkins et al. 2010', data: [{ label: 'specie più grandi', value: 'vela molto più grande' }],
        text: 'La vela di Dimetrodon si scalda in fretta al sole, e a lungo è sembrato il suo scopo. Ma passando alle specie più grandi cresce molto più del corpo, più di quanto serva per scaldarsi. Lo stesso succede a corna e palchi vistosi: forse serviva soprattutto a farsi guardare.' },
      { title: 'Venti milioni di anni in un guado', place: { on: (h) => h.face === 'mare' && Math.abs(h.z - fordZ(h.x)) < 16, reach: 34 }, source: 'Scotese & Wright 2018', data: [{ label: 'da questa parte', value: 'Texas, ≈ 275 Ma' }, { label: 'dall’altra', value: 'Karoo, ≈ 255 – 253 Ma' }, { label: 'latitudine del Karoo', value: '≈ 50° sud' }],
        text: 'Questo fiume l’abbiamo messo noi. Su una riva c’è il Texas, vicino all’equatore; sull’altra il Karoo, in Sudafrica, più vicino al polo che ai tropici. Erano lontanissimi, ma sulla stessa terra: Pangea, un continente solo. In teoria ci si poteva arrivare a piedi.' },
      { title: 'Inostrancevia', place: { thing: 'inostrancevia', reach: 36 }, source: 'Kammerer et al. 2023', data: [KAROO, age('≈ 253 Ma'), { label: 'lunghezza', value: '≈ 3 m' }],
        text: 'Denti a sciabola, molto prima delle tigri dai denti a sciabola: i canini superano i 12 centimetri. Si conosceva solo in Russia. Nel 2023 è stato riconosciuto anche qui: spariti i grandi cacciatori del posto, era arrivato lui. Sparì a sua volta poco dopo. Se avesse il pelo non lo sappiamo.' },
      { title: 'Daptocephalus', place: { thing: 'daptocephalus', reach: 34 }, source: 'Viglietti et al. 2016', data: [KAROO, GREEN, { label: 'lunghezza', value: '≈ 2 m, stima' }],
        text: 'Un becco, due zanne e un corpo a barile. È un dicinodonte: il gruppo di erbivori più comune di questi boschi, parente alla lontana dei mammiferi. Daptocephalus dà il nome agli strati di roccia che nel Karoo stanno proprio sotto l’estinzione. Che vivesse in branco è una nostra ipotesi.' },
      { title: 'Diictodon', place: { thing: 'diictodon', reach: 12 }, source: 'Smith 1987', data: [KAROO, GREEN, { label: 'lunghezza', value: '≈ 45 cm, stima' }],
        text: 'Un dicinodonte che potresti prendere in braccio. Nel Karoo si trovano tane scavate a spirale, profonde circa mezzo metro, con una camera in fondo: con ogni probabilità sono sue. Due scheletri acciambellati insieme fanno pensare a una coppia che divideva la stessa tana.' },
      { title: 'Pareiasaurus', place: { thing: 'pareiasaurus', reach: 32 }, source: 'Scheyer & Sander 2009', data: [KAROO, GREEN, { label: 'lunghezza', value: '≈ 2,5 m' }],
        text: 'Una specie di bue rettile: zampe a colonna, bozze sulla testa e piastre d’osso dentro la pelle. Mangiava piante dure, e per digerirle serve una pancia enorme. La sua corazza è sembrata l’inizio del guscio delle tartarughe; al microscopio, però, i due hanno poco in comune.' },
      { title: 'Le foglie di Scott', place: { thing: 'fogliame', reach: 6 }, source: 'Chaloner & Kenrick 2015', data: [from('ghiacciaio Beardmore, Antartide'), { label: 'raccolte', value: 'febbraio 1912' }],
        text: 'Tornando dal Polo Sud, nel febbraio 1912, la squadra di Scott raccolse rocce con foglie come queste. Non le abbandonò nemmeno alla fine: furono ritrovate accanto ai corpi. Dicevano che l’Antartide aveva avuto boschi, gli stessi di Africa, India e Australia. Un tempo erano una terra sola.' },
      { title: 'Glossopteris', place: { thing: 'glossopteris', reach: 40 }, source: 'Gulbranson et al. 2014', data: [from('tutti i continenti del sud'), { label: 'altezza', value: 'fino a ≈ 30 m' }],
        text: 'L’albero del sud del mondo: il nome vuol dire «felce a lingua», ma non è una felce, fa semi. In Antartide gli anelli del legno dicono che nello stesso bosco stavano alberi che perdevano le foglie e alberi sempreverdi. Lassù, vicino al polo, d’inverno il sole non sorgeva per mesi.' },
      { title: 'Chi mangia chi', place: { on: (h) => h.face === 'suolo' && Math.hypot(h.x - MEADOW.x, h.z - MEADOW.z) < MEADOW.r, reach: 8 }, source: 'Sues & Reisz 1998', data: [KAROO, GREEN],
        text: 'In Texas quasi tutti mangiavano pesci, o altri animali. Qui tanti erbivori mantengono pochi carnivori: sono le proporzioni di una savana di oggi, e nascono nel Permiano. Manca solo l’erba, che non esiste ancora. Nemmeno i fiori: si brucano foglie, felci ed equiseti.' },
      { title: 'Lystrosaurus', place: { thing: 'lystrosaurus', reach: 26 }, source: 'Botha-Brink et al. 2016', data: [KAROO, LAST, { label: 'lunghezza', value: '≈ 1 m' }],
        text: 'Prima era uno dei tanti dicinodonti. Dopo l’estinzione, in certi strati del Karoo, più di nove animali su dieci sono suoi. Le ossa dicono che quasi tutti morivano a due o tre anni, quindi si riproduceva presto. Forse è proprio la vita breve ad averlo salvato, in un mondo così incerto.' },
      { title: 'L’ultima pozza', place: { x: LAST_POOL.x, z: LAST_POOL.z, r: 4, reach: 24 }, source: 'Smith, Botha & Viglietti 2022', data: [KAROO, LAST],
        text: 'Nel Karoo si trovano gruppi di giovani Lystrosaurus morti insieme. Di alcuni è rimasta perfino la pelle, seccata prima che il fango la coprisse: spessa, piena di piccole fossette, senza peli. Chi li ha studiati pensa a una siccità, con gli animali stretti attorno all’ultima acqua.' },
      { title: 'Lo stesso fiume, asciutto', place: { on: (h) => h.face === 'suolo' && bed(h), reach: 12 }, source: 'Gastaldo et al. 2020', data: [KAROO, LAST],
        text: 'Guarda le curve: è il fiume che hai guadato, un milione di anni dopo. Molti geologi leggono in queste rocce un clima sempre più secco. Altri hanno datato una cenere vulcanica e dicono che questi strati sono un po’ più vecchi dell’estinzione nei mari, e che la siccità è da dimostrare.' },
      { title: 'Alberi senza foglie', place: { thing: 'secco', reach: 36 }, source: 'Fielding et al. 2019', data: [from('Sydney, Australia'), { label: 'prima della crisi nei mari', value: '≈ 370.000 anni' }],
        text: 'In Australia i boschi di Glossopteris spariscono circa 370.000 anni prima che la crisi arrivi nei mari, mentre il clima si scalda e le stagioni si fanno più nette. Nel Karoo il quadro è meno chiaro, e qualche foglia si trova ancora. I tronchi morti in piedi sono una nostra ricostruzione.' },
      { title: 'Che cosa è successo?', place: { on: (h) => h.face === 'suolo' && h.h > 0.3 && h.z < LAST_WOOD - 12 && h.z > -155 && !bed(h), reach: 8 }, source: 'Burgess & Bowring 2015', data: [from('Siberia'), { label: 'due terzi della lava in', value: '≈ 300.000 anni' }, { label: 'anidride carbonica', value: '≈ 6 volte tanta' }],
        text: 'In Siberia, all’altro capo di Pangea, la lava esce per centinaia di migliaia di anni. Con lei arriva una quantità enorme di anidride carbonica: il mare ai tropici si scalda di circa dieci gradi e perde ossigeno. È la causa più accreditata della peggiore estinzione che si conosca.' },
      { title: 'Una fine lenta', place: { on: (h) => h.face === 'suolo' && h.h > 0.3 && h.z < -162 && Math.hypot(h.x, h.z) < 400, reach: 9 }, source: 'Viglietti et al. 2021', data: [{ label: 'nei mari', value: '≈ 60.000 anni' }, { label: 'nel Karoo', value: '≈ 1 milione di anni' }],
        text: 'Nei mari l’estinzione dura decine di migliaia di anni. A terra, nel Karoo, sembra molto più lunga: circa un milione di anni, con specie che sparivano e altre che ne prendevano il posto per poco. Chi viveva qui non vide una catastrofe, ma un mondo ogni volta un po’ più povero.' },
      { title: 'Il mare è altrove', place: { on: (h) => h.face === 'suolo' && Math.hypot(h.x, h.z) > 890 }, source: 'Tapanila et al. 2013', data: [from('Idaho, Stati Uniti'), age('≈ 270 Ma')],
        text: 'Da qui il mare non si vede, per una volta. Là nuotava Helicoprion, un parente delle chimere con una spirale di denti nella mandibola: per più di un secolo nessuno ha saputo dove metterla, poi nel 2013 una TAC l’ha trovata al suo posto, dentro la bocca.' },
      { title: 'Aria che brucia facilmente', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.8 }, source: 'Glasspool & Scott 2010', data: [{ label: 'ossigeno', value: 'più del 26 %' }, { label: 'oggi', value: '21 %' }],
        text: 'Il carbone di legna nelle rocce dice quanto spesso bruciavano i boschi, e quindi quanto ossigeno c’era: per tutto il Carbonifero e il Permiano più di oggi. Con tanto ossigeno prende fuoco anche la vegetazione umida. Verso l’estinzione il valore scende di colpo.' },
      { title: 'Il metronomo nelle rocce', place: { sky: [66, 25], r: 0.6 }, source: 'Wu et al. 2013', data: [{ label: 'durata del giorno', value: '≈ 22 ore' }],
        text: 'In Cina gli strati della fine del Permiano si ripetono a intervalli regolari: seguono le oscillazioni dell’orbita e dell’asse della Terra. Dal loro ritmo si calcola quanto durava un giorno, circa 22 ore. È la Luna, con le maree, a rallentarci. I coralli danno un valore un po’ diverso: sono stime.' },
    ],
    tour: [
      'Conifere', 'La terra rossa', 'Dimetrodon', 'Chi dorme nel fango', 'Squali nello stagno', 'Diplocaulus', 'Eryops', 'Venti milioni di anni in un guado', 'Le foglie di Scott', 'Glossopteris', 'Pareiasaurus', 'Diictodon', 'Chi mangia chi', 'Daptocephalus', 'Inostrancevia',
      'Alberi senza foglie', 'Che cosa è successo?', 'Lo stesso fiume, asciutto', 'L’ultima pozza', 'Lystrosaurus', 'Una fine lenta',
    ],
    licence: 'Il luogo è inventato. Mette in fila il Texas e il Karoo, che erano lontani migliaia di chilometri, e salta circa 20 milioni di anni in un guado. Gli animali del Karoo vissero fra 255 e 252 milioni di anni fa, non tutti nello stesso momento: Inostrancevia vi arriva solo verso la fine. L’effetto delle due soglie, al guado e in fondo al bosco, serve a farle sentire: non è un fenomeno reale. Il letto asciutto, gli alberi morti in piedi e la luce velata sono una ricostruzione: quanto il Karoo si sia davvero seccato si discute, e qualche pianta restava. Colori, pelle e parti molli sono ipotesi; così il lembo di Diplocaulus. Il branco di Daptocephalus è un’ipotesi e la sua taglia una stima. Felci, equiseti e tronchi caduti sono generici. Gli animali sono più fitti del normale.',
    sources: ['Angielczyk 2009, Evolution: Education and Outreach 2', 'Tomkins et al. 2010, The American Naturalist 176', 'Cruickshank & Skews 1980, Proceedings of the Royal Society B 209', 'Fortuny et al. 2026, iScience 30', 'Pawley & Warren 2006, Journal of Paleontology 80', 'Zoehfeld et al. 2013, Geological Society of America Abstracts with Programs 45', 'Johnson 2018, Acta Geologica Polonica 68', 'Looy 2013, Paleobiology 39', 'Tabor & Montañez 2004, Sedimentology 51', 'Kammerer et al. 2023, Current Biology 33', 'Viglietti et al. 2016, Journal of African Earth Sciences 113', 'Smith 1987, Palaeogeography, Palaeoclimatology, Palaeoecology 60', 'Scheyer & Sander 2009, Journal of Evolutionary Biology 22', 'Chaloner & Kenrick 2015, The Linnean 31', 'Gulbranson et al. 2014, Journal of the Geological Society 171', 'Sues & Reisz 1998, Trends in Ecology & Evolution 13', 'Botha-Brink et al. 2016, Scientific Reports 6', 'Botha 2020, PeerJ 8', 'Smith, Botha & Viglietti 2022, Palaeogeography, Palaeoclimatology, Palaeoecology 604', 'Gastaldo et al. 2020, Nature Communications 11', 'Fielding et al. 2019, Nature Communications 10', 'Burgess & Bowring 2015, Science Advances 1', 'Burgess, Bowring & Shen 2014, PNAS 111', 'Joachimski et al. 2012, Geology 40', 'Wu et al. 2021, Nature Communications 12', 'Viglietti et al. 2021, PNAS 118', 'Stanley 2016, PNAS 113', 'Tapanila et al. 2013, Biology Letters 9', 'Glasspool & Scott 2010, Nature Geoscience 3', 'Wu et al. 2013, Nature Communications 4', 'Gough 1981, Solar Physics 74', 'Scotese & Wright 2018, PALEOMAP PaleoDEMs'],
  },
  sky: {
    sun: { az: -58, el: 36, radius: 0.268, irradiance: 19.6, tint: [1, 0.972, 0.91] },
    moon: { az: 66, el: 25, radius: 0.264, maria: 1, glow: 0, brightness: 6 },
    atmosphere: { rayleigh: [0.0058, 0.0135, 0.0331], rayleighH: 8, mie: [0.0098, 0.0089, 0.0074], mieAbs: [0.0004, 0.0008, 0.0014], mieH: 1.5, g: 0.77, ozone: [0.0007, 0.0021, 0.0001] },
    clouds: { base: 1.5, top: 4.4, coverage: 0.24, density: 1.05, scale: 1.5, cirrus: 0.16, tint: [1, 1, 1], hole: 0, glow: [0, 0, 0], fade: 0.03 },
    groundAlbedo: [0.13, 0.085, 0.05], stars: 0, halo: 0, wind: 0.008,
  },
  layers: ['sabbia', 'sottobosco', 'arenaria', 'detrito'],
  emissive: [],
  layer: {
    scale: [2.2, 2.1, 5.5, 2.6], disp: [0.03, 0.09, 0.5, 0.06], rough: [1, 1, 1, 1], normal: [1, 1.2, 1.2, 1.1],
    tint: [[2.0, 3.1, 6.4], [1, 1, 1], [2.1, 3.4, 6.5], [1, 1, 1]],
  },
  lavaColor: [0, 0, 0],
  // Di qua dal fiume terra rossa, di là terra olivastra, oltre la soglia (p.y è z) terra bruna e sabbia chiara.
  glsl: {
    weights: /* glsl */ `${FORD_GLSL}
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ // Lettiera sotto Glossopteris, ghiaia e noduli a chiazze sulla pianura, roccia solo dove la riva è ripida.
  float ns=vnoise(p*.23)-.5, land=smoothstep(.06,.3,h), rk=smoothstep(.6,.42,n.y+ns*.1), kar=smoothstep(6.,-4.,fromFord(p))*smoothstep(-62.,-50.,p.y);
  float lt=smoothstep(.12,.72,mk.g+(fbm(p*.9)-.5)*.5+(vnoise(p*5.3)-.5)*.3)*land*kar, gr=.8*smoothstep(.42,.72,fbm(p*.31+7.)*.72+vnoise(p*2.3)*.17+vnoise(p*7.1)*.11)*(1.-lt)*(1.-.75*kar)*smoothstep(.16,.45,h)*(1.-.7*mk.a);
  return mix(vec4(1.-lt-gr*(1.-lt),lt,0.,gr*(1.-lt)),vec4(0.,0.,1.,0.),rk); }`,
    surface: /* glsl */ `
float ripple(vec2 p, float w){ float x=p.y/w+.9*fbm(p*.42)*1.6+.35*vnoise(p*1.7), f=fract(x); return smoothstep(0.,.62,f)*smoothstep(1.,.62,f); }
/** Piega la normale secondo un rilievo h, in metri, senza conoscerne la pendenza. */
vec3 crease(vec3 N, vec3 P, float h){ vec3 a=dFdx(P),b=dFdy(P),r1=cross(b,N),r2=cross(N,a); float d=dot(a,r1); return normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)); }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float y=p0.y, land=smoothstep(.0,.26,y), sub=smoothstep(0.,-.25,y), soft=b.x+b.w*.6, near=smoothstep(26.,7.,dist), wv0=7.*(fbm(p*.11+2.)-.5), red=smoothstep(-6.,8.,fromFord(p)+wv0), dead=smoothstep(-54.,-66.,p.y+wv0), kar=(1.-red)*(1.-dead), wood=mk.g*land*kar;
  float l0=lum(s.alb), n0=fbm(p*.12), n1=fbm(p*.5+3.);
  vec3 rc=mix(vec3(.4,.165,.088),vec3(.3,.115,.066),n0), kc=mix(vec3(.25,.215,.14),vec3(.17,.155,.1),n0), dc=mix(vec3(.34,.2,.135),vec3(.27,.165,.118),n0); dc=mix(dc,vec3(.5,.4,.285),smoothstep(.2,.75,mk.a+(n1-.5)*.4));
  vec3 soil=mix(mix(rc,kc,1.-red),dc,dead); s.alb=mix(s.alb,l0*soil,.95*(1.-b.y)*(1.-b.w)); if(b.w>0.) s.alb=mix(s.alb,lum(t[3].alb)*soil*mix(vec3(6.6),vec3(8.5,10.5,12.5),smoothstep(.62,.8,t[3].h)*(red+dead)*.6),b.w*.9); s.rough=mix(s.rough,.95,b.w);
  if(b.y>0.){ float l1=lum(t[1].alb); vec3 dd=mix(vec3(1.0,.66,.33),vec3(.62,.45,.3),fbm(p*.8+4.)); s.alb=mix(s.alb,l1*dd*.85,b.y*.95); }
  if(b.z>0.) s.alb=mix(s.alb,lum(t[2].alb)*soil*2.1,b.z*.9);
  // Il verde basso: muschi e piantine attorno all'acqua, a chiazze nel bosco; oltre la soglia niente.
  float k1=fbm(p*1.7+3.), k3=vnoise(p*31.), g=smoothstep(.45,.8,mk.b*.62+(k1-.5)*.95+.1*kar)*land*(1.-dead)*(1.-.6*b.y)*smoothstep(.5,.8,s.gn.y); if(g>0.){ vec3 gc=mix(vec3(.045,.066,.016),vec3(.105,.122,.032),k1)*mix(1.,.6+.65*k3,smoothstep(11.,2.5,dist)); gc=mix(gc,gc*vec3(1.35,1.05,.8),red); s.alb=mix(s.alb,gc,g*.8); s.sss+=vec3(.035,.045,.012)*g; }
  // Molto lontano il bosco si legge solo come colore: macchie di conifere, foresta, oppure niente.
  float far=smoothstep(260.,640.,dist)*land*smoothstep(.45,.8,s.gn.y); if(far>0.){ float c=vnoise(p*.05)*.6+vnoise(p*.19)*.4, cov=mix(smoothstep(.42,.6,c)*.75,.94,kar)*(1.-dead); s.alb=mix(s.alb,soil*.62,far*.7); s.alb=mix(s.alb,mix(vec3(.028,.038,.016),vec3(.06,.075,.026),c),far*cov); s.rough=mix(s.rough,1.,far); }
  s.alb*=mix(1.,.78,wood*(1.-far)); skyV*=mix(1.,.5,wood*(1.-far)); s.ao*=mix(1.,.85,wood);
  // Fango che si è seccato: attorno alle pozze di qua, su tutto il letto di là.
  float bare=land*(1.-g)*(b.x+.5*b.w)*smoothstep(20.,5.,dist)*max(dead*smoothstep(.15,.6,mk.a+(n1-.5)*.4),.85*red*smoothstep(.25,.6,mk.a+(n1-.5)*.5));
  float hc=0.; if(bare>.01){ vec3 v=voro(wobble(p*mix(2.3,1.5,dead)),0.), v2=voro(wobble(p*mix(6.4,4.6,dead)+9.),0.); float cr=max(smoothstep(.075,.0,v.x),.55*smoothstep(.06,.0,v2.x)), lip=smoothstep(.0,.16,v.x)*smoothstep(.34,.16,v.x); s.alb*=(1.-.62*cr*bare)*(1.+.1*lip*bare); s.ao*=1.-.55*cr*bare; hc=(.016*smoothstep(.0,.11,v.x)+.006*lip)*bare*near; }
  s.n=crease(s.n,wp,hc);
  float rp=near*soft*sub*(1.-.6*mk.b); if(rp>.01){ float e=.012, wv=.1, r0=ripple(p,wv); vec2 gr=vec2(ripple(p+vec2(e,0),wv)-r0,ripple(p+vec2(0,e),wv)-r0)/e; float a=.008*rp*smoothstep(.2,.55,vnoise(p*.17+3.)); s.n=normalize(s.n-vec3(gr.x,0.,gr.y)*a); s.ao*=mix(1.,.78+.22*r0,rp); s.alb*=mix(1.,.94+.1*r0,rp*.8); }
  float tide=.1+(fbm(p*.22)-.5)*.14, wet=smoothstep(tide+.2,tide-.08,y); s.alb*=mix(1.,.56,wet*(1.-g*.5)); s.rough=mix(s.rough,.28,wet*.8*(1.-g)); s.f0=mix(s.f0,.026,wet*(1.-g)); s.n=normalize(mix(s.n,s.gn,wet*(1.-sub)*.3)); s.ao=mix(s.ao,1.,sub*.4); s.rough=mix(s.rough,.95,sub); }`,
    prop: /* glsl */ `${FORD_GLSL}
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan), y=vW.y, sub=smoothstep(-.05,-.5,y), wet=smoothstep(.3,.02,y+(vnoise(vW.xz*2.1)-.5)*.2), red=smoothstep(-6.,8.,fromFord(vW.xz)), dead=smoothstep(-54.,-66.,vW.z), pale=step(.62,vVar.y);
  vec3 soil=mix(mix(vec3(.2,.17,.11),vec3(.3,.125,.07),red),vec3(.3,.19,.13),dead), c=mix(mix(mix(vec3(.25,.22,.165),vec3(.2,.185,.15),pale),mix(vec3(.34,.16,.1),vec3(.48,.42,.34),pale),red),mix(vec3(.33,.22,.16),vec3(.46,.38,.29),pale),dead)*(.35+.8*l)*(.6+.85*dA.a); float n1=fbm(vW.xz*2.3+y*1.7);
  c=mix(c,vec3(.05,.07,.02)*(.4+1.1*dA.a),smoothstep(.4,.7,n1+.3*s.n.y)*(1.-sub)*(1.-dead)*mk.b*.8); c=mix(c,vec3(.12,.1,.05)*(.4+1.2*dA.a),smoothstep(.3,.7,s.n.y*.5+n1*.7)*sub*.7); s.alb=c*mix(1.,.56,wet); s.rough=mix(.88,.28,wet*(1.-sub));
  s.alb=mix(s.alb,soil*(.5+.7*dA.a),smoothstep(.1,0.,above+(vnoise(vW.xz*6.)-.5)*.08)*.65); }`,
  },
  // Pianure di fango: poche pietre, e noduli chiari di calcare dove il suolo resta a lungo asciutto.
  rocks: {
    models: ['namaqualand_boulder_02', 'namaqualand_boulder_05', 'rock_07', 'namaqualand_boulder_03'],
    count: 2600, size: [0.12, 0.8], power: 3.6, sink: 0.48, tilt: 0.16,
    chance: (s) => (s.h < 0.25 || s.slope > 1 ? 0 : texas(s) ? 0.08 : after(s.z) ? 0.14 : 0.012),
    pebbles: { models: ['namaqualand_boulder_05', 'namaqualand_boulder_03'], density: 1, size: [0.01, 0.06], chance: (s) => (s.h < 0.1 ? 0.02 : texas(s) ? 0.4 : after(s.z) ? 0.5 : 0.03) },
  },
  // Due salti, e in mezzo il bosco: il fiume, dove cambia anche il posto, e la fine del bosco.
  crossings: [{
    line: fordZ, ages: [275, 253],
    forth: { title: 'Avanti di oltre venti milioni di anni', text: 'La pianura rossa che hai alle spalle è il Texas di circa 275 milioni di anni fa. Da questa riva sono 253 milioni di anni fa, e anche il posto è un altro: il Karoo, in Sudafrica. Dimetrodon è sparito da un pezzo. In questi boschi vivono altri parenti dei mammiferi.' },
    back: { title: 'Indietro, nella pianura rossa', text: 'Da questa riva sono di nuovo circa 275 milioni di anni fa, in Texas. Il bosco che hai alle spalle è di oltre venti milioni di anni dopo, e cresceva molto più a sud. Qui il grande predatore è ancora Dimetrodon.' },
  }, {
    line: () => LAST_WOOD, ages: [253, 252],
    forth: { title: 'Avanti, dopo la grande estinzione', text: 'Hai scavalcato circa un milione di anni. In mezzo c’è la più grande estinzione che si conosca: nei mari spariscono circa quattro specie su cinque. La pianura è la stessa, e anche il fiume. Chi vedi adesso è fra i pochi rimasti.' },
    back: { title: 'Indietro, prima della fine', text: 'Qui sono di nuovo 253 milioni di anni fa. Il bosco è in piedi, il fiume scorre e gli erbivori sono ovunque. All’estinzione manca circa un milione di anni.' },
    light: { sun: [0.66, 0.56, 0.42], sky: [1.12, 0.92, 0.7], post: {
      exposure: 0.42, adapt: 1.2, heat: 0.12, fog: { density: 0.0017, falloff: 0.006, base: 0, g: 0.72, mist: 0.002, sky: 1 },
      grade: { slope: [1.05, 0.99, 0.9], power: [1.08, 1.08, 1.1], saturation: 0.94, bloom: 0.1, vignette: 0.46 } } },
  }],
  // Alberi a grandezza vera; il fusto ferma chi cammina, la chioma fa ombra.
  stands: [
    { species: 'walchia', count: 9000, size: [5, 15], shapes: 4, gap: 5.2, bias: 0.34, solid: { r: 0.024, top: 1 }, chance: (s) => (land(s) && texas(s) ? 0.6 * M(s, 1) * edge(s) : 0) },
    { species: 'walchia', count: 2600, size: [1, 4], shapes: 2, gap: 2.6, bias: 0.5, solid: { r: 0.024, top: 1 }, within: { x: 0, z: 125, r: 120 }, chance: (s) => (land(s) && texas(s) ? 0.14 + 0.5 * M(s, 1) : 0) },
    { species: 'glossopteris', count: 26000, size: [9, 22], shapes: 5, gap: 4.8, bias: 0.28, solid: { r: 0.022, top: 1 }, chance: (s) => (land(s) && karoo(s) ? 0.85 * M(s, 1) * edge(s) : 0) },
    { species: 'glossopteris', count: 9000, size: [2, 7], shapes: 3, gap: 2.8, bias: 0.42, solid: { r: 0.022, top: 1 }, within: { x: 0, z: 0, r: 190 }, chance: (s) => (land(s) && karoo(s) ? 0.1 + 0.3 * M(s, 1) : 0) },
    { species: 'secco', count: 9000, size: [4, 17], shapes: 5, gap: 5.2, bias: 0.4, solid: { r: 0.024, top: 0.9 }, within: { x: 0, z: -150, r: 190 }, chance: (s) => (land(s) && after(s.z) && M(s, 3) < 0.3 ? 0.05 + 0.75 * M(s, 1) : 0) },
    { species: 'secco', count: 9000, size: [6, 17], shapes: 5, gap: 7, bias: 0.4, chance: (s) => (land(s) && s.z < -60 && Math.hypot(s.x, s.z + 150) > 190 ? 0.06 + 0.5 * M(s, 1) : 0) },
    // Dove c'è acqua: equiseti e felci. Oltre la soglia non ce n'è più.
    { species: 'calamite', count: 26000, size: [1.2, 4], shapes: 4, gap: 0.8, bias: 0.5, solid: { r: 0.017, top: 1 }, within: { x: 0, z: 90, r: 150 }, chance: (s) => (s.h > -0.14 && s.h < 0.5 && s.slope < 0.7 && !after(s.z) ? Math.min(0.8, 0.02 + 1.1 * Math.max(0, s.field.maskAt(s.x * 1.7, s.z * 1.7, 2) - 0.45)) * Math.min(1, Math.abs(s.x - 2) / 14) : 0) },
    { species: 'tronco', count: 2600, size: [2.6, 9], shapes: 3, gap: 6, bias: 0.8, align: 0.9, within: { x: 0, z: 30, r: 190 }, chance: (s) => (land(s) ? (karoo(s) ? 0.16 * M(s, 1) : texas(s) ? 0.03 : 0) : 0) },
    { species: 'schianto', count: 3000, size: [3, 11], shapes: 3, gap: 5, bias: 0.8, align: 0.9, within: { x: 0, z: -150, r: 170 }, chance: (s) => (land(s) && after(s.z) ? 0.07 + 0.25 * M(s, 1) : 0) },
  ],
  sea: { level: SEA_LEVEL, wind: 0.25, height: 0.12, surf: 0, swash: 0.004, absorb: [0.55, 0.95, 1.7], scatter: [0.075, 0.036, 0.015],
    murk: { from: 84, to: 62, absorb: [0.5, 0.52, 0.85], scatter: [0.05, 0.044, 0.022] } },
  life: [
    { species: 'felce', habit: 'fisso', size: [0.35, 1.05], density: 1.5, shapes: 4, bias: 1, chance: (s) => (land(s) && !after(s.z) ? Math.min(0.9, (texas(s) ? 1.1 * Math.max(0, M(s, 2) - 0.35) : 0.5 * Math.max(0, M(s, 2) - 0.25) + 0.16 * M(s, 1))) : 0) },
    { species: 'fogliame', habit: 'fisso', size: [0.9, 1.5], density: 1.5, shapes: 4, bias: 1.4, chance: (s) => (land(s) && karoo(s) ? 0.9 * M(s, 1) + 0.04 : 0) },
    { species: 'ramo', habit: 'fisso', size: [0.8, 1.9], density: 0.5, shapes: 4, bias: 1.4, chance: (s) => (land(s) && texas(s) ? 0.05 + 0.75 * M(s, 1) : 0) },
    // Il Texas, 275 milioni di anni fa.
    { species: 'dimetrodon', habit: 'cammina', size: [2.5, 3.1], bias: 1.1, homes: at([17, 138], [-31, 126], [1, 101], [56, 120]), members: 1, spread: [0, 0], height: [0, 0], speed: 0.62, range: 14, berth: 2.6, agility: 0.5, beat: BEAT.dimetrodon, girth: 0.13, rest: 0.22 },
    { species: 'eryops', habit: 'cammina', size: [1.5, 2], bias: 1.3, homes: at([-24, 142], [30, 106], [-29, 98], [35, 147]), members: 1, spread: [0, 0], height: [0, 0], speed: 0.3, range: 9, berth: 1.8, agility: 0.5, beat: BEAT.eryops, girth: 0.14, rest: 0.42, depth: [-0.4, 0.7] },
    { species: 'diplocaulus', habit: 'cammina', size: [0.75, 1], bias: 2, homes: RED_PONDS.flatMap((p) => at([p.x - 2, p.z + 1.5], [p.x + 2.5, p.z - 1])), members: 1, spread: [0, 0], height: [0, 0], speed: 0.2, range: 6, berth: 1.2, agility: 0.7, beat: BEAT.diplocaulus, rest: 0.32, depth: [-1.2, -0.26] },
    // Il Karoo, 255 – 253 milioni di anni fa.
    { species: 'pareiasaurus', habit: 'cammina', size: [2.3, 2.6], bias: 1.2, homes: at([21, 19], [-27, 21], [33, -16]), members: 2, spread: [4, 0], height: [0, 0], speed: 0.45, range: 11, berth: 2.4, agility: 0.45, beat: BEAT.pareiasaurus, girth: 0.17, rest: 0.34 },
    { species: 'daptocephalus', habit: 'cammina', size: [1.8, 2.3], bias: 1.2, homes: at([MEADOW.x - 1, MEADOW.z + 1]), members: 8, spread: [10, 0], height: [0, 0], speed: 0.6, range: 13, berth: 2.6, agility: 0.6, beat: BEAT.daptocephalus, girth: 0.16, rest: 0.3, shy: true },
    { species: 'diictodon', habit: 'cammina', size: [0.42, 0.5], bias: 2, homes: at([6, 24], [-16, 27], [17, -3], [-24, -14], [5, -24]), members: 2, spread: [0.9, 0], height: [0, 0], speed: 0.3, range: 5.5, berth: 1.9, agility: 1.6, beat: BEAT.diictodon, rest: 0.3, shy: true },
    { species: 'inostrancevia', habit: 'cammina', size: [2.8, 3.2], bias: 1.1, homes: at([13, -31], [-28, -27]), members: 1, spread: [0, 0], height: [0, 0], speed: 0.85, range: 15, berth: 2.8, agility: 0.6, beat: BEAT.inostrancevia, girth: 0.12, rest: 0.2 },
    // Lo stesso Karoo, 252 milioni di anni fa.
    { species: 'lystrosaurus', habit: 'cammina', size: [0.75, 1.15], bias: 1.6, homes: at([LAST_POOL.x - 7, LAST_POOL.z + 8], [-15, -127], [19, -147]), members: 5, spread: [5, 0], height: [0, 0], speed: 0.42, range: 10, berth: 2, agility: 0.8, beat: BEAT.lystrosaurus, girth: 0.16, rest: 0.36, shy: true },
  ],
  particles: [
    { kind: 'drift', count: 1500, box: [40, 14, 40], velocity: [0.34, 0.02, -0.16], turbulence: 0.5, size: [0.003, 0.009], color: [0.95, 0.82, 0.62], emissive: 0 },
  ],
  post: {
    exposure: 0.42, adapt: 1.2, heat: 0.06,
    fog: { density: 0.00036, falloff: 0.007, base: 0, g: 0.77, mist: 0.0012, sky: 1 },
    grade: { slope: [1.016, 1, 0.972], power: [1.1, 1.09, 1.1], saturation: 1.1, bloom: 0.06, vignette: 0.42 },
  },
  storm: { lightning: 0, meteors: 0 },
  audio: { wind: 0.5, windTone: 430, sea: 0, lava: 0, bubbling: 0, thunder: 0, creak: 0 },
  surfaceAt: (s) => (s.h < 0.03 && s.h > -1.7 ? 'acqua' : 'sabbia'),
  blocked: () => false,
};
