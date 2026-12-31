# Carbonifero Implementation Plan

> Steps use checkbox (`- [x]`) syntax for tracking. Executed inline, in this order.

**Goal:** An eighth walkable stop: scale-tree forest, clearing and drowned coast in one walk, with animals that walk on land and fly.

**Architecture:** The era is data (`src/eras/carbonifero.ts`) over the existing engine. Small engine additions carry what is new: two habits for animals with a home (`cammina`, `vola`) beside `nuota`, their steering rules (`stroll`, `fly`) in `motion.ts`, and stands at chosen places (`StandParams.at`).

**Tech Stack:** Bun, Vite, TypeScript, three.js with raw GLSL, bun:test.

**Spec:** docs/superpowers/specs/2026-12-31-carbonifero-design.md

## Global Constraints
- In-app text and code comments in Italian; every fact has an entry in `sources`; departures from data go in `licence`.
- True sizes. Moment stays 310 Ma. No git here, so no commits.
- No flashing.
- Frame time at `alta`, 1600×900: no Carbonifero view above 1.5× the heaviest existing era on this machine.

## Review Focus
1. A 2.3 m animal among solid trunks: never through a trunk, never into the water, never stuck spinning. → Task 3
2. Flying animals: never into the ground, a trunk, or the face of whoever stands still. → Task 3
3. Dense forest: the guide finds a way from the start to the bay, nobody is stuck at spawn or on a stump. → Task 2
4. *Hylonomus* is always there to be found beside a stump. → Task 3
5. Existing eras: swimmers behave exactly as before. → Task 3

---

### Task 1: The place
**Files:** `src/eras/layout.ts`, `src/eras/timeline.ts`, `tools/terrain.ts`, `tests/world.test.ts`
**Produces:** `EraId` includes `'carbonifero'`; `GLADE`, `MERE`, `STUMPS`, `SPAWN.carbonifero`. Mask: r offshore distance, g forest (land) / hard ground (sea), b wet ground and mats, a drowned forest (sea) / open wood (land).
- [x] Test: from spawn seaward one meets forest, clearing, coast, drowned forest, bay, in this order; two thirds on land; pools in the forest; the lake in the clearing.
- [x] Write `carbonifero(): Def`; run `bun run terrain carbonifero`; tests pass.

### Task 2: The forest (measured first)
**Files:** `src/eras/types.ts` and `src/engine/stand.ts` (`at`), `src/engine/life/carbonifero.ts`, `src/engine/species.ts`, `src/eras/carbonifero.ts`, `src/eras/index.ts`
- [x] Test: every stump of `STUMPS` stands exactly there; from spawn `Paths` reaches clearing and bay with the real colliders.
- [x] Trees, undergrowth, stumps, dead trunks. Measure frame time against every other era; tune until inside the constraint.

### Task 3: Animals on land and in the air
**Files:** `src/engine/motion.ts` (`stroll`, `fly`), `src/engine/fauna.ts` (`Rover` habits), `src/engine/world.ts`, `src/engine/life/carbonifero.ts`
- [x] (run: 400 s per walker and 200 s per flier in the test wood, plus the real forest) Tests: 10 minutes among trunks beside water without touching either; keeps to its range; steps aside from a person; a flier stays between its heights and off the trunks.
- [x] Build the animals one at a time, each checked in a portrait from two sides.

### Task 4: Texts, menu picture, docs, full proof
**Files:** `src/eras/carbonifero.ts`, `package.json` (`stills`), `public/assets/menu/carbonifero.jpg`, `README.md`, memory
- [x] Tour lists every reachable observation; every animal has «trovato in» and «età»; `licence` says «inventato», `intro` «mai esistito».
- [x] `bun run test`, `bun run build`, a real walk in the browser, all quality levels load.
