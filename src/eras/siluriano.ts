import { SEA_LEVEL } from './layout';
import type { EraDef, Fact, Site } from './types';

const M = (s: Site, c: 0 | 1 | 2 | 3) => s.field.maskAt(s.x, s.z, c);
/** Dove si è: la valle, la laguna chiusa dalla barra, il pendio oltre la barra. Il canale r cresce solo dalla barra in fuori. */
const land = (s: Site) => s.h > 0.26 && s.slope < 0.8;
const lagoon = (s: Site) => s.h < -0.22 && s.h > -2.5 && s.z < 6 && M(s, 0) < 0.02;
const open = (s: Site) => s.h < -2.6 && s.slope < 0.95;

/** I tre luoghi veri da cui viene tutto ciò che è vivo qui. */
const from = (value: string, note?: string): Fact => ({ label: 'trovato in', value, ...(note ? { note } : {}) });
const LUDFORD = from('Shropshire, Inghilterra'), BERTIE = from('New York e Ontario'), KUANTI = from('Qujing, Cina');

export const siluriano: EraDef = {
  id: 'siluriano',
  content: {
    eon: 'Siluriano', epithet: 'Verso la terra', span: '443,1 – 419,6 Ma', moment: '422 milioni di anni fa', scene: 'Una costa immaginaria, animali veri',
    intro: 'Questo posto non è mai esistito: unisce tre luoghi veri, che stavano su continenti diversi. La valle verde viene dall’Inghilterra, la laguna dal Nord America, il mare aperto dalla Cina. Piante e animali invece sono veri, e vissero a pochi milioni di anni l’uno dall’altro. Chinati a guardare: qui la terra è alta un dito.',
    facts: [
      { label: 'Dove siamo', value: 'in nessun luogo', note: 'mappa inventata; ogni scheda dice dove è stato trovato il fossile' },
      { label: 'Età dei fossili', value: '≈ 425 – 419 Ma', note: 'dal Ludlow al Pridoli, la fine del Siluriano' },
      { label: 'Durata del giorno', value: '≈ 22 ore', note: 'la misura più vicina: 22,06 ± 0,23 ore, 455 Ma' },
      { label: 'Luminosità del Sole', value: '96 %', note: 'rispetto a oggi' },
      { label: 'Ossigeno nell’aria', value: '> 16 %', note: 'almeno a tratti: lo dice il carbone di antichi incendi; oggi 21 %' },
      { label: 'Piante più alte qui', value: 'pochi centimetri', note: 'steli nudi, senza foglie né radici' },
      { label: 'Vertebrato più grande', value: '≈ 1 m', note: 'Megamastax, il maggiore conosciuto fino al Siluriano' },
      { label: 'Artropode più grande qui', value: '≈ 2 m', note: 'Acutiramus, uno scorpione di mare' },
    ],
    observations: [
      { title: 'Cooksonia', place: { thing: 'cooksonia', reach: 4 }, source: 'Edwards et al. 1986', data: [from('Galles, e nelle rocce della laguna in Nord America'), { label: 'altezza', value: 'pochi centimetri' }],
        text: 'Steli verdi che si dividono sempre in due, senza foglie né fiori. In cima ogni ramo porta un cappuccio pieno di spore. Sulla superficie ci sono già gli stomi, i pori con cui le piante di oggi respirano senza seccarsi. Tieni premuto C, o B sul controller, e guardale da vicino.' },
      { title: 'Il verde che non si vede nei fossili', place: { thing: 'epatica', reach: 4 }, source: 'Boyce 2008',
        text: 'Le Cooksonia più sottili hanno steli troppo stretti per nutrirsi da sole. Forse restavano attaccate per tutta la vita a una pianta madre piatta, stesa sul suolo umido, che non si è conservata. Questa crosta verde la immagina così, simile alle epatiche.' },
      { title: 'Un centopiedi', place: { thing: 'centopiede', reach: 4 }, source: 'Shear, Jeram & Selden 1998', data: [LUDFORD],
        text: 'Fra i primi animali di terra di cui abbiamo i resti: frammenti di zampe a sezione pentagonale, con gli spigoli seghettati. Somigliano a quelle delle scutigere, i centopiedi dalle zampe lunghissime che oggi girano nelle case. Un predatore, quindi: qualcuno da mangiare c’era già.' },
      { title: 'Kampecaris', place: { thing: 'kampecaride', reach: 3 }, source: 'Brookfield et al. 2020', data: [from('Kerrera, Scozia; parenti anche a Ludford Lane'), { label: 'lunghezza', value: '2 – 3 cm' }, { label: 'età', value: '≈ 425 Ma' }],
        text: 'Un parente dei millepiedi, con il capo ovale diviso a metà, dieci anelli con le zampe e la coda gonfia. Quello scozzese è fra i più antichi animali di terra datati con precisione. Nei millepiedi il cibo è materia vegetale morta: dove ci sono loro, si forma il primo suolo.' },
      { title: 'Un aracnide che non puoi vedere', place: { on: (h) => h.face === 'suolo' && h.h > 0.26 && h.h < 1.6, reach: 5 }, source: 'Dunlop 1996', data: [LUDFORD],
        text: 'Fra piante così viveva anche un trigonotarbide, parente dei ragni ma senza seta. È il più antico aracnide conosciuto che non sia uno scorpione. È lungo pochi millimetri: qui non c’è, perché a grandezza vera non lo troveresti.' },
      { title: 'Colline di nessuno', place: { on: (h) => h.face === 'suolo' && h.h > 9 }, source: 'Jeram, Selden & Edwards 1990',
        text: 'Queste alture non corrispondono a nessuna carta. Dei luoghi veri abbiamo pochi metri di roccia: a Ludford Lane, vicino a Ludlow, uno strato di sabbia e ossicini ha conservato gli animali di terra. Non dice che forma avesse il paesaggio attorno.' },
      { title: 'Euripteridi', place: { thing: 'eurypterus', reach: 9 }, source: 'Vrazo, Brett & Ciurca 2017', data: [BERTIE, { label: 'lunghezza più comune', value: '13 – 23 cm' }],
        text: 'Li chiamano scorpioni di mare. Eurypterus cammina sul fondo e usa le ultime zampe, larghe come remi, per staccarsi e nuotare. Le rocce della laguna ne contengono a migliaia, quasi tutti mute vuote: forse si radunavano a riva per cambiare guscio e accoppiarsi.' },
      { title: 'Quanto è salata?', place: { on: (h) => h.face === 'mare' && h.z > -92 && h.h > -2.6 && h.h < -0.25, reach: 90 }, source: 'Larson & Briggs 2023', data: [BERTIE],
        text: 'Non c’è accordo. Nelle rocce restano le impronte di cristalli di sale, segno di acqua che evaporava fino a diventare salamoia. Ma gli animali fanno pensare a un mare quasi normale. Forse la laguna cambiava spesso, e gli euripteridi arrivavano nei momenti buoni.' },
      { title: 'Nerepisacanthus', place: { thing: 'nerepisacanthus', reach: 7 }, source: 'Burrow & Rudkin 2014', data: [BERTIE, { label: 'lunghezza dell’esemplare', value: '≈ 11 cm' }],
        text: 'Un pesce con le mascelle, irto di spine diritte davanti a quasi ogni pinna. Lo conosciamo da un solo esemplare quasi intero, forse giovane. Nel 2014 era il solo così completo, nel suo gruppo, prima del Devoniano. La coda nella roccia non si legge bene: qui è ricostruita dai parenti.' },
      { title: 'Alghe', place: { thing: 'alga', reach: 6 }, source: 'Burrow & Rudkin 2014', data: [BERTIE],
        text: 'Ciuffi di filamenti sul fango chiaro della laguna. Le stesse rocce conservano gusci dritti di cefalopodi, Cooksonia portate dalla corrente e un naraoiide, fra gli ultimi di una stirpe di artropodi molli nata nel Cambriano.' },
      { title: 'Le stromatoliti sono ancora qui', place: { thing: 'stromatolite', reach: 14 }, source: 'Vrazo, Brett & Ciurca 2017', data: [BERTIE],
        text: 'Le hai viste nell’Archeano, tre miliardi di anni fa. Oggi che il mare è pieno di animali che le brucano resistono soprattutto dove la vita è difficile. Molti strati con euripteridi stanno accanto a cupole di microbi come queste, che chiudono la laguna.' },
      { title: 'Acutiramus', place: { thing: 'acutiramus', reach: 20 }, source: 'Anderson et al. 2014', data: [BERTIE, { label: 'lunghezza', value: '≈ 2 m' }],
        text: 'Un gigante appiattito e slanciato, con due pinze armate di denti protese davanti al capo. Gli occhi sono grandi ma ci vedono peggio di quelli di Eurypterus: forse cacciava con poca luce, e si accontentava di prede molli o dal guscio sottile.' },
      { title: 'Oltre la barra, un altro continente', place: { on: (h) => (h.face === 'mare' || h.face === 'specchio') && h.h < -2.6, reach: 400 }, source: 'Choo et al. 2014', data: [KUANTI],
        text: 'Hai appena cambiato oceano. Gli animali da qui in avanti vengono da Qujing, nel sud della Cina, che allora era un continente per conto suo. È uno dei pochi posti al mondo in cui pesci con le mascelle così antichi si sono conservati quasi interi.' },
      { title: 'Guiyu', place: { thing: 'guiyu', reach: 10 }, source: 'Zhu et al. 2009', data: [KUANTI, { label: 'esemplare, senza la coda', value: '26 cm' }],
        text: '«Pesce fantasma», in cinese. Fino al 2026 era il più antico pesce osseo quasi completo; poi è arrivato Eosteus, tre centimetri e 436 milioni di anni. Guiyu sta sul ramo dei pesci polmonati e di chi avrà quattro zampe, ma ha ancora spine da squalo e scaglie lucide come smalto.' },
      { title: 'Megamastax', place: { thing: 'megamastax', reach: 16 }, source: 'Choo et al. 2014', data: [KUANTI, { label: 'lunghezza stimata', value: '≈ 1 m' }, { label: 'mandibola', value: '≈ 17 cm' }],
        text: 'Il più grande vertebrato conosciuto del Siluriano. Ha denti a cono sul bordo, per afferrare, e denti larghi e tondi all’interno, per schiacciare: poteva mangiare prede con il guscio. È il primo vertebrato che sembri stare in cima alla catena alimentare.' },
      { title: 'Entelognathus, la prima faccia', place: { thing: 'entelognathus', reach: 7 }, source: 'Zhu et al. 2013', data: [KUANTI, { label: 'lunghezza', value: '> 20 cm' }],
        text: 'Corazzato come un placoderma, ma con una bocca nuova: le stesse ossa che formano la tua, mascella, premascella e mandibola. Prima si pensava che quelle ossa fossero nate con i pesci ossei. Questo animale mostra che c’erano già.' },
      { title: 'Coralli costruttori', place: { thing: 'favo', reach: 7 }, source: 'Copper 2002',
        text: 'Dopo la glaciazione che ha chiuso l’Ordoviciano, il mondo si è scaldato e le scogliere sono tornate più grandi. A costruirle sono i coralli tabulati, come queste cupole a cellette, e spugne dallo scheletro massiccio. Arrivano fino a latitudini oggi troppo fredde.' },
      { title: 'Coralli solitari', place: { thing: 'corno', reach: 4 }, source: 'Copper 2002',
        text: 'Un polipo solo, in un calice di calcite che cresce a forma di corno. I coralli rugosi sono in piena fioritura e insieme ai tabulati dominano le scogliere calde. Spariranno tutti, gli uni e gli altri, alla fine del Permiano.' },
      { title: 'Brachiopodi', place: { thing: 'brachiopode', reach: 5 }, source: 'Cai, Zhao & Zhu 2020', data: [KUANTI],
        text: 'Due valve e, dentro, una corona di tentacoli che filtra l’acqua. Le rocce dei pesci di Qujing ne sono ricche. A dire quanti anni hanno quelle rocce, però, sono soprattutto i conodonti: dentini microscopici di animali simili ad anguille.' },
      { title: 'Aria che può bruciare', place: { on: (h) => h.face === 'cielo' && h.dir.y > 0.86 }, source: 'Glasspool & Gastaldo 2022', data: [{ label: 'ossigeno, a tratti', value: '> 16 %' }],
        text: 'In rocce di questo periodo, in Galles e in Polonia, c’è carbone di legna: i resti dei primi incendi. Il fuoco non si propaga se l’ossigeno è sotto il 16 %. A bruciare erano soprattutto nematofite, organismi misteriosi, forse funghi, più grandi di qualsiasi pianta.' },
      { title: 'La Luna', place: { sky: [-60, 26], r: 0.6 }, source: 'Zhou et al. 2022', data: [{ label: 'distanza, 455 Ma', value: '≈ 371.000 km' }, { label: 'durata del giorno, 455 Ma', value: '22,06 ± 0,23 ore' }],
        text: 'Per il Siluriano non c’è una misura diretta: la più vicina è di 33 milioni di anni prima. Uno studio sul Devoniano trova che le maree hanno frenato la Terra meno del previsto, quindi da allora il giorno dev’essere cambiato di poco.' },
    ],
    tour: ['Cooksonia', 'Il verde che non si vede nei fossili', 'Un centopiedi', 'Kampecaris', 'Un aracnide che non puoi vedere', 'Colline di nessuno', 'Quanto è salata?', 'Euripteridi', 'Alghe', 'Nerepisacanthus', 'Le stromatoliti sono ancora qui', 'Acutiramus', 'Oltre la barra, un altro continente', 'Entelognathus, la prima faccia', 'Coralli costruttori', 'Coralli solitari', 'Brachiopodi', 'Guiyu', 'Megamastax'],
    licence: 'Il luogo è inventato. Mette in fila Ludford Lane in Inghilterra, la laguna Bertie fra New York e Ontario e il mare di Qujing in Cina: allora stavano su continenti separati, e nessuno ha mai potuto camminare dall’uno all’altro. Anche le età non coincidono, ma stanno entro pochi milioni di anni. I colori sono ipotesi. Del centopiedi abbiamo solo pezzi di zampa, di Megamastax soprattutto mascelle e capo: il resto viene dai parenti. La crosta verde ai piedi di Cooksonia non si è conservata. L’acqua è limpida ovunque e gli animali sono più fitti del normale.',
    sources: ['Edwards et al. 1986, Nature 323', 'Edwards 1979, Palaeontology 22', 'Boyce 2008, Paleobiology 34', 'Jeram, Selden & Edwards 1990, Science 250', 'Shear, Jeram & Selden 1998, American Museum Novitates 3231', 'Dunlop 1996, Palaeontology 39', 'Brookfield et al. 2020, Historical Biology', 'Vrazo, Brett & Ciurca 2017, Paleobiology 43', 'Larson & Briggs 2023, Journal of Paleontology 97', 'Burrow & Rudkin 2014, PLoS ONE 9', 'Anderson et al. 2014, Biology Letters 10', 'Bicknell, Kenny & Plotnick 2023, American Museum Novitates 4004', 'Zhu et al. 2009, Nature 458', 'Zhu et al. 2012, PLoS ONE 7', 'Zhu et al. 2013, Nature 502', 'Choo et al. 2014, Scientific Reports 4', 'Lu et al. 2026, Nature 651', 'The oldest articulated bony fish from the early Silurian period, 2026, Nature 651', 'Cai, Zhao & Zhu 2020, Vertebrata PalAsiatica', 'Copper 2002, SEPM Special Publication 72', 'Glasspool & Gastaldo 2022, Geology', 'Zhou et al. 2022, Geophysical Research Letters 49', 'Zeeden et al. 2023, Earth and Planetary Science Letters 621', 'Gough 1981, Solar Physics 74', 'Scotese & Wright 2018, PALEOMAP PaleoDEMs'],
  },
  sky: {
    sun: { az: 48, el: 39, radius: 0.27, irradiance: 19.4, tint: [1, 0.982, 0.945] },
    moon: { az: -60, el: 26, radius: 0.268, maria: 1, glow: 0, brightness: 7 },
    atmosphere: { rayleigh: [0.0058, 0.0135, 0.0331], rayleighH: 8, mie: [0.0058, 0.0055, 0.005], mieAbs: [0.0003, 0.0006, 0.001], mieH: 1.3, g: 0.78, ozone: [0.0006, 0.0017, 0.00008] },
    clouds: { base: 1.1, top: 3.3, coverage: 0.17, density: 1.1, scale: 1.3, cirrus: 0.16, tint: [1, 1, 1], hole: 0, glow: [0, 0, 0], fade: 0.03 },
    groundAlbedo: [0.13, 0.15, 0.09], stars: 0, halo: 0, wind: 0.008,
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
vec4 layerWeights(vec2 p, float h, vec3 n, vec4 mk){ // Limo e fango in piano, siltiti a strati dove il pendio è ripido, tappeti dove l'acqua ristagna.
  float ns=vnoise(p*.23)-.5, st=smoothstep(.84,.64,n.y+ns*.1), rk=max(st,smoothstep(.42,.7,mk.a+ns*.4+(vnoise(p*1.4)-.5)*.3));
  vec4 w=mix(vec4(1.,0.,0.,0.),vec4(0.,1.-st,st,0.),rk); return mix(w,vec4(0.,0.,0.,1.),smoothstep(.2,.85,mk.b+(fbm(p*1.3)-.5)*.7)*(1.-rk*.6)); }`,
    surface: /* glsl */ `
float ripple(vec2 p, float w){ float x=p.y/w+.9*fbm(p*.42)*1.6+.35*vnoise(p*1.7), f=fract(x); return smoothstep(0.,.62,f)*smoothstep(1.,.62,f); }
void terrainSurface(inout Surf s, vec2 p, vec3 p0, vec3 wp, float dist, vec4 b, Tap t[4], vec4 mk, vec4 w, inout float sunV, inout float skyV){
  float y=p0.y, land=smoothstep(.02,.3,y), sub=smoothstep(0.,-.25,y), sea=smoothstep(-2.4,-3.6,y), rk=b.y+b.z, soft=b.x+b.w*.6;
  // Le scansioni sono rosse: a terra diventano fango bruno-oliva, in laguna fango di dolomia chiaro, al largo sabbia calcarea.
  float l0=lum(s.alb); vec3 mud=mix(vec3(.62,.5,.33),vec3(.5,.45,.33),fbm(p*.12)), lime=vec3(1.02,.98,.84); s.alb=mix(s.alb,l0*mix(lime,mud,land),.92);
  if(rk>0.){ float v=y+.02*p.x+.8*fbm(p*.03), bd=vnoise(vec2(v*4.1,2.)), far=smoothstep(12.,60.,y), h0=b.z>b.y?t[2].h:t[1].h; s.alb*=mix(vec3(1),mix(vec3(.55,.55,.5),vec3(1.05,.98,.85),bd)*(.6+.7*h0),(b.z*.95+b.y*.5)*(1.-far*.6));
    float fe=smoothstep(.3,.66,fbm(p*1.3+y)+.25*s.gn.y-.06)*sub, c1=vnoise(p*1.1+7.); vec3 cr=mix(vec3(.12,.115,.05),vec3(.2,.08,.06),smoothstep(.45,.62,c1)*sea); s.alb=mix(s.alb,cr*(.5+1.*h0),fe*rk*.8); }
  // Il verde: fitto dove è bagnato, a chiazze sul resto, un'ombra appena sulle colline.
  float k1=fbm(p*1.7+3.), k2=vnoise(p*9.), k3=vnoise(p*31.), g0=smoothstep(.22,.62,mk.g+(k1-.5)*.7+(k2-.5)*.22*smoothstep(40.,8.,dist));
  float hill=smoothstep(1.4,9.,y), g=max(g0,hill*.62*smoothstep(.3,.56,fbm(p*.045)+.35*(fbm(p*.4)-.5)))*land*smoothstep(.45,.75,s.gn.y);
  if(g>.0){ float cell=smoothstep(.0,.1,voro(wobble(p*7.),1.).x), nr=smoothstep(11.,2.5,dist); vec3 gc=mix(vec3(.034,.066,.013),vec3(.082,.112,.022),k1*.55+k2*.45); gc=mix(gc,vec3(.12,.1,.032),smoothstep(.58,.78,fbm(p*.6+21.))*.75); gc*=mix(1.,.62+.6*k3,nr)*mix(1.,.6+.45*cell,nr); gc=mix(gc,gc*vec3(1.15,.95,1.),hill);
    s.alb=mix(s.alb,gc*(.7+.6*t[3].h),g*.94); s.sss+=vec3(.035,.06,.012)*g; s.rough=mix(s.rough,.9,g); s.f0=mix(s.f0,.02,g); }
  // Nel fango nudo, crepe di disseccamento; vicino all'acqua tutto è bagnato.
  float bare=land*(1.-g)*soft*smoothstep(16.,4.,dist)*smoothstep(.95,.5,y); if(bare>.01){ vec3 v=voro(wobble(p*2.6),0.); float cr=smoothstep(.055,.0,v.x)*smoothstep(.35,.6,fbm(p*.35+5.)); s.alb*=1.-.55*cr*bare; s.ao*=1.-.4*cr*bare; }
  float near=smoothstep(26.,7.,dist), rp=near*soft*sub*(1.-.7*b.w)*(1.-.6*mk.g);
  if(rp>.01){ float e=.012, wv=mix(.09,.17,smoothstep(-2.,-6.,y)), r0=ripple(p,wv); vec2 gr=vec2(ripple(p+vec2(e,0),wv)-r0,ripple(p+vec2(0,e),wv)-r0)/e; float a=.017*rp*smoothstep(.2,.55,vnoise(p*.17+3.)+.3*sea); s.n=normalize(s.n-vec3(gr.x,0.,gr.y)*a); s.ao*=mix(1.,.76+.24*r0,rp); s.alb*=mix(1.,.88+.2*r0,rp*.8); }
  if(b.w>0.){ float k=fbm(p*.7+3.); vec3 film=mix(vec3(.13,.118,.055),vec3(.2,.15,.075),smoothstep(.35,.65,k)); s.alb=mix(s.alb,film*(.45+1.1*t[3].h),b.w*.8*sub); s.rough=mix(s.rough,.5,(1.-sub)*b.w*.4); }
  if(sea>.3&&dist<13.){ // Oltre la barra: tritume di gusci e di coralli.
    for(int i=0;i<2;i++){ float k0=i==0?66.:118.; vec2 q=p*k0+float(i)*31.,c=floor(q),h=hash22(c),k=hash22(c+71.),o=fract(q)-.5-(h-.5)*.4; float a=k.x*6.283; vec2 u=vec2(cos(a)*o.x+sin(a)*o.y,(cos(a)*o.y-sin(a)*o.x)*(1.4+2.2*k.y)); float r=length(u), sh=step(i==0?.76:.64,h.x)*smoothstep(.36,.26,r+.1*(vnoise(q*5.)-.5)); vec3 cc=mix(vec3(.42,.37,.28),vec3(.27,.2,.14),step(.45,h.y)); s.alb=mix(s.alb,cc*(.7+.5*h.y),sh*sea*(soft+.5*b.y)*smoothstep(13.,3.,dist)*.85*smoothstep(.25,.6,vnoise(p*.9)+.5*mk.g)); } }
  float tide=.2+(fbm(p*.22)-.5)*.3, wet=smoothstep(tide+.28,tide-.1,y); s.alb*=mix(1.,.6,wet*(1.-g*.5)); s.rough=mix(s.rough,.3,wet*.8*(1.-g)); s.f0=mix(s.f0,.026,wet*(1.-g)); s.n=normalize(mix(s.n,s.gn,wet*(1.-sub)*.35)); s.ao=mix(s.ao,1.,sub*.4); s.rough=mix(s.rough,.95,sub); }`,
    prop: /* glsl */ `
void propSurface(inout Surf s, vec3 scan, vec4 dA, float above, float dist, vec4 mk, vec4 nt){ float l=lum(scan), y=vW.y, sub=smoothstep(-.05,-.5,y), wet=smoothstep(.35,.02,y+(vnoise(vW.xz*2.1)-.5)*.2);
  if(vVar.w>.5){ // Stromatolite: film microbico in cima, carbonato laminato e consunto ai fianchi.
    float lam=vnoise(vec2(above*68./(1.+vVar.z)+vnoise(vW.xz*5.)*2.2,vVar.y*40.)), gr=dA.a; vec3 carb=mix(vec3(.24,.21,.155),vec3(.42,.385,.3),lam)*(.5+.75*gr), film=mix(vec3(.075,.075,.036),vec3(.15,.118,.055),smoothstep(.35,.7,fbm(vW.xz*4.+vVar.y*20.)))*(.5+1.1*gr); float top=smoothstep(.12,.62,s.gn.y+(gr-.5)*.7+(vnoise(vW.xz*7.)-.5)*.4); s.alb=mix(carb,film,top); s.rough=mix(.88,.55,top); s.sss=vec3(.07,.08,.04)*top; }
  else { vec3 c=mix(vec3(.36,.335,.27),vec3(.25,.245,.22),step(.6,vVar.y))*(.35+.8*l)*(.6+.85*dA.a); c*=mix(.8,1.12,vnoise(vec2(y*9.+vnoise(vW.xz)*2.,vVar.y*9.)));
    float n1=fbm(vW.xz*2.3+y*1.7), fe=smoothstep(.25,.7,s.n.y*.5+n1*.7+(dA.a-.5)*.4)*sub, c1=vnoise(vW.xz*2.6+vW.y*2.+vVar.y*50.); c=mix(c,mix(vec3(.13,.115,.05),vec3(.2,.13,.06),n1)*(.4+1.2*dA.a),fe*.85); c=mix(c,vec3(.24,.075,.07)*(.5+.9*dA.a),smoothstep(.55,.7,c1)*smoothstep(-2.4,-4.,y)*.8);
    c=mix(c,vec3(.055,.085,.022)*(.4+1.1*dA.a),smoothstep(.42,.72,n1+.3*s.n.y)*(1.-sub)*(.35+.6*mk.g)); s.alb=c; s.rough=.85; }
  s.alb*=mix(1.,.58,wet); s.rough=mix(s.rough,.28,wet*(1.-sub)); s.alb=mix(s.alb,mix(vec3(.15,.125,.08),vec3(.27,.25,.19),sub)*(.5+.7*dA.a),smoothstep(.1,0.,above+(vnoise(vW.xz*6.)-.5)*.08)*.6); }`,
  },
  rocks: {
    models: ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_05', 'namaqualand_boulder_06', 'rock_07', 'boulder_01'],
    count: 6000, size: [0.16, 1.7], power: 4.8, sink: 0.44, tilt: 0.16,
    chance: (s) => (s.slope > 1.2 ? 0 : s.h < -2.4 ? 0.01 + 0.42 * M(s, 3) : s.h < 0.2 ? 0 : s.h < 1.4 ? 0.014 : 0.02 + 0.25 * M(s, 3)),
    pebbles: { models: ['namaqualand_boulder_05', 'namaqualand_boulder_03'], density: 0.8, size: [0.015, 0.09], chance: (s) => (s.h < -2.4 ? 0.05 + 0.5 * M(s, 3) : s.h < 0.1 ? 0.03 : 0.07 * (1 - M(s, 1)) + 0.4 * M(s, 3)) },
  },
  // Fuori dai varchi, in colonie abbastanza rade da girarci attorno.
  stromatolites: { count: 26000, size: [0.16, 0.66], chance: (s) => (s.h < -0.95 || s.h > 0.1 || s.slope > 0.5 || s.z > -70 ? 0 : 0.8 * M(s, 1)) },
  sea: { level: SEA_LEVEL, wind: 0.5, height: 0.5, surf: 0.3, swash: 0.015, absorb: [0.125, 0.046, 0.044], scatter: [0.0065, 0.031, 0.036], dive: { caustics: 1.05, exposure: 1.75 } },
  // Taglie vere. Le densità sono quelle di un punto affollato: vedi la licenza.
  life: [
    { species: 'cooksonia', habit: 'fisso', size: [0.035, 0.07], density: 24, shapes: 5, bias: 1.7, chance: (s) => (land(s) && s.h < 5 ? Math.min(1, 1.6 * M(s, 1) * M(s, 1)) : 0) },
    { species: 'epatica', habit: 'fisso', size: [0.06, 0.17], density: 7, shapes: 4, bias: 2.2, chance: (s) => (land(s) && s.h < 9 ? Math.min(1, 1.2 * M(s, 1) + 0.05) : 0) },
    { species: 'alga', habit: 'fisso', size: [0.08, 0.24], density: 2.4, shapes: 4, bias: 2.4, chance: (s) => (lagoon(s) && s.h < -0.4 ? 0.02 + 0.9 * M(s, 2) : 0) },
    { species: 'favo', habit: 'fisso', size: [0.16, 0.7], density: 0.6, shapes: 4, bias: 2, chance: (s) => (open(s) ? Math.max(0.12 * M(s, 1), M(s, 3)) : 0) },
    { species: 'corno', habit: 'fisso', size: [0.06, 0.16], density: 1.2, shapes: 3, bias: 2.6, chance: (s) => (open(s) ? M(s, 1) * 0.7 : 0) },
    { species: 'brachiopode', habit: 'fisso', size: [0.1, 0.2], density: 1.5, shapes: 5, bias: 2.4, chance: (s) => (open(s) ? 0.04 + 0.6 * M(s, 1) : 0) },
    { species: 'centopiede', habit: 'striscia', size: [0.03, 0.05], density: 0.16, bias: 5, chance: (s) => (land(s) && s.h < 2.5 ? 0.3 + 0.7 * M(s, 1) : 0) },
    { species: 'kampecaride', habit: 'striscia', size: [0.02, 0.03], density: 0.45, bias: 6, chance: (s) => (land(s) && s.h < 2.5 ? 0.2 + 0.8 * M(s, 1) : 0) },
    { species: 'eurypterus', habit: 'striscia', size: [0.13, 0.23], density: 0.34, bias: 3.4, chance: (s) => (lagoon(s) && s.z > -96 ? 1 : 0) },
    { species: 'eurypterus', habit: 'nuota', homes: [{ x: 2, z: -48 }, { x: -26, z: -60 }, { x: 30, z: -66 }, { x: -64, z: -56 }, { x: 70, z: -60 }], members: 3, size: [0.14, 0.23], spread: [3, 0.35], height: [0.45, 0.9], speed: 0.3, range: 14, berth: 1.6, agility: 0.7, beat: 0.8, tilt: 0.25, bias: 3.4 },
    { species: 'nerepisacanthus', habit: 'nuota', homes: [{ x: 8, z: -52 }, { x: -20, z: -70 }, { x: 36, z: -58 }, { x: -58, z: -64 }], members: 9, size: [0.075, 0.115], spread: [1.3, 0.25], height: [0.45, 1], speed: 0.36, range: 12, berth: 1.8, agility: 1.1, beat: 2.3, bias: 4.4 },
    { species: 'acutiramus', habit: 'nuota', homes: [{ x: 24, z: -150 }, { x: -40, z: -156 }, { x: 74, z: -160 }], members: 1, size: [1.65, 2], spread: [0, 0], height: [0.45, 1.2], speed: 0.42, range: 20, berth: 3, agility: 0.32, beat: 0.42, tilt: 0.14, bias: 2.6 },
    { species: 'guiyu', habit: 'nuota', homes: [{ x: 6, z: -172 }, { x: -34, z: -186 }, { x: 44, z: -200 }, { x: 0, z: -226 }], members: 4, size: [0.27, 0.35], spread: [1.9, 0.3], height: [1, 2], speed: 0.5, range: 16, berth: 2.4, agility: 0.8, beat: 1.4, bias: 3 },
    { species: 'megamastax', habit: 'nuota', homes: [{ x: 14, z: -192 }, { x: -50, z: -214 }], members: 1, size: [0.92, 1.05], spread: [0, 0], height: [1.1, 2.6], speed: 0.72, range: 30, berth: 2.6, agility: 0.6, beat: 0.85, bias: 2.6 },
    { species: 'entelognathus', habit: 'nuota', homes: [{ x: 12, z: -160 }, { x: -22, z: -174 }, { x: 40, z: -186 }, { x: -2, z: -206 }], members: 3, size: [0.19, 0.23], spread: [1.6, 0.1], height: [0.5, 0.8], speed: 0.2, range: 9, berth: 1.6, agility: 0.7, beat: 1.2, bias: 3.6 },
  ],
  particles: [
    { kind: 'drift', count: 700, box: [46, 12, 46], velocity: [1, 0.04, -0.4], turbulence: 0.4, size: [0.003, 0.008], color: [0.95, 0.92, 0.84], emissive: 0 },
    { kind: 'drift', count: 5600, box: [18, 9, 18], velocity: [0.05, -0.012, 0.07], turbulence: 0.12, size: [0.0011, 0.0044], color: [0.86, 0.86, 0.78], emissive: 0, inWater: true },
  ],
  post: {
    exposure: 0.4, adapt: 1.05, heat: 0,
    fog: { density: 0.00016, falloff: 0.0045, base: 0, g: 0.76, mist: 0.0004, sky: 1 },
    grade: { slope: [1.01, 1, 0.985], power: [1.12, 1.1, 1.1], saturation: 1.12, bloom: 0.055, vignette: 0.4 },
  },
  storm: { lightning: 0, meteors: 0 },
  audio: { wind: 0.45, windTone: 400, sea: 0.5, shore: [0, -1], lava: 0, bubbling: 0, thunder: 0, creak: 0 },
  surfaceAt: (s) => (s.h < 0.03 && s.h > -1.7 ? 'acqua' : s.slope > 0.62 || (s.h < -2.4 && M(s, 3) > 0.42) ? 'roccia' : s.h > 3 && M(s, 3) > 0.4 ? 'ghiaia' : 'sabbia'),
  blocked: () => false,
};
