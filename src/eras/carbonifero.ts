import { GLADE, MERE, SEA_LEVEL, STRAND, STUMPS, WALK_RADIUS } from './layout';
import type { EraDef, Site } from './types';

const M = (s: Site, c: 0 | 1 | 2 | 3) => s.field.maskAt(s.x, s.z, c);
const land = (s: Site) => s.h > 0.2 && s.slope < 0.7;
/** Riva di pozze, laghetto e mare, dove l'acqua arriva appena alla caviglia. */
const shallows = (s: Site) => s.h < -0.02 && s.h > -0.4 && s.slope < 0.5;
/** La baia aperta, oltre gli ultimi tronchi. */
const bay = (s: Site) => s.h < -1.5 && s.z < STRAND - 50;
/** Oltre il cammino il bosco serve solo a chi guarda da lontano: basta l'orlo, sulla riva della baia. */
const edge = (s: Site) => (Math.hypot(s.x, s.z - 60) < 330 ? 1 : s.field.height(s.x * 0.9, s.z - 55) < 0 || Math.hypot(s.x, s.z) > WALK_RADIUS ? 0.8 : 0.12);
/** Quanto si è lontani dal laghetto, in raggi. */
const mere = (s: Site) => Math.hypot(s.x - MERE.x, s.z - MERE.z) / MERE.r;

/** I posti di Arthropleura: il bosco rado attorno alla radura, non la palude fitta. */
const WANDER = [{ x: 12, z: 108 }, { x: -27, z: 75 }, { x: 36, z: 92 }, { x: 2, z: 40 }];

/** Dove passa spesso un animale largo mezzo metro le felci non ricrescono: 0 sul sentiero, 1 lontano. */
const trodden = (s: Site) => Math.min(1, Math.max(0.06, Math.min(...WANDER.map((w) => Math.hypot(s.x - w.x, s.z - w.z))) / 7 - 0.7));

/** Dove è stato trovato il fossile, e quanti anni ha: qui le due cose cambiano insieme. */
const from = (value: string) => ({ label: 'trovato in', value }), JOGGINS = from('Joggins, Nuova Scozia'), COMMENTRY = from('Commentry, Francia'), MAZON = from('Mazon Creek, Illinois');
const age = (value: string) => ({ label: 'età', value }), FOREST = age('≈ 315 Ma'), LAKE = age('≈ 300 Ma'), COAST = age('≈ 309 Ma');

