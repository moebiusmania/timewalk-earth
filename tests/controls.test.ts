import { describe, expect, test } from 'bun:test';
import { type Action, Input, keysToMove, stick } from '../src/game/input';
import { Resolution } from '../src/game/resolution';
import { sanitize } from '../src/game/settings';

describe('tastiera', () => {
  test('WASD e frecce sono equivalenti', () => {
    for (const [a, b] of [['KeyW', 'ArrowUp'], ['KeyA', 'ArrowLeft'], ['KeyS', 'ArrowDown'], ['KeyD', 'ArrowRight']]) expect(keysToMove(new Set([a!]))).toEqual(keysToMove(new Set([b!])));
  });
  test('la diagonale non è più veloce', () => { const [x, y] = keysToMove(new Set(['KeyW', 'KeyD'])); expect(Math.hypot(x, y)).toBeCloseTo(1); });
  test('W e freccia su insieme valgono come un tasto solo', () => expect(keysToMove(new Set(['KeyW', 'ArrowUp']))).toEqual([0, 1]));
  test('tasti opposti si annullano', () => expect(keysToMove(new Set(['KeyA', 'KeyD']))).toEqual([0, 0]));
});

describe('leva del gamepad', () => {
  test('la deriva a riposo è ignorata', () => expect(stick(0.09, -0.08)).toEqual([0, 0]));
  test('a fondo corsa rende il massimo', () => { const [x, y] = stick(0.71, 0.71); expect(Math.hypot(x, y)).toBeCloseTo(1); });
  test('appena fuori dalla zona morta il moto è minimo', () => expect(Math.hypot(...stick(0.16, 0))).toBeLessThan(0.02));
  test('conserva la direzione', () => { const [x, y] = stick(-0.3, 0.6); expect(y / x).toBeCloseTo(-2); });
});

describe('impostazioni', () => {
  test('dati corrotti tornano ai valori iniziali', () => { for (const bad of [null, 3, 'x', [], { fov: 'no', quality: 'massima', volume: NaN }]) expect(sanitize(bad)).toMatchObject({ quality: 'alta', fov: 62, volume: 0.8 }); });
  test('i valori fuori scala sono limitati', () => expect(sanitize({ fov: 500, look: -1, volume: 9 })).toMatchObject({ fov: 85, look: 0.2, volume: 1 }));
});

describe('risoluzione dinamica', () => {
  const run = (r: Resolution, fps: number, sec: number) => { for (let t = 0; t < sec; t += 1 / fps) r.sample(1 / fps); return r.scale; };
  test('resta piena a 60 fps', () => expect(run(new Resolution(), 60, 20)).toBe(1));
  test('scende se la scheda non ce la fa e poi risale', () => { const r = new Resolution(), low = run(r, 28, 3); expect(low).toBeLessThan(0.8); expect(run(r, 60, 120)).toBe(1); });
  test('ignora le pause lunghe, come il cambio di scheda', () => { const r = new Resolution(); for (let i = 0; i < 20; i++) r.sample(3); expect(r.scale).toBe(1); });
});

