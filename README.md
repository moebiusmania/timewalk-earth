# Timewalk

Una passeggiata in prima persona sulla Terra antica, nel browser. Dall'orbita si scorre tutta la storia del pianeta, poi si scende in un'epoca e la si esplora a piedi, senza obiettivi. Contenuti in italiano, con le fonti.

## Le tappe

Il menu copre l'intera linea del tempo: tre eoni precambriani e i dodici periodi del Fanerozoico. Per ora si può scendere nelle prime nove.

| Epoca | Scena | Momento |
| --- | --- | --- |
| Adeano (4.600–4.000 Ma) | La prima crosta: lago di lava, vulcani, Luna vicina | 4.420 Ma |
| Archeano (4.000–2.500 Ma) | La costa delle stromatoliti: mare di ferro, sorgenti calde, ferro a bande | 3.430 Ma |
| Proterozoico (2.500–539 Ma) | Terra a palla di neve: mare gelato ai tropici, ghiacciaio, falesie rosse | 680 Ma |
| Cambriano (538,8–486,9 Ma) | Il mare di Chengjiang: dalla riva nuda si cammina fino al fondale, fra spugne, trilobiti, i primi pesci e un grande predatore | 518 Ma |
| Ordoviciano (486,9–443,1 Ma) | Il mare sopra il Nord America: da una riva con le prime piante si scende in un prato di gigli di mare, fra briozoi, coralli e grandi trilobiti, mentre passa *Endoceras*, lungo quasi sei metri | 450 Ma |
| Siluriano (443,1–419,6 Ma) | Una costa immaginaria, animali veri: da una valle di piante alte un dito si entra in una laguna di euripteridi, si scavalca una barra di stromatoliti e si scende in mare aperto fra i primi pesci con mascelle | 422 Ma |
| Devoniano (419,6–358,9 Ma) | Tre luoghi veri in un posto inventato: dalla prima foresta si segue un fiume torbido fino alla foce, si attraversa una soglia nel tempo e si scende in un estuario e poi su una scogliera di spugne e coralli | 380 Ma (365 Ma nel bosco) |
| Carbonifero (358,9–298,9 Ma) | Tre luoghi veri in un posto inventato: da una foresta di palude, con rettili nei ceppi cavi e un artropode lungo due metri e mezzo, si passa a una radura con un lago dove volano insetti larghi 70 cm, poi a una baia in cui il mare ha annegato il bosco | 310 Ma |
| Permiano (298,9–251,9 Ma) | Dall'inizio alla fine, camminando in avanti nel tempo: da una pianura rossa con *Dimetrodon* e anfibi dalla testa a boomerang si guada un fiume, si attraversano i boschi di *Glossopteris* fra branchi di erbivori e un predatore di tre metri, poi si scavalca la grande estinzione e si arriva fra tronchi morti e pochi superstiti | 255 Ma (275 Ma nella pianura, 252 Ma oltre la soglia) |

Siluriano, Devoniano, Carbonifero e Permiano non corrispondono a un luogo reale: i primi tre mettono in fila tre siti fossili ciascuno, il Permiano due (Texas e Karoo), e allora erano lontani fra loro. Il gioco lo dice nel titolo della scena, nel testo d'arrivo, nella scheda dati e nella riga «Trovato in» degli animali. Nel Devoniano i siti hanno anche età diverse (380 e 365 Ma) e si passa dall'una all'altra attraverso una soglia nel tempo. Nel Permiano le età sono tre e le soglie due: guadando il fiume si passa dal Texas di 275 Ma al Karoo di 255–253 Ma, e in fondo al bosco si arriva a dopo l'estinzione, 252 Ma.

Dove i dati mancano o la scena se ne discosta, la scheda dell'epoca lo dice alla voce «Licenza artistica».

