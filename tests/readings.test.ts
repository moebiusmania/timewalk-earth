import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { clearReadings, loadReadings, readingId, saveReading } from '../src/game/readings';
import { ERAS } from '../src/eras';
import { ERA_IDS } from '../src/eras/layout';

const KEY = 'timewalk.letture', before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const put = (value: unknown) => Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });
let kept: Map<string, string>;
beforeEach(() => { kept = new Map(); put({ getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) }); });
afterEach(() => { if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete (globalThis as { localStorage?: unknown }).localStorage; });

describe('letture ricordate', () => {
  test('alla prima visita non c’è nulla, poi si ritrova ciò che si è letto', () => { expect(loadReadings().size).toBe(0); saveReading('adeano/Scorie'); expect([...loadReadings()]).toEqual(['adeano/Scorie']); });
  test('due finestre aperte non si cancellano a vicenda', () => { saveReading('adeano/Scorie'); saveReading('cambriano/Choia'); expect([...loadReadings()].sort()).toEqual(['adeano/Scorie', 'cambriano/Choia']); });
  test('dopo aver azzerato tornano solo le letture nuove', () => { saveReading('adeano/Scorie'); saveReading('cambriano/Choia'); clearReadings(); expect(loadReadings().size).toBe(0); saveReading('adeano/Fumarole'); expect([...loadReadings()]).toEqual(['adeano/Fumarole']); });
  test('dati corrotti non fermano il gioco', () => {
    for (const bad of ['', '{', 'null', '3', '{"a":1}']) { kept.set(KEY, bad); expect(loadReadings().size).toBe(0); }
    kept.set(KEY, '["adeano/Scorie",4,null]'); expect([...loadReadings()]).toEqual(['adeano/Scorie']);
  });
  test('senza memoria del browser vale solo questa visita', () => { const no = () => { throw new Error('negato'); }; put({ getItem: no, setItem: no, removeItem: no }); expect(loadReadings().size).toBe(0); expect(() => { saveReading('adeano/Scorie'); clearReadings(); }).not.toThrow(); });
  test('ogni informazione ha un nome suo, in tutte le epoche', () => { const all = ERA_IDS.flatMap((id) => ERAS[id].content.observations.map((o) => readingId(id, o))); expect(new Set(all).size).toBe(all.length); });
});
