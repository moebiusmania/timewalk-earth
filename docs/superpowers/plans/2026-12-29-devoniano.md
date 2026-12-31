# Devoniano Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A seventh walkable stop: forest, estuary and reef in one walk, with a two-way time threshold at the river mouth.

**Architecture:** The era is data (`src/eras/devoniano.ts`) over the existing engine. Three small engine additions carry what is new: persistent living stands (`EraDef.stands`), water that changes colour along z (`SeaParams.murk`), and a threshold (`EraDef.crossing` + `src/game/crossing.ts`).

**Tech Stack:** Bun, Vite, TypeScript, three.js with raw GLSL, bun:test.

**Spec:** docs/superpowers/specs/2026-12-29-devoniano-design.md

## Global Constraints
- In-app text and code comments in Italian; every fact has an entry in `sources`; departures from data go in `licence`.
- True sizes. Moment stays 380 Ma. No git here, so no commits.
- No flashing; `prefers-reduced-motion` gets no distortion and no fast time.
- Frame time at `alta`, 1600×900: no Devoniano view above 1.5× the heaviest existing era on this machine.

## Review Focus
1. Standing still, or stepping back and forth, on the threshold: fires once per real crossing. → Task 4
2. A 3 m fish in a river 25 m wide: never on the bank, never out of the water. → Task 3
3. Arriving, pausing, or leaving the era during a warp: picture, clock and text go back to normal. → Task 4
4. Dense trees: the guide still finds a way from the start to the reef, and nobody is stuck at spawn. → Task 2
5. Turning around on the line and going straight back while the first text is still up: the second text replaces it. → Task 4

---

### Task 1: The place
**Files:** `src/eras/layout.ts`, `src/eras/timeline.ts`, `tools/terrain.ts`, `tests/world.test.ts`
**Produces:** `EraId` includes `'devoniano'`; `MOUTH: number` (z of the river mouth and threshold), `DEVON_REEFS`, `SPAWN.devoniano`. Mask: r offshore distance / 160 from the reef outwards, g forest (land) / hard ground (sea), b mats and litter, a rock and reef.
- [x] Test: walking along the river bank and then seaward meets forest floor (h > 0.3), estuary (−3.4 < h < −0.8), reef slope (h < −5), in this order; the river is at least 3.2 m deep somewhere between z 30 and 150.
- [x] Write `devoniano(): Def`; run `bun run terrain devoniano`; tests pass.

### Task 2: The forest (measured first)
**Files:** `src/eras/types.ts` (`StandParams`, `EraDef.stands`), `src/engine/world.ts`, `src/engine/props.ts`, `src/engine/life/devoniano.ts`, `src/engine/species.ts`, `src/game/compass.ts`, `src/game/gaze.ts`, `src/eras/devoniano.ts`
**Produces:** `StandParams = { species; count; size; shapes; bias; area?; solid?: { r: number; top: number }; chance(s) }`. `World.each(species)` and `survey` also see stands.
- [x] Test: from spawn, `Paths` reaches the river mouth and the reef with the real colliders; no collider within 3 m of spawn.
- [x] Trees, thickets, burnt trunks; shade on the forest floor. Measure frame time against every other era; tune until inside the constraint.

### Task 3: Water and animals
**Files:** `src/engine/water.ts` (`SeaParams.murk`), `src/engine/world.ts`, `src/engine/motion.ts` (`swim` turns home where the water ahead is too shallow), `src/engine/life/pesci.ts` (shared fish builder moved out of `siluriano.ts`), `src/engine/life/devoniano.ts`
**Produces:** `seaAt(sea, z): { absorb: V3; scatter: V3 }`.
- [x] Test: `seaAt` is fully murky upstream, clear on the reef, monotonic between. `swim` in a 25 m channel for 5 minutes never leaves the water. Every species keeps to its own side of `MOUTH`.
- [x] Build the animals one at a time, each checked in a portrait from two sides.

### Task 4: The threshold
**Files:** `src/game/crossing.ts`, `src/engine/pipeline.ts`, `src/engine/world.ts`, `src/game/audio.ts`, `src/ui/visor.ts`, `src/ui/style.css`, `src/main.ts`, `src/dev.ts`, `tests/crossing.test.ts`
**Produces:** `type Crossing = { z: number; ages: readonly [land: number, sea: number]; back: Passage; forth: Passage }`, `type Passage = { title: string; text: string }`, `class Threshold { constructor(c: Crossing, z: number); update(dt: number, z: number): 'back' | 'forth' | null; readonly warp: number; readonly age: number; readonly way: -1 | 0 | 1; reset(z) }`.
- [x] Tests: fires once each way; not within `SLACK` metres of the line; `age` runs between the two ages and ends exactly on the right one; `warp` starts and ends at 0 and never jumps more than 0.1 per frame; turning back mid-warp reverses without a jump.
- [x] Effect, clock, sound, text; menu still open during a warp freezes nothing; leaving the era clears it.

### Task 5: Texts, menu picture, docs, full proof
**Files:** `src/eras/devoniano.ts`, `package.json` (`stills`), `public/assets/menu/devoniano.jpg`, `README.md`, memory
- [x] Tour lists every reachable observation; every animal has «trovato in» and «età»; `licence` says «inventato», `intro` «mai esistito».
- [x] `bun run test`, `bun run build`, a real walk in the browser through the threshold both ways, all quality levels load.