**Licenze artistiche del pianeta nel menu:** prima di 1.000 Ma i continenti sono inventati, perché nessuna ricostruzione è affidabile; fra 600 e 1.000 Ma i contorni sono ricostruiti ma i rilievi no; tinte, vegetazione e limiti dei ghiacci sono indicativi; le nuvole sono quelle di oggi; rilievo e spessore dell'aria sono esagerati e la Luna non è in scala con la distanza (lo è il rapporto fra un'epoca e l'altra). Per il Cambriano (518 Ma) si usa il rilievo di 520 Ma e per il Siluriano (422 Ma) quello di 420 Ma, i più vicini disponibili. L’anello attorno al pianeta nell’Ordoviciano è un’ipotesi discussa: forma, larghezza e luminosità sono inventate (`ring` in `looks.ts` e nel cielo dell’epoca; a 0 o togliendolo sparisce). Le età mostrate per i periodi non ancora esplorabili sono provvisorie.

## Avvio

Servono [Bun](https://bun.sh) e un computer con una scheda video recente (WebGL 2). Gli schermi tattili per ora sono esclusi.

```sh
bun install
bun run dev      # http://localhost:5173
```

| Comando | Cosa fa |
| --- | --- |
| `bun run check` | controllo dei tipi |
| `bun run test` | test |
| `bun run build` | controllo dei tipi e versione di produzione in `dist/` |
| `bun run preview` | serve `dist/` |
| `bun run terrain [epoca]` | ricalcola i rilievi in `public/assets/terrain` |
| `bun run assets [layers\|rocks\|core]` | riscarica e prepara scansioni, massi e carota del menu |
| `bun run planet` | prepara le mappe del pianeta mancanti (la prima volta scarica circa 200 MB in `.cache`) |
| `bun run stills` | rifà i paesaggi d'arrivo (richiede `bun run dev` attivo) |
| `bun run shoot <cartella> <epoca>[:x,z,yaw,pitch[,alt[,fov[,passo]]]]` | scatti di controllo senza finestra; con `passo`, in m/s, presi camminando |
| `bun run shoot <cartella> cambriano:@trilobite,2.4,0.7,2.4` | ritratto di un animale: azimut, elevazione, distanza in lunghezze del corpo |

`shoot` e `stills` usano un browser Chromium installato: `BROWSER=/percorso`, altrimenti `/usr/bin/brave`.

## Comandi

| | Tastiera e mouse | Gamepad |
| --- | --- | --- |
| Cammina | WASD o frecce | leva sinistra |
| Guarda | mouse | leva destra |
| Corri | Maiusc | L3 o RB |
| Salta | Spazio | A |
| Abbassati (a terra, tenendo premuto) | C | B |
| Sott'acqua: sali, scendi | Spazio, C | A, B |
| Osserva da vicino | tasto destro | LT |
| Leggi ciò che guardi, richiudi | Invio | X |
| Scelta rapida (tenendo premuto) | Q | LB |
| Dati dell'epoca | Tab | Y |
| Menu | Esc o P | Start |

Guardando qualcosa di cui c'è da sapere compare un punto: Invio o X lo apre in una scheda, lo stesso tasto la richiude. In alto a destra un piccolo conto dice quanti punti dell'epoca si sono già letti: il browser se ne ricorda da una visita all'altra, e dalle impostazioni si può azzerare. In alto al centro una bussola segna da che parte sta ogni punto, senza dire che cos'è: quelli già letti sono più tenui, una punta sopra il segno vuol dire che bisogna alzare gli occhi. Si può camminare mentre si legge. Stando fermi più di cinque secondi appare la legenda dei tasti, per tastiera o gamepad secondo l'ultimo usato. Nessun menu ferma il mondo.

Tenendo premuto Q o LB si apre una raggiera e il mondo dietro si sfoca: si punta una voce con il mouse o con una leva e si lascia il tasto per sceglierla; lasciandolo senza puntare nulla si chiude. Per ora la voce è una sola, la guida: una traccia bianca tratteggiata a terra accompagna lungo il giro dell’epoca, una tappa dopo l’altra. Comincia dal punto più vicino ancora da leggere e riparte da sola appena si legge la meta, o due secondi dopo esserci arrivati; se per strada si legge un altro punto, prosegue dal più vicino ancora da leggere. Le tappe saltate tornano in fondo al giro e l’ultima resta indicata finché non la si legge; se era già tutto letto, il giro si rifà da capo. Aggira lava, acqua profonda, pareti e massi, e sulla bussola il segno della meta risalta. Ciò che sta in cielo, o oltre il limite della camminata, non ha traccia. La stessa voce spegne la guida.

Il menu si usa per intero con la sola tastiera o con il solo gamepad. W/S, frecce su e giù, rotella, croce o leva sinistra scorrono il tempo; A/D o destra e sinistra passano da un pulsante all'altro; Invio o A conferma, Esc o B torna indietro. Il pianeta si gira trascinando, con Maiusc e le frecce (o WASD) o con la leva destra.

Dal Cambriano al Carbonifero basta entrare in acqua e continuare a camminare; nel Permiano non c’è mare, e pozze e fiume si guadano. Con la testa sotto si può nuotare: tenendo premuto Spazio o A si sale, con C o B si scende, lasciando si resta a quella quota. Toccato il fondo si torna a camminare. A terra lo stesso tasto fa abbassare fino a mezzo metro dal suolo: nel Siluriano le piante e gli animali della valle si vedono solo così.

## Struttura del progetto

| Percorso | Contenuto |
| --- | --- |
| `src/main.ts` | il ciclo dei fotogrammi e i passaggi fra orbita, menu, caricamento e mondo |
| `src/eras` | un file per epoca (cielo, suolo, rocce, piante, mare, vita, suono, testi e fonti), più `layout.ts` (posizioni condivise col generatore dei rilievi), `timeline.ts` (le tappe) e `looks.ts` (il pianeta in ciascuna) |
| `src/engine` | motore grafico su three.js con shader propri: cielo, nuvole, terreno, massi, acqua, pipeline, pianeta |
| `src/engine/life` | animali e piante costruiti in codice, un file per periodo; `species.ts` li registra, `fauna.ts` li distribuisce, `motion.ts` li muove |
| `src/game` | comandi, camminata, suono sintetizzato, sguardo, bussola, guida, soglie del tempo, impostazioni |
| `src/ui` | menu a carota geologica, schede, visore, raggiera |
| `tools` | preparazione delle risorse, generazione dei rilievi, scatti |
| `tests` | test con `bun test` |
| `public/assets` | rilievi, strati, massi, mappe del pianeta e immagini del menu |
| `docs` | specifiche e piani di lavoro |

Ogni epoca è una definizione `EraDef` (`src/eras/types.ts`) che motore e gioco leggono: per aprire una nuova tappa si aggiunge l'id a `EraId`, `ERA_IDS` e `SPAWN` in `layout.ts`, la definizione in `ERAS`, il rilievo in `tools/terrain.ts`, le specie nuove in `engine/life` (registrate in `species.ts`) e l'immagine in `public/assets/menu`.

## Licenze

Copyright © 2026–2027 moebiusmania

| Che cosa | Licenza |
| --- | --- |
| Il codice (`src/`, `tools/`, `tests/`, configurazione) | [GNU AGPL 3.0](LICENSE) |
| I contenuti originali: testi in italiano (compresi quelli in `src/eras/`), rilievi generati e immagini del menu | [CC BY 4.0](LICENSE-CC-BY-4.0.txt) |
| Materiali e dati di terzi | restano sotto le loro licenze, elencate qui sotto |

Per riusare i contenuti basta citare «Timewalk, di moebiusmania, CC BY 4.0».

## Materiali, dati e immagini

| Risorsa | Autore | Licenza | Modifiche |
| --- | --- | --- | --- |
| Scansioni di materiali e massi | [Poly Haven](https://polyhaven.com) e [ambientCG](https://ambientcg.com) | CC0 | ridimensionate, ricompresse, semplificate |
| Rilievi del pianeta, 0–540 Ma | Scotese, C. R. e Wright, N. (2018), [*PALEOMAP Paleodigital Elevation Models*](https://doi.org/10.5281/zenodo.5460860) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | ricampionati a 1024×512 e convertiti in WebP |
| Continenti, 600–1.000 Ma | Merdith, A. S. et al. (2021), [modello delle placche](https://zenodo.org/records/13635864), tramite [GPlates Web Service](https://gws.gplates.org) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | contorni rasterizzati, quote indicative aggiunte |
| Nuvole | NASA Goddard Space Flight Center, immagine di Reto Stöckli e Robert Simmon, [*Blue Marble: Clouds*](https://web.archive.org/web/20251209073835/https://visibleearth.nasa.gov/images/57747/blue-marble-clouds) | pubblico dominio | toni di grigio, ricompresse |
| Luci notturne | NASA GSFC, immagine di Craig Mayhew e Robert Simmon, dati di Marc Imhoff (NASA GSFC) e Christopher Elvidge (NOAA NGDC), [*Earth’s City Lights*](https://web.archive.org/web/20190927133507/https://visibleearth.nasa.gov/view.php?id=55167) | pubblico dominio | toni di grigio, contrasto, ridimensionate e ricompresse |
| Luna | NASA Scientific Visualization Studio, Ernie Wright, [*CGI Moon Kit*](https://svs.gsfc.nasa.gov/4720) | pubblico dominio | toni di grigio, ricompressa |

La NASA non approva né sponsorizza questo progetto.

## Software e caratteri

I testi delle licenze distribuite con il gioco sono in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).

| Nel gioco | Autore | Licenza |
| --- | --- | --- |
| [three.js](https://threejs.org), con GLTFLoader | three.js authors | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) (decoder) | Arseny Kapoulkine | MIT |
| [Hash without Sine](https://www.shadertoy.com/view/4djSRW), numeri pseudocasuali negli shader | Dave Hoskins | MIT |
| [Voronoi - distances](https://www.shadertoy.com/view/ldl3W8), bordi delle celle negli shader | Inigo Quilez | MIT |
| [Minimal AgX](https://web.archive.org/web/20260218051208/https://iolite-engine.com/blog_posts/minimal_agx_implementation), resa dei toni dell’immagine | Benjamin Wrensch (Missing Deadlines) | MIT |
| [Archivo](https://github.com/Omnibus-Type/Archivo) | The Archivo Project Authors (Omnibus-Type) | SIL OFL 1.1 |

Solo per sviluppare e preparare le risorse, non distribuiti: Bun, Vite, TypeScript, sharp, glTF Transform, fflate, h5wasm (NIST), Playwright.

## Fonti scientifiche

- Zahnle et al. 2015, *The Tethered Moon*, EPSL: <https://arxiv.org/abs/1508.01467>
- Farhat et al. 2022, storia della distanza Terra–Luna, A&A 665 L1: <https://arxiv.org/pdf/2207.00438>
- Valley et al. 2014, zirconi adeani, Nature Geoscience 7
- Gough 1981, luminosità del Sole, Solar Physics 74
- Catling e Zahnle 2020, *The Archean atmosphere*, Science Advances 6: <https://doi.org/10.1126/sciadv.aax1420>
- Matsuo et al. 2025, oceani verdi dell'Archeano, Nature Ecology & Evolution 9: <https://repository.kulib.kyoto-u.ac.jp/dspace/handle/2433/293083>
- Allwood et al. 2006, stromatoliti di Strelley Pool, Nature 441
- Djokic et al. 2017, sorgenti calde di 3,48 miliardi di anni, Nature Communications 8
- Hoffman et al. 2017, *Snowball Earth climate dynamics*, Science Advances 3: <https://escholarship.org/uc/item/4qn645ch>
- Ashkenazy et al. 2013, oceano sotto il ghiaccio globale, Nature 495: <https://tzin.bgu.ac.il/~ashkena/Papers/Nature-495-2013.pdf>
- Scotese e Wright 2018, *PALEOMAP Paleodigital Elevation Models*, 0–540 Ma, CC BY 4.0: <https://doi.org/10.5281/zenodo.5460860>
- Merdith et al. 2021, modello delle placche per l'ultimo miliardo di anni, Earth-Science Reviews 214, tramite GPlates Web Service: <https://gws.gplates.org>
- Commissione internazionale di stratigrafia, Carta cronostratigrafica: <https://stratigraphy.org/chart>
- Saleh et al. 2022, *The Chengjiang Biota inhabited a deltaic environment*, Nature Communications 13: <https://www.nature.com/articles/s41467-022-29246-z>
- Zhao, Zhu e Hu 2010, struttura della comunità di Chengjiang, Science China Earth Sciences 53: <https://link.springer.com/article/10.1007/s11430-010-4087-8>
- Cong et al. 2017, appendici di *Amplectobelua*, BMC Evolutionary Biology 17: <https://link.springer.com/10.1186/s12862-017-1049-1>
- Dahl et al. 2019, ossigeno nel Cambriano, PNAS 116: <https://pmc.ncbi.nlm.nih.gov/articles/PMC6765300>
- Williams 2000, ritmiti di marea e durata del giorno, Reviews of Geophysics 38
- Zahnle et al. 2007, *Emergence of a Habitable Planet*, Space Science Reviews 129: <https://doi.org/10.1007/s11214-007-9225-z>
- Marchi et al. 2014, impatti e crosta adeana, Nature 511: <https://doi.org/10.1038/nature13539>
- Tilling, *Volcanoes*, U.S. Geological Survey: <https://pubs.usgs.gov/gip/volc/text.html>
- Arndt e Lesher, *Komatiite*, Encyclopedia of Geology
- Noffke et al. 2013, tappeti microbici della Dresser Formation, Astrobiology 13
- Klein 2005, formazioni di ferro a bande, American Mineralogist 90: <https://doi.org/10.2138/am.2005.1871>
- Hoffman 2016, crioconite e vita sulla Terra ghiacciata, Geobiology 14
- Lyons, Reinhard e Planavsky 2014, storia dell'ossigeno, Nature 506
- Tape 1994, *Atmospheric Halos*, Antarctic Research Series 64: <https://doi.org/10.1029/AR064>
- Hou et al. 2017, *The Cambrian Fossils of Chengjiang, China*
- Hou et al. 2008, anatomia dei trilobiti di Chengjiang, Earth and Environmental Science Transactions 99
- Shu et al. 2003, *Haikouichthys*, Nature 421
- Ou et al. 2012, vetulicoli, BMC Biology 10
- Vannier et al. 2009, *Isoxys*, Proceedings of the Royal Society B 276
- Bengtson e Hou 2001, *Allonnia*, Acta Palaeontologica Polonica 46
- Zhao et al. 2019, *Dinomischus* e parenti, Current Biology 29
- Morris et al. 2018, età delle piante terrestri, PNAS 115
- Zhou et al. 2022, durata del giorno e distanza della Luna nell’Ordoviciano, Geophysical Research Letters 49
- Tomkins et al. 2024, ipotesi di un anello attorno alla Terra, Earth and Planetary Science Letters 646, 118991
- Servais et al. 2009, la grande diversificazione dell’Ordoviciano, GSA Today 19
- Klug et al. 2015, le dimensioni di *Endoceras* e di altri giganti, Lethaia 48
- Brower 2010, altezza dei gigli di mare, Journal of Paleontology 84
- Wellman et al. 2003, le prime piante terrestri, Nature 425
- Maletz 2017, *Graptolite Paleobiology*
- Huff et al. 1992, le grandi eruzioni di cenere, Geology 20
- Edwards 1979 ed Edwards et al. 1986, *Cooksonia* e le prime piante vascolari, Palaeontology 22 e Nature 323
- Jeram, Selden e Edwards 1990, i primi animali di terraferma, Science 250
- Vrazo, Brett e Ciurca 2017, gli euripteridi della laguna Bertie, Paleobiology 43
- Burrow e Rudkin 2014, *Nerepisacanthus*, PLoS ONE 9
- Zhu et al. 2009, *Guiyu*, Nature 458
- Zhu et al. 2013, *Entelognathus*, Nature 502
- Choo et al. 2014, *Megamastax*, Scientific Reports 4
- Beck 1960, il fossile che unì tronco e fronde di *Archaeopteris*, Science 131
- Stein et al. 2020, le radici di *Archaeopteris*, Current Biology 30
- Cressler et al. 2010, ambienti e incendi di Red Hill, Geological Society Special Publications 339: <https://doi.org/10.1144/sp339.10>
- Daeschler et al. 1994, *Hynerpeton*, Science 265
- Daeschler, Frumes e Mullison 2003, *Turrisaspis*, Records of the Australian Museum 55: <https://journals.australian.museum/daeschler-et-al-2003-rec-aust-mus-551-4560/>
- Smart et al. 2023, radici, laghi ed estinzione del Devoniano, Communications Earth & Environment 4: <https://www.nature.com/articles/s43247-023-01087-8>
- Cloutier 2013, il sito di Miguasha, Geoscience Canada 40: <https://doi.org/10.12789/geocanj.2013.40.008>
- Cloutier et al. 2020, *Elpistostege* e le prime dita, Nature 579: <https://www.nature.com/articles/s41586-020-2100-8>
- Long e Trinajstic 2010, i fossili di Gogo, Annual Review of Earth and Planetary Sciences 38
- Long et al. 2008, *Materpiscis*, Nature 453: <https://www.nature.com/articles/nature06966>
- Wood 2000, le scogliere del Canning, Palaeontology 43
- Wells 1963, i giorni dell'anno nei coralli, Nature 197
- Dahl et al. 2022, anidride carbonica prima delle foreste, Nature Communications 13: <https://pmc.ncbi.nlm.nih.gov/articles/PMC9768202>
- Thomas e Watson 1976, un *Lepidodendron* di 34 metri, Geological Journal 11
- Hetherington, Berry e Dolan 2016, le radici degli alberi del carbone, PNAS 113: <https://pmc.ncbi.nlm.nih.gov/articles/PMC4914198>
- Boyce e DiMichele 2016, quanto vivevano i licopodi arborei, Review of Palaeobotany and Palynology 227: <https://repository.si.edu/items/07a26ea5-48b3-4083-8f1a-ad13a031cc6b/full>
- Falcon-Lang 1999, gli incendi di Joggins, Journal of the Geological Society 156: <https://research-information.bris.ac.uk/en/publications/fire-ecology-of-a-late-carboniferous-floodplain-joggins-nova-scot/>
- Rygel, Gibling e Calder 2004, alberi in piedi a Joggins, Sedimentology 51
- Carroll 1964, *Hylonomus* e i primi rettili, Journal of the Linnean Society of London, Zoology 45
- Davies et al. 2021, la più grande *Arthropleura*, Journal of the Geological Society 179: <https://www.cam.ac.uk/stories/giantmillipede>
- Lhéritier et al. 2024, la testa di *Arthropleura*, Science Advances 10
- Nel et al. 2018, come cacciavano le libellule giganti, Scientific Reports 8: <https://pmc.ncbi.nlm.nih.gov/articles/PMC6092361>
- Kukalová 1970, i Palaeodictyoptera di Commentry, Psyche 77: <https://groups.csail.mit.edu/mac/projects/psyche/77/77-001.html>
- Schneider e Rößler 2023, blattoidei giganti, Diversity 15: <https://mdpi.com/1424-2818/15/3/429>
- Schubnel et al. 2021, ali per comunicare, Communications Biology 4: <https://pmc.ncbi.nlm.nih.gov/articles/PMC8266802>
- Snelling et al. 2026, ossigeno e insetti giganti, Nature 653: <https://www.nature.com/articles/s41586-026-10291-3>
- Sahney, Benton e Falcon-Lang 2010, la crisi delle foreste pluviali, Geology 38
- DiMichele et al. 2007, la foresta annegata del carbone Herrin, Geology 35
- Clements et al. 2019, il giacimento di Mazon Creek, Journal of the Geological Society 176: <https://cora.ucc.ie/handle/10468/7570>
- Mikami et al. 2023, *Tullimonstrum* in 3D, Palaeontology 66
- Plotnick, Young e Hagadorn 2023, *Essexella* è un anemone, Papers in Palaeontology 9: <https://palass.org/node/5869>
- Sallan e Coates 2014, *Bandringa* e la sua nursery, Journal of Vertebrate Paleontology 34
- Bicknell et al. 2021, il cervello di *Euproops*, Geology 49
- Glasspool e Scott 2010, l'ossigeno dal carbone di legna, Nature Geoscience 3: <https://link.springer.com/article/10.1038/ngeo923>
- Richey et al. 2020, anidride carbonica nel tardo Paleozoico, Climate of the Past 16: <https://cp.copernicus.org/articles/16/1759/2020/>
- Zoehfeld et al. 2013, *Dimetrodon* e *Diplocaulus* nello stesso stagno, Geological Society of America Abstracts with Programs 45: <https://gsa.confex.com/gsa/2013AM/webprogram/Paper228458.html>
- Angielczyk 2009, *Dimetrodon* non è un dinosauro, Evolution: Education and Outreach 2
- Tomkins et al. 2010, a che cosa serviva la vela, The American Naturalist 176
- Cruickshank e Skews 1980, la testa a boomerang come ala, Proceedings of the Royal Society B 209
- Pawley e Warren 2006, lo scheletro di *Eryops*, Journal of Paleontology 80
- Looy 2013, le conifere che lasciavano cadere i rami, Paleobiology 39: <https://www.cambridge.org/core/journals/paleobiology/article/natural-history-of-a-plant-trait-branchsystem-abscission-in-paleozoic-conifers-and-its-environmental-autecological-and-ecosystem-implications-in-a-fireprone-world/328327D3F32ADFE109C1ECCB77BC0D95>
- Kammerer et al. 2023, *Inostrancevia* in Sudafrica, Current Biology 33
- Viglietti et al. 2016, *Daptocephalus* e la fine del Permiano nel Karoo, Journal of African Earth Sciences 113
- Smith 1987, le tane a spirale di *Diictodon*, Palaeogeography, Palaeoclimatology, Palaeoecology 60
- Scheyer e Sander 2009, la corazza dei pareiasauri, Journal of Evolutionary Biology 22
- Gulbranson et al. 2014, quando *Glossopteris* perdeva le foglie, Journal of the Geological Society 171: <https://hal.umontpellier.fr/hal-02043566>
- Chaloner e Kenrick 2015, i fossili raccolti da Scott in Antartide, The Linnean 31: <https://nhm.openrepository.com/items/12e31544-50ea-4221-b69e-e7d442eb56b0>
- Botha-Brink et al. 2016, *Lystrosaurus* dopo l'estinzione, Scientific Reports 6
- Smith, Botha e Viglietti 2022, animali morti di siccità nel Karoo, Palaeogeography, Palaeoclimatology, Palaeoecology 604
- Gastaldo et al. 2020, l'età della crisi sulla terraferma, Nature Communications 11
- Fielding et al. 2019, la scomparsa di *Glossopteris*, Nature Communications 10
- Burgess e Bowring 2015, le eruzioni siberiane e l'estinzione, Science Advances 1
- Lynch 2015, *Snell's window in wavy water*, Applied Optics 54: <https://doi.org/10.1364/AO.54.0000B8>

### Altre fonti citate nelle schede delle epoche

**Ordoviciano**

- Brett et al. 2015, Estonian Journal of Earth Sciences 64
- Rudkin et al. 2003, Journal of Paleontology 77
- Hunda et al. 2006, Palaios 21
- Peter 2021, Ohio Geological Survey GeoFacts 34
- Sansom et al. 1997, Palaeontology 40
- Peterman & Ritterbush 2021, PeerJ 9
- Key et al. 2016, Journal of Paleontology 90
- Paton et al. 2020, Palaeogeography, Palaeoclimatology, Palaeoecology 537
- Elias 1983, USGS Professional Paper 1066-N
- Freeman et al. 2013, Palaios 28
- Finney, Fisher & Nitecki 1993, Acta Palaeontologica Polonica 38
- Rubinstein et al. 2010, New Phytologist 188
- Taylor & Wilson 2003, Earth-Science Reviews 62
- Lenton et al. 2016, PNAS 113
- Harper et al. 2014, Gondwana Research 25

**Siluriano**

- Boyce 2008, Paleobiology 34
- Shear, Jeram & Selden 1998, American Museum Novitates 3231
- Dunlop 1996, Palaeontology 39
- Brookfield et al. 2020, Historical Biology 33
- Larson & Briggs 2023, Journal of Paleontology 97
- Anderson et al. 2014, Biology Letters 10
- Bicknell, Kenny & Plotnick 2023, American Museum Novitates 4004
- Zhu et al. 2012, PLoS ONE 7
- Lu et al. 2026, Nature 651
- Zhu et al. 2026, Nature 651
- Cai, Zhao & Zhu 2020, Vertebrata PalAsiatica 58
- Copper 2002, SEPM Special Publication 72
- Glasspool & Gastaldo 2022, Geology 50
- Zeeden et al. 2023, Earth and Planetary Science Letters 621

**Devoniano**

- Coates & Clack 1990, Nature 347
- Béchard et al. 2014, Palaeontologia Electronica 17
- Boirot, Challands & Cloutier 2022, Acta Palaeontologica Polonica 67
- Long et al. 2006, Nature 444
- Dennis-Bryan 1987, Zoological Journal of the Linnean Society 90
- Glenister 1958, Journal of Paleontology 32
- Copper 2002, SEPM Special Publication 72
- Chen et al. 2021, Earth-Science Reviews 222

**Carbonifero**

- Falcon-Lang 2015, Review of Palaeobotany and Palynology 214
- Rygel et al. 2008, Journal of Sedimentary Research 78
- Montañez et al. 2016, Nature Geoscience 9

**Permiano**

- Fortuny et al. 2026, iScience 30
- Johnson 2018, Acta Geologica Polonica 68: <https://geojournals.pgi.gov.pl/agp/article/download/26055/17820/38062>
- Tabor & Montañez 2004, Sedimentology 51
- Sues & Reisz 1998, Trends in Ecology & Evolution 13
- Botha 2020, PeerJ 8
- Burgess, Bowring & Shen 2014, PNAS 111
- Joachimski et al. 2012, Geology 40
- Wu et al. 2021, Nature Communications 12
- Viglietti et al. 2021, PNAS 118
- Stanley 2016, PNAS 113
- Tapanila et al. 2013, Biology Letters 9
- Wu et al. 2013, Nature Communications 4

Gli stessi crediti sono in [CREDITS.md](CREDITS.md).
