import './ui/style.css';
import * as THREE from 'three';
import { ERAS } from './eras';
import type { EraId } from './eras/layout';
import { QUALITY } from './engine/pipeline';
import { Planet } from './engine/planet';
import { World } from './engine/world';
import { indexOf } from './eras/timeline';
import { Soundscape } from './game/audio';
import { Compass, dwellers } from './game/compass';
import { Threshold } from './game/crossing';
import { Gaze } from './game/gaze';
import { Guide } from './game/guide';
import { Input } from './game/input';
import { Orbit } from './game/orbit';
import { Player } from './game/player';
import { Resolution } from './game/resolution';
import { loadSettings, saveSettings } from './game/settings';
import { el } from './ui/dom';
import { Ui } from './ui/ui';

const canvas = document.querySelector('canvas')!;
/** Nessun comando: chi cammina resta dov'è. */
const STILL: Pick<Input, 'move' | 'look' | 'run' | 'zoom' | 'rise' | 'takeJump'> = { move: [0, 0], look: [0, 0], run: false, zoom: 0, rise: 0, takeJump: () => false };
const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** Si entra con mouse e tastiera o con un gamepad. Gli schermi tattili da soli non bastano, e i telefoni restano fuori, per ora. */
const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
const phone = Math.min(screen.width, screen.height) < 600;
const paired = () => (navigator.getGamepads?.() ?? []).some((p) => p?.mapping === 'standard');
if (!touchOnly || (!phone && paired())) start();
else {
  await import('./ui/ui');
  const [title, text] = phone
    ? ['Serve uno schermo più grande', 'Timewalk si esplora da un computer o da un tablet con un gamepad.']
    : ['Collega un gamepad', 'Premi un tasto del gamepad per entrare.'];
  const notice = el('div', { id: 'ui', 'data-schermata': 'errore' }, el('section', { class: 'schermata pannello' }, el('div', { class: 'foglio telaio' }, el('div', { class: 'corpo' }, el('h2', { class: 'titolo' }, title), el('p', { class: 'intro' }, text)))));
  document.body.append(notice);
  // Safari mostra il gamepad alla pagina solo dal primo tasto premuto.
  if (!phone) {
    const enter = () => { if (!paired()) return; removeEventListener('gamepadconnected', enter); notice.remove(); start(); };
    addEventListener('gamepadconnected', enter);
  }
}