export const carbonifero: EraDef = {
  id: 'carbonifero',
  content: {
    eon: 'Carbonifero', epithet: 'Il bosco che diventa carbone', span: '358,9 – 298,9 Ma', moment: '310 milioni di anni fa', scene: 'Tre luoghi veri in un posto inventato',
    intro: 'Questo posto non è mai esistito: unisce tre luoghi veri, vicini all’equatore di allora. La foresta di palude viene dalla Nuova Scozia di 315 milioni di anni fa, la radura con il lago dalla Francia di 300, la baia con il bosco annegato dall’Illinois di 309. Piante e animali sono veri, e ogni scheda dice dove è stato trovato il fossile e quanti anni ha.',
    facts: [
      { label: 'Dove siamo', value: 'in nessun luogo', note: 'mappa inventata; ogni scheda dice dove è stato trovato il fossile' },
      { label: 'Età dei fossili', value: '≈ 315 – 300 Ma', note: 'dal bosco alla radura passano circa 15 milioni di anni' },
      { label: 'Durata del giorno', value: '≈ 22 ore e mezza', note: 'circa 390 giorni in un anno, contati sui coralli' },
      { label: 'Luminosità del Sole', value: '97 %', note: 'rispetto a oggi' },
      { label: 'Ossigeno nell’aria', value: 'più del 26 %', note: 'stima dal carbone di legna; oggi 21 %' },
      { label: 'Anidride carbonica', value: '≈ 160 – 710 ppm', note: 'poca nelle fasi fredde, molta in quelle calde; oggi oltre 420' },
      { label: 'Alberi più alti', value: '≈ 35 m', note: 'Lepidodendron: 34,5 m il tronco misurato' },
      { label: 'Animale di terra più grande qui', value: '≈ 2,5 m', note: 'Arthropleura, un artropode' },
    ],
    observations: [
      { title: 'Hylonomus', place: { thing: 'hylonomus', reach: 7 }, source: 'Carroll 1964', data: [JOGGINS, FOREST, { label: 'lunghezza', value: '≈ 20 cm' }],
        text: 'Venti centimetri, più di metà coda, e zampe sottili. A lungo è stato «il rettile più antico»; la sua parentela esatta si discute ancora. Se era davvero un rettile, le sue uova non avevano bisogno dell’acqua: è la novità che permetterà di lasciare la palude.' },
      { title: 'Dentro il ceppo', place: { thing: 'ceppo', reach: 11 }, source: 'Falcon-Lang 1999', data: [JOGGINS, FOREST, { label: 'ceppi con carbone sul fondo', value: '15 su 29' }],
        text: 'L’albero muore, il cuore tenero marcisce e resta un cilindro di corteccia. Dentro ceppi così, a Joggins, c’erano rettili, anfibi, millepiedi e fra le più antiche chiocciole di terra. Ci cadevano o ci abitavano? Sul fondo c’è spesso carbone di legna: forse il fuoco apriva una porta, e il ceppo diventava una tana.' },
      { title: 'Arthropleura', place: { thing: 'arthropleura', reach: 18 }, source: 'Davies et al. 2021', data: [from('Inghilterra; impronte a Joggins'), age('≈ 326 Ma; impronte ≈ 315'), { label: 'lunghezza', value: 'fino a ≈ 2,6 m' }],
        text: 'Il più grande invertebrato di terra che si conosca: forse 50 chili. A Joggins ha lasciato piste larghe fino a mezzo metro. Il fossile inglese dice che amava i boschi radi vicino alla costa, non la palude. Com’era la testa si sa solo dal 2024: tonda, con antenne sottili e occhi su peduncoli.' },
      { title: 'Un palo coperto di foglie', place: { thing: 'palo', reach: 14 }, source: 'Boyce & DiMichele 2016', data: [{ label: 'altezza qui', value: '2 – 7 m' }],
        text: 'È uno di quei giganti da giovane: un palo pieno di foglie, senza un ramo. A lungo si è pensato che crescessero in fretta e morissero dopo pochi anni. Uno studio del 2016 ha rifatto i conti: per costruire tronchi così servivano più probabilmente secoli.' },
      { title: 'Felci con i semi', place: { thing: 'medullosa', reach: 12 }, source: 'Falcon-Lang 1999', data: [JOGGINS, FOREST, { label: 'altezza', value: 'fino a ≈ 5 m' }],
        text: 'Sembrano felci, ma fanno semi: è un gruppo scomparso, più vicino a pini e cicadi che alle felci. Il fusto è sottile e le fronde sono enormi: in una parente un po’ più giovane arrivano a tre metri e mezzo. A Joggins crescevano insieme a Sigillaria: il carbone di legna dice che bruciavano insieme.' },
      { title: 'Sigillaria', place: { thing: 'sigillaria', reach: 40 }, source: 'Rygel, Gibling & Calder 2004', data: [JOGGINS, FOREST, { label: 'altezza', value: 'fino a ≈ 30 m' }],
        text: 'Un fusto a costole, con file di cicatrici che sembrano sigilli: da lì il nome. A Joggins questi alberi sono ancora in piedi, dentro la scogliera. Il fiume in piena li seppelliva di sabbia e fango dove stavano, e attorno a ogni tronco l’acqua scavava una conca che si legge ancora nella roccia.' },
      { title: 'Lepidodendron', place: { thing: 'lepidodendro', reach: 45 }, source: 'Thomas & Watson 1976', data: [from('Nuova Scozia e Inghilterra'), FOREST, { label: 'tronco misurato', value: '34,5 m' }],
        text: 'Più che legno, questo tronco è corteccia. In alto restano i cuscinetti delle foglie cadute, a rombi come squame; in basso crescendo si sono spaccati in solchi, e un tronco inglese studiato pezzo per pezzo lo mostra bene. I suoi parenti di oggi, i licopodi, stanno in una mano.' },
      { title: 'Il carbone di domani', place: { on: (h) => h.face === 'suolo' && h.z > GLADE.z + 30 && M(h, 2) > 0.4, reach: 7 }, source: 'Richey et al. 2020', data: [{ label: 'età', value: '313 – 296 Ma' }, { label: 'anidride carbonica', value: '≈ 160 – 710 ppm' }],
        text: 'Foglie e tronchi cadono nell’acqua ferma, dove manca l’ossigeno, e non marciscono del tutto. Strato su strato diventano torba, poi carbone: molte miniere d’Europa e d’America scavano boschi come questo. Il carbonio che resta sepolto è anidride carbonica tolta all’aria.' },
      { title: 'Radici a stella', place: { on: (h) => h.face === 'suolo' && h.h > 0.4 && h.z > GLADE.z + 30 && M(h, 1) > 0.55, reach: 6 }, source: 'Hetherington, Berry & Dolan 2016', data: [{ label: 'radichette per metro', value: '≈ 25.600' }],
        text: 'Ogni albero ha quattro grandi assi che si dividono in due e corrono quasi in orizzontale, appena sotto il fango. Da ogni metro partivano circa 25.600 radichette, coperte di peli. Lo stesso schema si ritrova in Isoetes, una pianta d’acqua piccola come un ciuffo d’erba: la loro parente più vicina.' },
      { title: 'Un bosco quasi muto', place: { x: -10, z: 108, r: 4, up: 2.6, reach: 26 }, source: 'Schubnel et al. 2021', data: [from('Avion, Francia'), age('≈ 310 Ma')],
        text: 'Niente uccelli, niente rane, niente grilli: non esistono ancora. Il segno più antico di insetti che forse comunicavano con le ali è un’ala francese, Theiatitan: ha zone particolari che potevano riflettere la luce, o crepitare nell’aria. Abbiamo solo quell’ala, quindi l’animale qui non c’è.' },
      { title: 'Meganeura', place: { thing: 'meganeura', reach: 32 }, source: 'Nel et al. 2018', data: [COMMENTRY, LAKE, { label: 'apertura alare', value: '65 – 70 cm' }],
        text: 'Sembra una libellula larga come un falco, ma è una cugina estinta. Nei parenti meglio conservati gli occhi sono enormi e si toccano in cima alla testa, come in chi caccia in volo guardando in alto. Ali così lunghe si romperebbero fra i rami: per questo la trovi qui, all’aperto.' },
      { title: 'Stenodictya', place: { thing: 'stenodictya', reach: 10 }, source: 'Kukalová 1970', data: [COMMENTRY, LAKE],
        text: 'Sembra avere sei ali: davanti alle quattro vere ci sono due lobi piatti, con le loro nervature. Il becco lungo serviva a succhiare, forse dalle piante. Dietro porta due fili sottili. Meganeura cacciava probabilmente insetti di questo gruppo, che non ha lasciato discendenti.' },
      { title: 'Blatte prima delle blatte', place: { thing: 'necymylacris', reach: 5 }, source: 'Schneider & Rößler 2023', data: [COMMENTRY, LAKE, { label: 'ala, nei più grandi del gruppo', value: 'fino a 7,5 cm' }],
        text: 'Corre fra le foglie morte come una blatta di oggi, ma è una parente alla lontana. Alla fine del Carbonifero alcune di queste famiglie contavano giganti, con ali fino a sette centimetri e mezzo. Questa si chiama Necymylacris, e viene proprio dal carbone di Commentry.' },
      { title: 'Calamites', place: { thing: 'calamite', reach: 22 }, source: 'Falcon-Lang 2015', data: [from('Europa e Nord America'), { label: 'altezza, secondo le stime', value: '≈ 10 – 20 m' }],
        text: 'Un equiseto alto come una casa. Il fusto è a segmenti, con costole e un giro di rami a ogni nodo; le foglie stanno a stella. Cresce sulle rive e sui banchi di sabbia. Sotto terra i fusti sono uniti fra loro: un boschetto intero può essere una pianta sola.' },
      { title: 'Felci al posto dei giganti', place: { thing: 'psaronius', reach: 26 }, source: 'Sahney, Benton & Falcon-Lang 2010', data: [{ label: 'crisi delle foreste', value: '≈ 305 Ma' }, { label: 'altezza', value: 'fino a ≈ 10 m' }],
        text: 'Psaronius, una felce alta come un albero. Il fusto vero è sottile: lo regge un manto di radici, largo alla base anche un metro. Intorno a 305 milioni di anni fa le grandi foreste di palude si ridussero a isole. Dove prima dominavano i licopodi, felci come questa presero il loro posto.' },
      { title: 'Il lago di Commentry', place: { on: (h) => h.face === 'mare' && Math.hypot(h.x - MERE.x, h.z - MERE.z) < MERE.r * 1.1, reach: 45 }, source: 'Nel et al. 2018', data: [COMMENTRY, LAKE],
        text: 'Commentry era un lago d’acqua dolce fra le montagne, in una Francia vicina all’equatore. Alla fine dell’Ottocento, dalle sue miniere di carbone a cielo aperto, uscì una raccolta di insetti oggi famosa: Meganeura era fra quelli. Il lago vero era molto più grande di questo.' },
      { title: 'La foresta annegata', place: { thing: 'affogato', reach: 45 }, source: 'DiMichele et al. 2007', data: [from('Illinois'), COAST, { label: 'un’altra foresta annegata', value: '≈ 1.000 ettari' }],
        text: 'Qui il mare si è preso il bosco. In Illinois è successo più volte: sopra il carbone di Mazon Creek, che era una palude, c’è fango con animali marini. Poco dopo un’altra foresta affondò di colpo, quando il suolo si abbassò lungo una faglia. I tronchi ancora in piedi nell’acqua sono una nostra ricostruzione.' },
      { title: 'Euproops', place: { thing: 'euproops', reach: 5 }, source: 'Bicknell et al. 2021', data: [MAZON, COAST, { label: 'larghezza di un esemplare', value: '≈ 1,7 cm' }],
        text: 'Un limulo in miniatura, con lo scudo orlato di spine. In un esemplare di Mazon Creek si è conservata perfino l’impronta del cervello: in 310 milioni di anni la sua pianta è cambiata pochissimo. Forse viveva in acqua dolce, o passava parte del tempo all’asciutto.' },
      { title: 'Animali dentro i sassi', place: { on: (h) => h.face === 'mare' && h.z < STRAND - 8 && h.z > STRAND - 60, reach: 60 }, source: 'Clements et al. 2019', data: [MAZON, COAST, { label: 'specie animali descritte', value: 'più di 460' }],
        text: 'I fiumi portavano fango fin qui. Attorno a chi restava sepolto si formava in fretta un guscio di siderite, un minerale di ferro. Oggi si raccolgono quei ciottoli e si aprono in due: dentro c’è l’animale, spesso con le parti molli. Così conosciamo vermi, gamberi e creature che altrove sono sparite.' },
      { title: 'Bandringa', place: { thing: 'bandringa', reach: 7 }, source: 'Sallan & Coates 2014', data: [MAZON, COAST, { label: 'i piccoli', value: '≈ 10 – 15 cm' }],
        text: 'Un piccolo di squalo, con un muso a spatola lungo fino a metà del corpo e pieno di sensori per cercare cibo nel fango. In mare si trovano solo i piccoli, insieme agli astucci delle uova; gli adulti, fino a tre metri, vivevano nei fiumi. È una delle più antiche nursery di squali conosciute.' },
      { title: 'Tullimonstrum', place: { thing: 'tullimonstrum', reach: 8 }, source: 'Mikami et al. 2023', data: [from('solo a Mazon Creek, Illinois'), COAST, { label: 'lunghezza', value: 'in media 15 cm, fino a 35' }],
        text: 'Occhi in cima a un’asta, una proboscide con la pinza in fondo, una coda a pinna. Lo scoprì un collezionista, Francis Tully, e nessuno sa ancora che animale sia. Nel 2016 sembrava un vertebrato; nel 2023 le scansioni in 3D di 153 esemplari hanno detto di no. Il corpo è certo, la famiglia no.' },
      { title: 'Essexella', place: { thing: 'essexella', reach: 6 }, source: 'Plotnick, Young & Hagadorn 2023', data: [MAZON, COAST, { label: 'altezza', value: '≈ 3,5 – 13 cm' }],
        text: 'Per decenni è stata una medusa. Poi qualcuno ha girato il fossile sottosopra: era un anemone di mare, con il corpo a sacco infilato nel fango. È il fossile più comune di Mazon Creek, eppure per capirlo sono serviti migliaia di esemplari e uno sguardo dal lato giusto.' },
      { title: 'Il ghiaccio lontano', place: { on: (h) => (h.face === 'mare' || h.face === 'specchio') && h.z < STRAND - 100, reach: 400 }, source: 'Rygel et al. 2008', data: [{ label: 'su e giù del mare', value: 'da ≈ 40 a 120 m' }],
        text: 'Qui è caldo tutto l’anno, ma sul continente del sud ci sono calotte di ghiaccio. Quando crescono il mare si ritira, quando si sciolgono torna, a volte di decine di metri. Per questo nelle rocce del Carbonifero palude e mare si alternano, strato su strato, molte volte.' },
      { title: 'Perché insetti così grandi?', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.8 }, source: 'Snelling et al. 2026', data: [{ label: 'ossigeno', value: 'più del 26 %' }, { label: 'oggi', value: '21 %' }],
        text: 'La spiegazione classica è l’ossigeno: ce n’era più di oggi, e gli insetti respirano attraverso tubicini. Nel 2026 uno studio ha misurato quelli più fini, nei muscoli del volo: di solito occupano meno dell’1 % dello spazio, quindi non sono loro a impedire di crescere. La domanda è di nuovo aperta.' },
      { title: 'Un anno di 390 giorni', place: { sky: [-64, 27], r: 0.6 }, source: 'Wells 1963', data: [{ label: 'giorni in un anno', value: '≈ 390' }, { label: 'durata del giorno', value: '≈ 22 ore e mezza' }],
        text: 'Su un corallo di questo periodo John Wells contò circa 390 righe di crescita per anno, una al giorno. Nel Devoniano erano 400. Le maree sollevate dalla Luna frenano la Terra: i giorni si allungano, e in un anno ce ne stanno sempre meno.' },
    ],
    tour: [
      'Sigillaria', 'Dentro il ceppo', 'Hylonomus', 'Radici a stella', 'Lepidodendron', 'Un palo coperto di foglie', 'Felci con i semi', 'Il carbone di domani', 'Un bosco quasi muto', 'Arthropleura', 'Felci al posto dei giganti', 'Meganeura', 'Stenodictya', 'Il lago di Commentry', 'Calamites', 'Blatte prima delle blatte',
      'La foresta annegata', 'Euproops', 'Animali dentro i sassi', 'Il ghiaccio lontano', 'Bandringa', 'Tullimonstrum', 'Essexella',
    ],
    licence: 'Il luogo è inventato. Mette in fila Joggins in Nuova Scozia, Commentry in Francia e Mazon Creek in Illinois, che erano lontani fra loro e distano fino a 15 milioni di anni: in mezzo c’è la crisi delle grandi foreste. Commentry era un lago di montagna, non una radura vicino al mare. Che il mare abbia sommerso queste paludi è documentato; i tronchi morti ancora in piedi nella baia sono una ricostruzione. Colori e parti molli sono ipotesi. Di Meganeura si conoscono soprattutto le ali: corpo e modo di volare vengono dai parenti e dalle libellule. Le taglie di Stenodictya, Necymylacris ed Euproops sono stime. Le chiocciole di Joggins, grandi pochi millimetri, e gli adulti di Bandringa, che vivevano nei fiumi, non sono mostrati. Gli animali sono più fitti del normale.',
    sources: ['Carroll 1964, Journal of the Linnean Society of London, Zoology 45', 'Falcon-Lang 1999, Journal of the Geological Society 156', 'Davies et al. 2021, Journal of the Geological Society 179', 'Lhéritier et al. 2024, Science Advances 10', 'Boyce & DiMichele 2016, Review of Palaeobotany and Palynology 227', 'Rygel, Gibling & Calder 2004, Sedimentology 51', 'Thomas & Watson 1976, Geological Journal 11', 'Hetherington, Berry & Dolan 2016, PNAS 113', 'Falcon-Lang 2015, Review of Palaeobotany and Palynology 214', 'Sahney, Benton & Falcon-Lang 2010, Geology 38', 'Schubnel et al. 2021, Communications Biology 4', 'Nel et al. 2018, Scientific Reports 8', 'Kukalová 1970, Psyche 77', 'Schneider & Rößler 2023, Diversity 15', 'Snelling et al. 2026, Nature 653', 'DiMichele et al. 2007, Geology 35', 'Clements et al. 2019, Journal of the Geological Society 176', 'Bicknell et al. 2021, Geology 49', 'Sallan & Coates 2014, Journal of Vertebrate Paleontology 34', 'Mikami et al. 2023, Palaeontology 66', 'Plotnick, Young & Hagadorn 2023, Papers in Palaeontology 9', 'Rygel et al. 2008, Journal of Sedimentary Research 78', 'Montañez et al. 2016, Nature Geoscience 9', 'Richey et al. 2020, Climate of the Past 16', 'Glasspool & Scott 2010, Nature Geoscience 3', 'Wells 1963, Nature 197', 'Gough 1981, Solar Physics 74', 'Scotese & Wright 2018, PALEOMAP PaleoDEMs'],
  },
  sky: {
    sun: { az: 34, el: 47, radius: 0.268, irradiance: 19.4, tint: [1, 0.978, 0.925] },
    moon: { az: -64, el: 27, radius: 0.265, maria: 1, glow: 0, brightness: 6 },
    atmosphere: { rayleigh: [0.0058, 0.0135, 0.0331], rayleighH: 8, mie: [0.0118, 0.011, 0.0096], mieAbs: [0.0004, 0.0008, 0.0013], mieH: 1.5, g: 0.77, ozone: [0.0007, 0.0021, 0.0001] },
    clouds: { base: 0.95, top: 4.2, coverage: 0.38, density: 1.15, scale: 1.5, cirrus: 0.1, tint: [1, 1, 1], hole: 0, glow: [0, 0, 0], fade: 0.03 },
    groundAlbedo: [0.06, 0.075, 0.035], stars: 0, halo: 0, wind: 0.007,
  },
  layers: ['sabbia', 'sottobosco', 'arenaria', 'tappeto'],
  emissive: [],
  layer: {
    scale: [2.2, 2.1, 5.5, 2.3], disp: [0.03, 0.1, 0.5, 0.05], rough: [1, 1, 1, 1], normal: [1, 1.3, 1.2, 1.1],
    tint: [[2.0, 3.1, 6.4], [1, 1, 1], [2.1, 3.4, 6.5], [0.62, 0.7, 0.62]],
  },
  lavaColor: [0, 0, 0],
  glsl: {
    weights: /* glsl */ `
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ // Nel bosco lettiera, in radura terra e tappeti verdi, sotto il mare fango; roccia solo dove la riva è ripida.
  float ns=vnoise(p*.23)-.5, land=smoothstep(.06,.3,h), rk=smoothstep(.62,.45,n.y+ns*.1);
  float lt=smoothstep(.12,.5,max(mk.g,max(.5*mk.b,.3*land))+(fbm(p*.9)-.5)*.5)*land; vec4 w=mix(vec4(1.-lt,lt,0.,0.),vec4(0.,0.,1.,0.),rk);
  return mix(w,vec4(0.,0.,0.,1.),smoothstep(.3,.95,max(mk.b,.55*mk.a*land)*mix(1.,.85,land)+(fbm(p*1.3)-.5)*.7)*(1.-rk)*(1.-lt*.6)); }`,
    surface: /* glsl */ `
float ripple(vec2 p, float w){ float x=p.y/w+.9*fbm(p*.42)*1.6+.35*vnoise(p*1.7), f=fract(x); return smoothstep(0.,.62,f)*smoothstep(1.,.62,f); }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float y=p0.y, land=smoothstep(.0,.26,y), sub=smoothstep(0.,-.25,y), soft=b.x+b.w*.6, wood=mk.g*land, near=smoothstep(26.,7.,dist);
  // Fango nero di torba nel bosco, terra bruna in radura, limo grigio nella baia.
  float l0=lum(s.alb), n0=fbm(p*.12); vec3 peat=mix(vec3(.13,.088,.058),vec3(.075,.054,.038),n0), earth=mix(vec3(.25,.172,.105),vec3(.17,.125,.08),n0), silt=mix(vec3(.4,.36,.28),vec3(.3,.285,.225),n0);
  vec3 soil=mix(mix(peat,earth,max(mk.a,smoothstep(60.,10.,p.y)*land)),silt,smoothstep(8.,-14.,p.y)); s.alb=mix(s.alb,l0*soil,.94*(1.-b.y));
  if(b.y>0.){ float l1=lum(t[1].alb), g=smoothstep(.42,.7,fbm(p*.5+9.)+.3*mk.b); vec3 dead=mix(vec3(.92,.58,.34),vec3(.62,.43,.29),fbm(p*.8+4.)); s.alb=mix(s.alb,mix(l1*dead,t[1].alb*vec3(.75,.85,.5),g*.75)*.72,b.y*.96); }
  if(b.z>0.) s.alb=mix(s.alb,lum(t[2].alb)*vec3(.62,.46,.3),b.z*.9);
  // Muschi ed epatiche: ovunque sotto gli alberi, a chiazze larghe in radura; molto lontano il bosco si legge solo come colore.
  float k1=fbm(p*1.7+3.), k3=vnoise(p*31.), g=smoothstep(.4,.76,mk.b*.55+(k1-.5)*.9+.33*wood+.5*mk.a)*land*smoothstep(.5,.8,s.gn.y); if(g>0.){ vec3 gc=mix(vec3(.03,.06,.012),vec3(.078,.112,.024),k1)*mix(1.,.6+.65*k3,smoothstep(11.,2.5,dist)); s.alb=mix(s.alb,gc,g*.82); s.sss+=vec3(.03,.05,.012)*g; }
  float far=smoothstep(240.,620.,dist)*land*smoothstep(.45,.8,s.gn.y); if(far>0.){ float c=vnoise(p*.11)*.6+vnoise(p*.31)*.4; s.alb=mix(s.alb,mix(vec3(.02,.034,.012),vec3(.05,.074,.022),c),far*.94); s.rough=mix(s.rough,1.,far); s.n=normalize(s.n+far*.5*vec3(vnoise(p*.11+3.)-.5,0.,vnoise(p*.11+8.)-.5)); }
  // Sotto gli alberi il suolo è torba scura e si vede meno cielo.
  s.alb*=mix(1.,.74,wood*(1.-far));
  skyV*=mix(1.,.46,wood*(1.-far)); s.ao*=mix(1.,.85,wood);
  float rp=near*soft*sub*(1.-.7*b.w)*smoothstep(-6.,-16.,p.y);
  if(rp>.01){ float e=.012, wv=mix(.09,.17,smoothstep(-2.,-6.,y)), r0=ripple(p,wv); vec2 gr=vec2(ripple(p+vec2(e,0),wv)-r0,ripple(p+vec2(0,e),wv)-r0)/e; float a=.014*rp*smoothstep(.2,.55,vnoise(p*.17+3.)); s.n=normalize(s.n-vec3(gr.x,0.,gr.y)*a); s.ao*=mix(1.,.76+.24*r0,rp); s.alb*=mix(1.,.88+.2*r0,rp*.8); }
  // Sul fondo: foglie e schegge di corteccia portate dai fiumi, più fitte vicino a riva.
  if(sub>.2&&dist<16.){ for(int i=0;i<2;i++){ float k0=i==0?9.:21.; vec2 q=p*k0+float(i)*31.,c=floor(q),h=hash22(c),k=hash22(c+71.),o=fract(q)-.5-(h-.5)*.4; float a=k.x*6.283; vec2 u=vec2(cos(a)*o.x+sin(a)*o.y,(cos(a)*o.y-sin(a)*o.x)*(3.+6.*k.y)); float sh=step(mix(.5,.86,smoothstep(-10.,-90.,p.y)),h.x)*smoothstep(.4,.33,length(u)); s.alb=mix(s.alb,mix(vec3(.05,.035,.02),vec3(.12,.075,.035),h.y)*(.7+.5*k.y),sh*sub*.85*smoothstep(16.,4.,dist)); } }
  if(b.w>0.){ float k=fbm(p*.7+3.); vec3 film=mix(vec3(.11,.095,.045),vec3(.15,.115,.06),smoothstep(.35,.65,k)); s.alb=mix(s.alb,film*(.45+1.1*t[3].h),b.w*.75*sub); }
  float tide=.12+(fbm(p*.22)-.5)*.18, wet=max(smoothstep(tide+.24,tide-.1,y),smoothstep(.35,.8,mk.b+(n0-.5)*.5)*.7*land); s.alb*=mix(1.,.55,wet*(1.-g*.5)); s.rough=mix(s.rough,.28,wet*.8*(1.-g)); s.f0=mix(s.f0,.026,wet*(1.-g)); s.n=normalize(mix(s.n,s.gn,wet*(1.-sub)*.3)); s.ao=mix(s.ao,1.,sub*.4); s.rough=mix(s.rough,.95,sub); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan), y=vW.y, sub=smoothstep(-.05,-.5,y), wet=smoothstep(.35,.02,y+(vnoise(vW.xz*2.1)-.5)*.2);
  vec3 c=mix(vec3(.24,.19,.14),vec3(.2,.18,.15),step(.6,vVar.y))*(.35+.8*l)*(.6+.85*dA.a); float n1=fbm(vW.xz*2.3+y*1.7);
  c=mix(c,vec3(.05,.08,.02)*(.4+1.1*dA.a),smoothstep(.3,.6,n1+.3*s.n.y)*(1.-sub)*(.6+.4*mk.g)); c=mix(c,vec3(.1,.09,.05)*(.4+1.2*dA.a),smoothstep(.3,.7,s.n.y*.5+n1*.7)*sub*.8); s.alb=c*mix(1.,.55,wet); s.rough=mix(.85,.28,wet*(1.-sub)); if(sub<.5) s.ao*=mix(1.,.7,mk.g);
  s.alb=mix(s.alb,vec3(.08,.055,.035)*(.5+.7*dA.a),smoothstep(.1,0.,above+(vnoise(vW.xz*6.)-.5)*.08)*.6); }`,
  },
  // Una palude di fango: quasi nessuna pietra.
  rocks: {
    models: ['namaqualand_boulder_02', 'namaqualand_boulder_05', 'rock_07'],
    count: 1600, size: [0.12, 0.5], power: 3, sink: 0.5, tilt: 0.16,
    chance: (s) => (s.h > 0.2 && s.h < 6 ? 0.02 : 0),
    pebbles: { models: ['namaqualand_boulder_05', 'namaqualand_boulder_03'], density: 0.4, size: [0.012, 0.05], chance: (s) => (Math.abs(s.h) < 0.3 ? 0.05 : 0.01) },
  },
  // Alberi a grandezza vera; il fusto ferma chi cammina, la chioma fa ombra.
  stands: [
    { species: 'lepidodendro', count: 9000, size: [21, 33], shapes: 4, gap: 6.4, bias: 0.24, solid: { r: 0.022, top: 1 }, chance: (s) => (land(s) && s.h > 0.36 ? M(s, 1) * 0.8 * edge(s) * (1 - 0.5 * M(s, 3)) : 0) },
    { species: 'sigillaria', count: 12000, size: [10, 21], shapes: 5, gap: 5, bias: 0.32, solid: { r: 0.031, top: 1 }, chance: (s) => (land(s) ? (s.z > GLADE.z ? 0.75 : 0.4) * M(s, 1) * edge(s) : 0) },
    { species: 'palo', count: 12000, size: [2, 7], shapes: 3, gap: 3, bias: 0.55, solid: { r: 0.024, top: 1 }, chance: (s) => (land(s) ? 0.32 * (0.25 + M(s, 1)) * (1 - M(s, 3)) * (Math.hypot(s.x, s.z - 60) < 260 ? 1 : 0.1) : 0) },
    { species: 'psaronius', count: 9000, size: [4.5, 9.5], shapes: 4, gap: 5.2, bias: 0.42, solid: { r: 0.05, top: 0.75 }, chance: (s) => (land(s) && mere(s) > 1.25 ? (Math.hypot(s.x - GLADE.x, s.z - GLADE.z) < GLADE.r * 1.7 ? 0.55 * (1 - M(s, 1)) * (1 - 0.72 * Math.max(0, M(s, 3) * 2 - 1)) : s.z < GLADE.z ? 0.4 * edge(s) : 0.02) : 0) },
    { species: 'medullosa', count: 16000, size: [2.2, 4.8], shapes: 4, gap: 2.8, bias: 0.55, solid: { r: 0.03, top: 0.6 }, within: { x: 0, z: 90, r: 230 }, chance: (s) => (land(s) ? 0.42 * (0.2 + M(s, 1)) * (1 - 0.9 * M(s, 3)) + 0.3 * M(s, 2) * (1 - M(s, 3)) : 0) },
    // Le calamiti stanno con i piedi quasi in acqua: attorno al lago, alle pozze, lungo la riva della baia.
    { species: 'calamite', count: 42000, size: [3.5, 11], shapes: 4, gap: 1.5, bias: 0.4, solid: { r: 0.017, top: 1 }, within: { x: 0, z: 70, r: 240 }, chance: (s) => (s.h > -0.12 && s.h < 0.46 && s.slope < 0.7 && s.z > STRAND - 6 ? Math.min(0.85, 0.12 + 0.75 * Math.max(0, s.field.maskAt(s.x * 1.7, s.z * 1.7, 2) - 0.3)) : 0) },
    { species: 'ceppo', at: STUMPS, count: 0, size: [0.95, 1.25], shapes: 3, gap: 1, bias: 1, solid: { r: 0.44, top: 0.85 }, chance: () => 1 },
    { species: 'caduto', count: 5000, size: [3, 8], shapes: 3, gap: 5, bias: 0.8, align: 0.9, chance: (s) => (land(s) ? 0.12 + 0.2 * M(s, 1) - 0.1 * M(s, 3) : s.h < -0.2 && s.h > -4 && s.slope < 0.4 ? 0.2 : 0) },
    { species: 'affogato', count: 9000, size: [3, 15], shapes: 5, gap: 4.4, bias: 0.5, solid: { r: 0.036, top: 0.92 }, chance: (s) => (s.h < -0.15 && s.h > -2.6 && s.z < STRAND + 6 ? 0.85 * M(s, 1) : 0) },
  ],
  sea: { level: SEA_LEVEL, wind: 0.32, height: 0.22, surf: 0.05, swash: 0.006, absorb: [0.24, 0.17, 0.24], scatter: [0.026, 0.04, 0.026], dive: { caustics: 0.75, exposure: 1.95 },
    murk: { from: 20, to: -70, absorb: [0.34, 0.48, 0.86], scatter: [0.04, 0.029, 0.013] } },
  life: [
    { species: 'felce', habit: 'fisso', size: [0.4, 1.35], density: 1.5, shapes: 4, bias: 1, chance: (s) => (land(s) ? Math.min(1, 0.12 + 1.1 * M(s, 2) ** 1.5 + 0.18 * M(s, 1) + 0.12 * M(s, 3)) * trodden(s) : 0) },
    { species: 'paglia', habit: 'fisso', size: [0.6, 1.2], density: 1.7, shapes: 3, bias: 1.3, chance: (s) => (land(s) ? 0.85 * M(s, 1) + 0.06 : 0) },
    { species: 'epatica', habit: 'fisso', size: [0.06, 0.17], density: 3.6, shapes: 4, bias: 2, chance: (s) => (land(s) && s.h < 3 ? Math.min(1, 0.7 * M(s, 2) + 0.3 * M(s, 3) + 0.05) * trodden(s) : 0) },
    // A terra: chi abita i ceppi, il gigante del bosco rado, le blatte nella lettiera.
    { species: 'hylonomus', habit: 'cammina', size: [0.18, 0.24], bias: 2.2, homes: STUMPS.flatMap((s, i) => [0, 2.3].slice(0, i < 3 ? 2 : 1).map((a) => ({ x: s.x + 0.95 * Math.cos(i * 1.7 + a), z: s.z + 0.95 * Math.sin(i * 1.7 + a) }))), members: 1, spread: [0, 0], height: [0, 0], speed: 0.13, range: 1.7, berth: 1.25, agility: 3.4, beat: 4.6, shy: true },
    { species: 'arthropleura', habit: 'cammina', size: [2, 2.5], bias: 2.4, homes: WANDER, members: 1, spread: [0, 0], height: [0, 0], speed: 0.34, range: 10, berth: 1.8, agility: 0.6, beat: 12.5 },
    { species: 'necymylacris', habit: 'striscia', size: [0.03, 0.048], density: 0.2, chance: (s) => (land(s) ? 0.25 + 0.6 * M(s, 1) : 0) },
    // In aria, solo dove non ci sono rami in cui rompere le ali.
    { species: 'meganeura', habit: 'vola', size: [0.38, 0.42], bias: 2.6, homes: [{ x: 8, z: 82 }, { x: 14, z: 66 }, { x: 24, z: 60 }, { x: -6, z: 70 }, { x: 6, z: 56 }], members: 1, spread: [0, 0], height: [1.1, 4.2], speed: 4.2, range: 15, berth: 2, agility: 2.8, beat: 9, glide: 0.42 },
    { species: 'stenodictya', habit: 'vola', size: [0.048, 0.056], bias: 4, homes: Array.from({ length: 14 }, (_, i) => ({ x: MERE.x + (MERE.r + 1.6 + (i % 3)) * Math.cos(i * 0.449 + 1), z: MERE.z + (MERE.r + 1.6 + (i % 3)) * Math.sin(i * 0.449 + 1) })), members: 1, spread: [0, 0], height: [0.5, 1.7], speed: 0.75, range: 2.6, berth: 0.8, agility: 2.4, beat: 8, glide: 0.2 },
    // Nella baia, dopo gli ultimi tronchi: torbida, bassa, piena di piccoli.
    { species: 'euproops', habit: 'striscia', size: [0.022, 0.045], density: 0.5, chance: (s) => (shallows(s) && s.z < STRAND + 14 ? 0.9 : s.h < -0.4 && s.h > -1.4 && s.z < STRAND && s.slope < 0.4 ? 0.35 : 0) },
    { species: 'essexella', habit: 'fisso', size: [0.05, 0.13], density: 4, shapes: 4, bias: 2.4, chance: (s) => (bay(s) && s.h > -5 && s.slope < 0.4 ? 0.9 * M(s, 2) ** 1.5 : 0) },
    { species: 'bandringa', habit: 'nuota', size: [0.1, 0.15], bias: 3, homes: [[2, -74], [-15, -80], [17, -84], [-4, -96], [30, -93], [-28, -94], [9, -106], [6, -87], [-10, -103]].map(([x, z]) => ({ x: x!, z: z! })), members: 5, spread: [1.6, 0.18], height: [0.22, 0.6], speed: 0.22, range: 9, berth: 1.2, agility: 0.9, beat: 1.5 },
    { species: 'tullimonstrum', habit: 'nuota', size: [0.12, 0.33], bias: 3, homes: [[7, -80], [-7, -84], [21, -92], [-20, -98], [2, -100], [12, -112], [-34, -88], [38, -84], [5, -90], [-12, -90], [28, -104], [-6, -110]].map(([x, z]) => ({ x: x!, z: z! })), members: 1, spread: [0, 0], height: [0.3, 1], speed: 0.26, range: 7, berth: 1, agility: 1, beat: 1.1 },
  ],
  particles: [
    { kind: 'drift', count: 1500, box: [40, 14, 40], velocity: [0.22, 0.02, -0.1], turbulence: 0.5, size: [0.003, 0.009], color: [0.95, 0.9, 0.7], emissive: 0 },
    { kind: 'drift', count: 6000, box: [16, 8, 16], velocity: [0.05, -0.012, 0.07], turbulence: 0.12, size: [0.0012, 0.005], color: [0.8, 0.74, 0.55], emissive: 0, inWater: true },
  ],
  post: {
    exposure: 0.42, adapt: 1.2, heat: 0,
    fog: { density: 0.00042, falloff: 0.008, base: 0, g: 0.77, mist: 0.0028, sky: 1 },
    grade: { slope: [1.012, 1.004, 0.97], power: [1.1, 1.08, 1.1], saturation: 1.12, bloom: 0.07, vignette: 0.42 },
  },
  storm: { lightning: 0, meteors: 0 },
  audio: { wind: 0.34, windTone: 460, sea: 0.13, shore: [0, -1], lava: 0, bubbling: 0, thunder: 0, creak: 0 },
  surfaceAt: (s) => (s.h < 0.03 && s.h > -1.7 ? 'acqua' : 'sabbia'),
  blocked: () => false,
};
