import { HOT_SPRINGS, LAVA_LAKE, LAVA_RIVER } from '../eras/layout';
import type { EraDef, SurfaceKind } from '../eras/types';
import type { HeightField } from '../engine/heightfield';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Distanza da una spezzata [x, z] e punto più vicino. */
function nearest(x: number, z: number, line: readonly (readonly number[])[]): [number, number, number] {
  let best: [number, number, number] = [Infinity, 0, 0];
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]! as [number, number], [bx, bz] = line[i]! as [number, number], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best[0]) best = [d, px, pz];
  }
  return best;
}

type Bed = { gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode };

/** Suono interamente sintetizzato: nessun campione registrato, perché di allora non esiste nulla da registrare. */
export class Soundscape {
  private readonly ctx = new AudioContext({ latencyHint: 'interactive' });
  private readonly master: GainNode;
  private readonly world: GainNode;
  /** Sott'acqua gli acuti si perdono: tutto passa da qui. */
  private readonly muffle: BiquadFilterNode;
  private readonly room: ConvolverNode;
  private readonly white: AudioBuffer;
  private readonly pink: AudioBuffer;
  private readonly brown: AudioBuffer;
  private beds: { wind: Bed; gust: Bed; sea: Bed; hiss: Bed; lava: Bed; deep: Bed } | null = null;
  private stops: AudioScheduledSourceNode[] = [];
  private flight: Bed | null = null;
  private era: EraDef | null = null;
  private next = { bubble: 0, wave: 0, creak: 4, pop: 0 };
  private under = false;
  private passing: GainNode | null = null;
  private gust = 0.4; private gustTo = 0.4; private gustT = 0;

  constructor() {
    const c = this.ctx;
    this.master = new GainNode(c, { gain: 0 });
    const limit = new DynamicsCompressorNode(c, { threshold: -14, ratio: 6, attack: 0.004, release: 0.25 });
    this.world = new GainNode(c, { gain: 0 });
    this.muffle = new BiquadFilterNode(c, { type: 'lowpass', frequency: 20000, Q: 0.4 });
    this.world.connect(this.muffle).connect(this.master).connect(limit).connect(c.destination);
    this.white = this.noise(3, 'white'); this.pink = this.noise(9, 'pink'); this.brown = this.noise(11, 'brown');
    this.room = new ConvolverNode(c, { buffer: this.impulse(3.4) });
    this.room.connect(new GainNode(c, { gain: 0.5 })).connect(this.world);
  }