function start() {
  let settings = loadSettings();
  const input = new Input(canvas), cam = new THREE.PerspectiveCamera(settings.fov, 1, 0.12, 24000);
  let audio: Soundscape | null = null, world: World | null = null, player: Player | null = null, gaze: Gaze | null = null, compass: Compass | null = null, guide: Guide | null = null, threshold: Threshold | null = null, resolution = new Resolution();
  let fade = 1, busy = false, still = 0;

  const calm = matchMedia('(prefers-reduced-motion: reduce)'), orbit = new Orbit(calm.matches);
  // Il pianeta si disegna finché qualcosa non lo copre: il paesaggio d'arrivo, il mondo, un errore della scheda video.
  let planet: Planet | null = null, covered = false, eager = false;
  const depart = () => { orbit.start(indexOf(ui.selected)); ui.show('ritorno'); };
  const sound = () => { try { audio ??= new Soundscape(); audio.resume(); audio.volume = settings.volume; } catch { audio = null; } };

  const ui = new Ui({ ...settings }, {
    start: () => { sound(); audio?.orbit(); if (planet) depart(); else eager = true; },
    skip: () => { orbit.skip(); ui.show('menu'); },
    travel: (i) => orbit.go(i),
    enter: (id) => void enter(id),
    resume: () => void resume(),
    leave: () => void leave(),
    guide: () => { if (guide?.on) guide.stop(); else if (player) guide?.start(player, ui.visor.known); },
    guiding: () => !!guide?.on,
    settings: (s) => { settings = s; saveSettings(s); if (audio) audio.volume = s.volume; },
  });
  // Sul tablet si gioca in orizzontale: Safari non blocca la rotazione, quindi in verticale si chiede di girare e chi cammina si ferma.
  const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
  document.body.append(el('div', { class: 'ruota', role: 'alert' }, el('p', { class: 'titolo' }, 'Ruota il tablet'), el('p', {}, 'Timewalk si guarda in orizzontale.')));

  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); }
  catch { ui.fail('Il browser non riesce ad avviare WebGL 2. Attiva l’accelerazione grafica nelle impostazioni del browser, o aggiorna i driver della scheda video.'); return; }
  renderer.toneMapping = THREE.NoToneMapping;
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) { ui.fail('La scheda video non offre i formati a virgola mobile di cui Timewalk ha bisogno. Prova con un altro browser o un altro computer.'); return; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); input.unlock(); audio?.leave(); world = null; planet = null; ui.fail('La scheda video ha interrotto il disegno, di solito perché la memoria è finita. Ricarica la pagina e scegli una qualità grafica più bassa.'); });

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    // Il pianeta è un solo passaggio molto denso: oltre 2560×1440 si guadagna poco e si paga tutto.
    const full = Math.min(2, devicePixelRatio), dpr = world ? full : Math.min(full, Math.sqrt(3.7e6 / (w * h))) * resolution.scale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    world?.resize(w, h, dpr, resolution.scale);
  };
  window.addEventListener('resize', resize);
  resize();

  async function enter(id: EraId) {
    if (busy) return;
    busy = true;
    // Siamo dentro un gesto dell'utente: è il momento per puntatore e suono.
    void input.lock();
    sound();
    ui.startTravel(id);
    await orbit.dive();
    ui.land();
    await wait(700);
    covered = true;
    // Da qui il caricamento occupa la scheda video: scende solo la quota, dal punto in cui il tuffo l'ha lasciata.
    const began = performance.now(), from = orbit.altitude;
    let target = 0, label = '';
    const ticker = setInterval(() => ui.descend(from * (1 - Math.min(target, ((performance.now() - began) / 1800) ** 0.8)) ** 2, label), 33);
    try {
      const w = await World.load(renderer, ERAS[id], QUALITY[settings.quality], (f, l) => { target = f; label = l; });
      label = 'Arrivo'; target = 0.95;
      resolution = new Resolution();
      player = new Player(w);
      gaze = new Gaze(w, ERAS[id].content.observations);
      compass = new Compass(w, ERAS[id].content.observations, dwellers(ERAS[id]));
      guide = new Guide(w, ERAS[id].content.observations, compass, ERAS[id].content.tour);
      threshold = ERAS[id].crossings ? new Threshold(ERAS[id].crossings, player.x, player.z) : null;
      player.onStep = (s, f) => audio?.step(s, f);
      w.events.thunder = (d, p) => audio?.thunder(d, p);
      w.events.impact = (d, p) => audio?.thunder(d, p * 0.8);
      world = w;
      resize();
      player.apply(cam, settings);
      cam.updateProjectionMatrix();
      w.fade = 0;
      await w.warmup(cam);
      target = 1;
      await wait(Math.max(250, 1900 - (performance.now() - began)));
      clearInterval(ticker);
      ui.descend(0, 'Arrivo');
      await wait(350);
      fade = 0; grace = 0; still = 0;
      audio?.enter(ERAS[id]);
      ui.show('mondo');
      ui.arrive(id);
      if (upright.matches) halt();
      if (!input.locked && input.device === 'tastiera' && !(await input.lock())) halt();
    } catch (e) {
      console.error(e);
      world?.dispose(); world = null; player = null;
      input.unlock();
      covered = false;
      ui.fail('Non è stato possibile caricare quest’epoca. Controlla la connessione e ricarica la pagina.');
    } finally { clearInterval(ticker); busy = false; }
  }

  /** Apre un menu sopra il mondo, che intanto continua: chi cammina si ferma, il resto no. */
  function halt(to: 'sosta' | 'dati' = 'sosta') {
    if (ui.screen !== 'mondo') return;
    ui.visor.clear(); ui.wheel.cancel(); still = 0;
    if (to === 'dati') ui.open('dati'); else ui.show('sosta');
    input.unlock();
    input.clear();
  }
  upright.addEventListener('change', () => { if (upright.matches) halt(); });
  async function resume() {
    ui.show('mondo');
    if (await input.lock() || input.device !== 'tastiera') return;
    // Per circa un secondo dopo Esc il browser rifiuta di ridare il puntatore: si riprova una volta.
    await wait(1400);
    if (ui.screen === 'mondo') void input.lock();
  }
  async function leave() {
    if (busy) return;
    busy = true;
    // Il sipario copre la scena prima che la memoria grafica venga liberata; poi si riemerge dall'orbita.
    audio?.leave(); ui.leaveWorld(); ui.curtain(true);
    await wait(650);
    world?.dispose();
    world = null; player = null; gaze = null; compass = null; guide = null; threshold = null; covered = false;
    resolution = new Resolution();
    resize();
    orbit.rise(indexOf(ui.selected));
    audio?.orbit();
    ui.show('menu'); ui.curtain(false);
    busy = false;
  }

  input.onUnlock = () => { if (!busy) halt(); };
  input.onDevice = (d) => ui.setDevice(d);
  if (touchOnly) input.use('gamepad');
  input.onAction = (a) => {
    if (ui.screen !== 'mondo') { if (!busy) ui.action(a); }
    else if (a === 'sosta' || a === 'dati') halt(a);
    else if (a === 'conferma') ui.visor.toggle();
    // B fa chinare, e sott'acqua scendere: la scheda si chiude con lo stesso tasto che l'ha aperta.
  };
  // Il gamepad non sblocca il suono in Safari: basta toccare lo schermo una volta.
  window.addEventListener('pointerdown', () => audio?.resume());
  window.addEventListener('keydown', (e) => { if (!e.defaultPrevented && !input.locked && !busy && ui.key(e)) e.preventDefault(); });
  let wheel = 0;
  window.addEventListener('wheel', (e) => { if (ui.screen !== 'menu' || performance.now() - wheel < 450 || Math.abs(e.deltaY) < 4) return; wheel = performance.now(); ui.action(e.deltaY > 0 ? 'giu' : 'su'); }, { passive: true });
  // Trascinando si gira il pianeta.
  canvas.addEventListener('pointerdown', (e) => { if (ui.screen === 'ritorno') ui.action('conferma'); else if (ui.screen === 'menu') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (ui.screen === 'menu' && canvas.hasPointerCapture(e.pointerId)) orbit.drag(e.movementX, e.movementY); });
  canvas.addEventListener('click', () => { if (ui.screen === 'mondo') void input.lock(); });
  // Una scheda nascosta non disegna: il browser ferma i fotogrammi, noi abbassiamo il suono.
  document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); if (audio) audio.hushed = document.hidden; });

  const forward = new THREE.Vector3(), spot = new THREE.Vector3();
  /** Il punto su ciò che si guarda, la scheda aperta, la bussola, la legenda quando si sta fermi. */
  function visor(dt: number, p: Player, g: Gaze, c: Compass) {
    const v = ui.visor;
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    g.update(dt, cam.position, cam.getWorldDirection(forward), v.reading);
    if (g.target) spot.copy(g.target.p as THREE.Vector3).project(cam);
    v.track(g.target, (spot.x * 0.5 + 0.5) * innerWidth, (0.5 - spot.y * 0.5) * innerHeight, spot.z < 1, g.distance);
    c.update(dt, cam.position, -p.yaw);
    v.steer(-p.yaw, c.bearings, guide?.target ?? null);
    still = p.speed > 0.15 || input.wheel || input.move[0] || input.move[1] || input.rise ? 0 : still + dt;
    v.legend(still > 5);
    v.warn(p.edge > 0.5);
  }

  const draw = () => planet?.render(orbit.age, orbit.look, orbit.shot(), orbit.time, orbit.shown, cam.aspect);
  let last = performance.now(), grace = 0;
  function frame(now: number) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw);
    last = now;
    const walking = ui.screen === 'mondo' && !busy;
    input.poll(dt, walking);
    if (!world && planet && !covered) {
      if (ui.screen === 'menu' && (input.look[0] || input.look[1])) orbit.drag(-input.look[0] * 120, -input.look[1] * 120);
      if (resolution.sample(raw)) resize();
      orbit.update(dt);
      if (ui.screen === 'ritorno' && orbit.near) ui.show('menu');
      draw();
      ui.tick(orbit);
      audio?.drift(orbit.rush);
    }
    if (!world || !player || !gaze || !compass || busy) return;
    // Con un menu aperto il mondo continua: solo chi cammina non riceve comandi.
    player.update(dt, walking ? input : STILL, settings);
    audio?.update(dt, player.x, player.z, player.yaw, world.ground.field, world.submerged);
    if (resolution.sample(raw)) resize();
    fade += (1 - fade) * (1 - Math.exp(-dt * 1.7));
    world.fade = Math.min(1, fade * 1.03);
    player.apply(cam, settings);
    ui.setDiving(player.diving);
    if (threshold) {
      const over = threshold.update(dt, player.x, player.z);
      if (over) { ui.visor.cross(over.passage); audio?.cross(over.way); }
      world.cross(threshold.warp, threshold.flow, calm.matches, dt); world.beyond = threshold.beyond;
      if (walking) ui.visor.age(threshold.age, dt);
    }
    if (walking && (grace += dt) > 1.6) {
      visor(dt, player, gaze, compass);
      if (ui.screen === 'mondo') ui.wheel.update(input.wheel, input.aim);
      guide?.update(dt, player, ui.visor.known);
    }
    world.trail.follow(guide?.route ?? null, guide?.along ?? 0);
    world.render(cam, dt);
  }
  if (import.meta.env.DEV) {
    if (new URLSearchParams(location.search).has('prova')) { void import('./dev').then((m) => m.attach(renderer, cam)); return; }
    void import('./dev').then((m) => m.watch(renderer, orbit, draw));
  }
  requestAnimationFrame(frame);
  const p = new Planet(renderer);
  p.load(import.meta.env.BASE_URL).then(() => { planet = p; if (eager) depart(); }, (e) => { console.error(e); ui.fail('Non è stato possibile caricare il pianeta. Controlla la connessione e ricarica la pagina.'); });
}