describe('leggere e saltare', () => {
  const padWith = (held: number[]) => ({ connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i), value: +held.includes(i) })) });
  /** Quel poco di browser che serve a Input; rimosso alla fine di ogni prova. */
  function withInput(run: (t: { input: Input; seen: Action[]; key(code: string, repeat?: boolean): boolean; pad: ((...on: number[]) => void) & { menu(...on: number[]): void } }) => void) {
    const g = globalThis as Record<string, unknown>, names = ['window', 'document', 'navigator'] as const, old = names.map((n) => Object.getOwnPropertyDescriptor(g, n));
    const on = new Map<string, (e: unknown) => void>(), seen: Action[] = [];
    let held: number[] | null = null;
    const listen = { addEventListener: (n: string, f: (e: unknown) => void) => { on.set(n, f); } };
    const pads = () => [held && padWith(held)];
    [listen, { ...listen, pointerLockElement: null }, { getGamepads: pads }].forEach((value, i) => Object.defineProperty(g, names[i]!, { value, configurable: true, writable: true }));
    try {
      const input = new Input({} as HTMLCanvasElement); input.onAction = (a) => seen.push(a);
      run({ input, seen, key: (code, repeat = false) => { let stopped = false; on.get('keydown')!({ code, repeat, preventDefault: () => { stopped = true; } }); return stopped; }, pad: Object.assign((...b: number[]) => { held = b; input.poll(0.016, true); }, { menu: (...b: number[]) => { held = b; input.poll(0.016, false); } }) });
    } finally { names.forEach((n, i) => { if (old[i]) Object.defineProperty(g, n, old[i]!); else delete g[n]; }); }
  }
  test('con il gamepad X legge e non salta, A salta e non legge', () => withInput(({ input, seen, pad }) => {
    pad(2); expect(seen).toEqual(['conferma']); expect(input.takeJump()).toBe(false);
    pad(2); expect(seen).toHaveLength(1);
    pad(); pad(0); expect(seen).toHaveLength(1); expect(input.takeJump()).toBe(true);
    expect(input.device).toBe('gamepad');
  }));
  test('con la tastiera Invio legge, anche senza puntatore bloccato, e tenerlo premuto vale una volta', () => withInput(({ input, seen, key }) => {
    input.poll(0.016, true);
    expect(key('Enter')).toBe(true); key('Enter', true); expect(seen).toEqual(['conferma']);
    key('Space'); expect(input.takeJump()).toBe(true);
  }));
  test('Esc apre il menu e quel tasto non arriva anche al menu', () => withInput(({ input, seen, key }) => {
    input.poll(0.016, true); expect(key('Escape')).toBe(true); expect(seen).toEqual(['sosta']);
    input.poll(0.016, false); expect(key('Escape')).toBe(false); expect(seen).toHaveLength(1);
  }));
  test('A e B tenuti premuti fanno salire e scendere, come Spazio e C', () => withInput(({ input, key, pad }) => {
    pad(0); expect(input.rise).toBe(1); pad(0); expect(input.rise).toBe(1); pad(1); expect(input.rise).toBe(-1); pad(0, 1); expect(input.rise).toBe(0); pad(); expect(input.rise).toBe(0);
    key('Space'); input.poll(0.016, true); expect(input.rise).toBe(1); key('KeyC'); input.poll(0.016, true); expect(input.rise).toBe(0); input.clear(); input.poll(0.016, false); expect(input.rise).toBe(0);
  }));
  test('la A che ha scelto «Riprendi», ancora premuta, non fa salire', () => withInput(({ input, pad }) => {
    pad(); input.poll(0.016, false); pad.menu(0); pad(0); expect(input.rise).toBe(0); expect(input.takeJump()).toBe(false); pad(); pad(0); expect(input.rise).toBe(1);
  }));
  test('nel menu Maiusc e le direzioni girano il pianeta, come la leva destra', () => withInput(({ input, key }) => {
    key('ArrowRight'); input.poll(0.016, false); expect(input.look).toEqual([0, 0]);
    key('ShiftLeft'); input.poll(0.016, false); expect(input.look[0]).toBeGreaterThan(0);
    key('KeyW'); input.poll(0.016, false); expect(input.look[1]).toBeLessThan(0);
  }));
  test('camminando Maiusc fa correre e non gira lo sguardo', () => withInput(({ input, key }) => {
    key('ArrowRight'); key('ShiftLeft'); input.poll(0.016, true); expect(input.run).toBe(true); expect(input.look).toEqual([0, 0]);
  }));
  test('tenendo premuto LB o Q si punta: niente passi, sguardo, salti o letture finché non si lascia', () => withInput(({ input, seen, key, pad }) => {
    pad(4); expect(input.wheel).toBe(true); pad(4, 0, 2); expect(seen).toEqual([]); expect(input.takeJump()).toBe(false); expect(input.rise).toBe(0);
    pad(2); expect(input.wheel).toBe(false); expect(seen).toEqual([]);
    pad(); key('KeyQ'); key('KeyW'); input.poll(0.016, true); expect(input.wheel).toBe(true); expect(input.aim).toEqual([0, -1]); expect(input.move).toEqual([0, 0]);
    key('Enter'); expect(seen).toEqual([]); key('Escape'); expect(seen).toEqual(['sosta']);
    input.clear(); input.poll(0.016, true); expect(input.wheel).toBe(false); expect(input.aim).toEqual([0, 0]);
  }));
  test('la leva destra punta e la punta resta dov’è quando la si lascia', () => withInput(({ input }) => {
    const hold = (y: number) => { Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [{ ...padWith([4]), axes: [0, 0, 0, y] }] }, configurable: true }); for (let i = 0; i < 12; i++) input.poll(0.016, true); };
    hold(-1); expect(input.aim[1]).toBeCloseTo(-1); expect(input.look).toEqual([0, 0]); hold(0); expect(input.aim[1]).toBeCloseTo(-1);
  }));
  test('nel menu LB non apre nulla', () => withInput(({ input, pad }) => { pad.menu(4); expect(input.wheel).toBe(false); }));
  test('con due gamepad collegati risponde quello che si usa', () => withInput(({ input, seen }) => {
    Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [padWith([]), padWith([0])] }, configurable: true });
    input.poll(0.016, false); expect(seen).toEqual(['conferma']); expect(input.device).toBe('gamepad');
  }));
});