  private noise(sec: number, kind: 'white' | 'pink' | 'brown') {
    const n = Math.floor(sec * this.ctx.sampleRate), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0), p = [0, 0, 0];
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w;
      else if (kind === 'pink') { p[0] = 0.997 * p[0]! + w * 0.0299; p[1] = 0.985 * p[1]! + w * 0.0752; p[2] = 0.95 * p[2]! + w * 0.1538; d[i] = (p[0] + p[1] + p[2] + w * 0.0555) * 1.4; }
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.4; }
    }
    // Giunzione morbida: il ciclo non deve ticchettare.
    const f = Math.floor(0.25 * this.ctx.sampleRate);
    for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i]! * Math.sqrt(k) + d[n - f + i]! * Math.sqrt(1 - k); }
    return b;
  }
  private impulse(sec: number) {
    const n = Math.floor(sec * this.ctx.sampleRate), b = this.ctx.createBuffer(2, n, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.5 * (1 - t) + 0.05); d[i] = lp * (1 - t) ** 3.2; } }
    return b;
  }
  private bed(buf: AudioBuffer, type: BiquadFilterType, freq: number, q: number, rate = 1): Bed {
    const c = this.ctx, src = new AudioBufferSourceNode(c, { buffer: buf, loop: true, loopEnd: buf.duration - 0.25, playbackRate: rate }), filter = new BiquadFilterNode(c, { type, frequency: freq, Q: q }), gain = new GainNode(c, { gain: 0 }), pan = new StereoPannerNode(c);
    src.connect(filter).connect(gain).connect(pan).connect(this.world);
    src.start(0, rand(0, buf.duration * 0.6));
    this.stops.push(src);
    return { gain, filter, pan };
  }

  /** Va chiamato da un gesto dell'utente, altrimenti il browser tiene muto il contesto. */
  resume() { void this.ctx.resume(); }
  set volume(v: number) { this.master.gain.setTargetAtTime(v * v, this.ctx.currentTime, 0.05); }

  enter(era: EraDef) {
    this.leave();
    this.era = era;
    const a = era.audio;
    this.beds = {
      wind: this.bed(this.pink, 'bandpass', a.windTone, 0.7), gust: this.bed(this.pink, 'bandpass', a.windTone * 2.6, 3.2, 0.8),
      sea: this.bed(this.pink, 'lowpass', 900, 0.4), hiss: this.bed(this.white, 'highpass', 3200, 0.3), lava: this.bed(this.brown, 'lowpass', 130, 0.8, 0.7), deep: this.bed(this.brown, 'lowpass', 150, 0.6, 0.55),
    };
    this.world.gain.cancelScheduledValues(0);
    this.world.gain.setTargetAtTime(1, this.ctx.currentTime, 1.2);
  }
  /** In orbita: un accordo gravissimo e quasi fermo, e un vento che si alza quando si corre nel tempo. */
  orbit() {
    this.leave();
    const c = this.ctx, t = c.currentTime;
    this.flight = this.bed(this.pink, 'bandpass', 240, 0.9, 0.7);
    this.bed(this.brown, 'lowpass', 85, 0.5, 0.5).gain.gain.setTargetAtTime(0.3, t, 2);
    for (const [f, v] of [[41.2, 0.13], [61.9, 0.075], [82.6, 0.04], [123.4, 0.014]] as const) {
      const o = new OscillatorNode(c, { frequency: f, detune: rand(-4, 4) }), g = new GainNode(c, { gain: 0 }), slow = new OscillatorNode(c, { frequency: rand(0.03, 0.08) }), depth = new GainNode(c, { gain: v * 0.45 });
      g.gain.setTargetAtTime(v, t, 2.5);
      slow.connect(depth).connect(g.gain); o.connect(g); g.connect(this.world); g.connect(this.room);
      o.start(); slow.start();
      this.stops.push(o, slow);
    }
    this.world.gain.cancelScheduledValues(0);
    this.world.gain.setTargetAtTime(1, t, 0.8);
  }
  /** `speed` in tappe al secondo. */
  drift(speed: number) {
    if (!this.flight) return;
    const k = Math.min(1, Math.abs(speed) / 3), t = this.ctx.currentTime;
    this.flight.gain.gain.setTargetAtTime(0.42 * k, t, 0.12);
    this.flight.filter.frequency.setTargetAtTime(180 + 900 * k, t, 0.2);
  }
  /** Una soglia del tempo: un soffio e un tono che scendono andando indietro e salgono andando avanti. */
  cross(way: 'back' | 'forth') {
    const c = this.ctx, t = c.currentTime, end = t + 3.8, [hi, lo] = way === 'back' ? [1, 0] : [0, 1], glide = (p: AudioParam, a: number, b: number) => { p.setValueAtTime(hi ? a : b, t); p.exponentialRampToValueAtTime(lo ? a : b, end); };
    const src = new AudioBufferSourceNode(c, { buffer: this.pink, loop: true }), band = new BiquadFilterNode(c, { type: 'bandpass', Q: 2.4 }), out = new GainNode(c, { gain: 0 });
    glide(band.frequency, 2600, 130); glide(src.playbackRate, 1.5, 0.45);
    src.connect(band).connect(new GainNode(c, { gain: 1.5 })).connect(out);
    const tones = [1, 1.498, 2.01].map((k, i) => { const o = new OscillatorNode(c, { type: 'sine' }); glide(o.frequency, 330 * k, 48 * k); o.connect(new GainNode(c, { gain: 0.13 / (i + 1) })).connect(out); return o; });
    out.gain.linearRampToValueAtTime(0.3, t + 1.5); out.gain.setTargetAtTime(0, t + 2.1, 0.5);
    out.connect(this.world); out.connect(this.room);
    for (const s of [src, ...tones]) { s.start(t); s.stop(end + 0.4); }
    // Chi torna subito indietro non sente due soffi insieme.
    this.passing?.gain.cancelScheduledValues(t); this.passing?.gain.setTargetAtTime(0, t, 0.12); this.passing = out;
  }
  leave() {
    const old = this.stops, t = this.ctx.currentTime;
    this.stops = []; this.beds = null; this.era = null; this.flight = null; this.under = false;
    this.muffle.frequency.setTargetAtTime(20000, t, 0.1);
    this.world.gain.setTargetAtTime(0, t, 0.12);
    old.forEach((s) => s.stop(t + 0.7));
  }
  /** Quasi muto mentre la pagina è nascosta. */
  set hushed(h: boolean) { this.world.gain.setTargetAtTime(h ? 0.12 : 1, this.ctx.currentTime, 0.25); }

  /** Aggiorna i tappeti sonori secondo la posizione di chi ascolta. */
  update(dt: number, x: number, z: number, yaw: number, field: HeightField, submerged = 0) {
    const b = this.beds, e = this.era;
    if (!b || !e) return;
    const a = e.audio, t = this.ctx.currentTime, to = (p: AudioParam, v: number, s = 0.2) => p.setTargetAtTime(v, t, s);
    const pan = (px: number, pz: number) => { const l = Math.hypot(px - x, pz - z) || 1; return (((px - x) * Math.cos(yaw) - (pz - z) * Math.sin(yaw)) / l) * Math.min(0.75, l / 12); };

    const under = submerged > 0.5;
    if (under !== this.under) { this.under = under; this.step('acqua', 1.6); for (let i = 0; i < (under ? 7 : 3); i++) this.blob(rand(190, 620), 0.09, rand(-0.5, 0.5), rand(0.06, 0.16), rand(0, 0.7)); }
    to(this.muffle.frequency, under ? 420 : 20000, 0.06); to(b.deep.gain.gain, 0.5 * submerged, 0.4);

    // Raffiche: il vento cerca un nuovo livello ogni pochi secondi.
    if ((this.gustT -= dt) < 0) { this.gustT = rand(1.4, 5.5); this.gustTo = rand(0.12, 1) ** 1.4; }
    this.gust += (this.gustTo - this.gust) * (1 - Math.exp(-dt * 0.7));
    to(b.wind.gain.gain, a.wind * (0.13 + 0.34 * this.gust)); to(b.wind.filter.frequency, a.windTone * (0.75 + 0.8 * this.gust));
    to(b.gust.gain.gain, a.wind * 0.3 * this.gust ** 2.4); to(b.gust.filter.frequency, a.windTone * (2 + 2.2 * this.gust)); to(b.gust.pan.pan, Math.sin(t * 0.13) * 0.6);

    if (a.sea) {
      const s = field.maskAt(x, z, 0) * 160, inland = Math.exp(-Math.max(0, field.height(x, z) - 0.3) * 0.16), near = a.sea * Math.exp(-Math.max(0, 40 - s) / 60) * inland, [sx, sz] = a.shore ?? [0, 0], side = pan(x + 100 * sx, z + 100 * sz);
      // Ogni frangente è un'onda di rumore che sale, rompe e si ritira.
      if ((this.next.wave -= dt) < 0) {
        this.next.wave = rand(4.2, 7.4);
        const g = b.sea.gain.gain, h = b.hiss.gain.gain, p = rand(0.6, 1) * near;
        g.cancelScheduledValues(t); g.setTargetAtTime(0.42 * p, t, 0.9); g.setTargetAtTime(0.1 * near, t + 2.1, 1.3);
        h.cancelScheduledValues(t); h.setTargetAtTime(0.05 * p, t + 1.1, 0.35); h.setTargetAtTime(0.004 * near, t + 2.2, 1.0);
        b.sea.filter.frequency.setTargetAtTime(1500, t, 0.8); b.sea.filter.frequency.setTargetAtTime(480, t + 2, 1.1);
      }
      to(b.sea.pan.pan, side * 0.5); to(b.hiss.pan.pan, side * 0.7);
    }
    if (a.lava) {
      const lake = Math.max(0, Math.hypot(x - LAVA_LAKE.x, z - LAVA_LAKE.z) - LAVA_LAKE.r), river = nearest(x, z, LAVA_RIVER), d = Math.min(lake, river[0]), [px, pz] = lake < river[0] ? [LAVA_LAKE.x, LAVA_LAKE.z] : [river[1], river[2]];
      const near = 1 / (1 + (d / 34) ** 1.5);
      to(b.lava.gain.gain, 0.16 + 0.85 * near); to(b.lava.filter.frequency, 80 + 190 * near); to(b.lava.pan.pan, pan(px, pz) * 0.6);
      to(b.hiss.gain.gain, 0.022 * near ** 2);
      if ((this.next.pop -= dt) < 0) { this.next.pop = rand(0.15, 0.9); if (near > 0.12) this.blob(rand(55, 130), 0.28 * near, pan(px, pz), 0.24); }
    }
    if (a.bubbling && e.id === 'archeano' && (this.next.bubble -= dt) < 0) {
      this.next.bubble = rand(0.05, 0.2);
      for (const p of HOT_SPRINGS) { const d = Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r); if (d < 45 && Math.random() < 0.6) this.blob(rand(170, 520), 0.2 / (1 + (d / 5) ** 1.6), pan(p.x, p.z), 0.07); }
    }
    if (a.creak && (this.next.creak -= dt) < 0) { this.next.creak = rand(7, 24); if (Math.random() < 0.6) this.iceShot(); else this.iceGroan(); }
  }

  /** Bolla che scoppia: una sinusoide breve che sale di tono. */
  private blob(freq: number, vol: number, pan: number, len: number, wait = 0) {
    const c = this.ctx, t = c.currentTime + wait, o = new OscillatorNode(c, { frequency: freq }), g = new GainNode(c, { gain: 0 }), p = new StereoPannerNode(c, { pan: Math.max(-1, Math.min(1, pan + rand(-0.3, 0.3))) });
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * rand(1.5, 2.3), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.18); g.gain.exponentialRampToValueAtTime(0.0004, t + len);
    o.connect(g).connect(p).connect(this.world); o.start(t); o.stop(t + len + 0.02);
  }
  /** Il ghiaccio che si frattura lontano: le alte frequenze corrono più veloci e arrivano prima. */
  private iceShot() {
    const c = this.ctx, t = c.currentTime, p = new StereoPannerNode(c, { pan: rand(-0.8, 0.8) }), v = rand(0.02, 0.07);
    p.connect(this.room);
    for (let i = 0; i < 2; i++) {
      const o = new OscillatorNode(c, { type: 'sine', frequency: rand(2600, 3800) }), g = new GainNode(c, { gain: 0 }), s = t + i * rand(0.05, 0.16), len = rand(0.22, 0.4);
      o.frequency.setValueAtTime(o.frequency.value, s); o.frequency.exponentialRampToValueAtTime(rand(120, 200), s + len);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.004); g.gain.exponentialRampToValueAtTime(0.0002, s + len);
      o.connect(g).connect(p); o.start(s); o.stop(s + len + 0.05);
    }
  }
  private iceGroan() {
    const c = this.ctx, t = c.currentTime, len = rand(1.6, 3.4), o = new OscillatorNode(c, { type: 'sawtooth', frequency: rand(38, 62) }), f = new BiquadFilterNode(c, { type: 'bandpass', frequency: rand(130, 260), Q: 9 }), g = new GainNode(c, { gain: 0 }), p = new StereoPannerNode(c, { pan: rand(-0.7, 0.7) });
    o.frequency.linearRampToValueAtTime(rand(30, 70), t + len); f.frequency.linearRampToValueAtTime(rand(90, 340), t + len);
    g.gain.linearRampToValueAtTime(0.1, t + len * 0.4); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(f).connect(g).connect(p); p.connect(this.room); p.connect(this.world); o.start(t); o.stop(t + len + 0.05);
  }

  /** Tuono o impatto: un colpo e una lunga coda di brontolii. */
  thunder(delay: number, power: number) {
    const k = this.era?.audio.thunder ?? 0;
    if (!k) return;
    const c = this.ctx, p = new StereoPannerNode(c, { pan: rand(-0.6, 0.6) }), len = rand(3.5, 7);
    const s = new AudioBufferSourceNode(c, { buffer: this.brown, playbackRate: rand(0.5, 0.9) }), f = new BiquadFilterNode(c, { type: 'lowpass', frequency: 260 + 420 * power }), g = new GainNode(c, { gain: 0 }), t = c.currentTime + delay;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1 * power * k, t + 0.09);
    for (let u = 0.4; u < len; u += rand(0.25, 0.7)) g.gain.linearRampToValueAtTime(power * k * rand(0.15, 0.75) * (1 - u / len) ** 1.4, t + u);
    g.gain.linearRampToValueAtTime(0, t + len); f.frequency.setTargetAtTime(90, t, len * 0.35);
    s.connect(f).connect(g).connect(p); p.connect(this.world); p.connect(this.room); s.start(t, rand(0, 2)); s.stop(t + len + 0.1);
  }

  /** Il passo è un tallone e una punta: due soffi di rumore, filtrati secondo il terreno. */
  step(kind: SurfaceKind, force: number) {
    const S: Record<SurfaceKind, { f: number; q: number; v: number; len: number; thud: number; grains: number }> = {
      crosta: { f: 2600, q: 0.9, v: 0.2, len: 0.07, thud: 0.22, grains: 3 }, ghiaia: { f: 1900, q: 0.8, v: 0.26, len: 0.05, thud: 0.12, grains: 6 }, sabbia: { f: 850, q: 0.5, v: 0.2, len: 0.13, thud: 0.12, grains: 1 },
      acqua: { f: 700, q: 0.6, v: 0.3, len: 0.24, thud: 0.08, grains: 2 }, neve: { f: 1500, q: 1.3, v: 0.2, len: 0.1, thud: 0.1, grains: 5 }, ghiaccio: { f: 3600, q: 1.8, v: 0.1, len: 0.045, thud: 0.24, grains: 2 }, roccia: { f: 1300, q: 0.9, v: 0.12, len: 0.05, thud: 0.28, grains: 2 },
    };
    const c = this.ctx, m = S[kind], t = c.currentTime, pan = new StereoPannerNode(c, { pan: rand(-0.12, 0.12) });
    pan.connect(this.world);
    const hit = (at: number, v: number) => {
      const s = new AudioBufferSourceNode(c, { buffer: this.white, playbackRate: rand(0.8, 1.2) }), f = new BiquadFilterNode(c, { type: 'bandpass', frequency: m.f * rand(0.75, 1.3), Q: m.q }), g = new GainNode(c, { gain: 0 }), len = m.len * rand(0.7, 1.4);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.004 + len * 0.15); g.gain.exponentialRampToValueAtTime(0.0003, at + len);
      s.connect(f).connect(g).connect(pan); s.start(at, rand(0, 2)); s.stop(at + len + 0.02);
      if (kind === 'acqua') { f.frequency.setValueAtTime(m.f, at); f.frequency.exponentialRampToValueAtTime(m.f * 3, at + len); }
    };
    for (let i = 0; i < m.grains; i++) hit(t + i * rand(0.01, 0.034), m.v * force * rand(0.35, 1));
    hit(t + rand(0.09, 0.13), m.v * force * 0.45);
    const o = new OscillatorNode(c, { frequency: 92 }), g = new GainNode(c, { gain: m.thud * force });
    o.frequency.exponentialRampToValueAtTime(42, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.11);
    o.connect(g).connect(pan); o.start(t); o.stop(t + 0.12);
  }
}
