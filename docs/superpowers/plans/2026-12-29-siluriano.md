# Siluriano Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open the sixth stop, a composed Silurian coast walkable from a green valley to the open sea, with a crouch.

**Architecture:** Everything goes in existing layers: terrain Def in `tools/terrain.ts`, era file in `src/eras`, species file in `src/engine/life`, crouch in `Player`. The creek is a tidal creek whose bed is below sea level, so the existing sea fills it. The breaker mask (channel r) starts at the bar, so the lagoon is calm.

**Tech Stack:** Bun, Vite, TypeScript, three.js raw GLSL.

**Spec:** `docs/superpowers/specs/2026-12-29-siluriano-design.md`

## Global Constraints
- In-app text and code comments in Italian; every fact has an entry in `sources`; departures from data go in `licence`.
- No objectives, no touch, no new UI components. No git repository: no commits.
- Species: body length 1, snout toward -z, back +y, three decreasing `lods`.

## Review Focus
1. Crouching in shallow water puts the eye under the surface: the view must turn to underwater and swimming must not start. (Task 1)
2. Crouching then jumping, swimming or walking off a step: the eye comes back up smoothly. (Task 1)
3. Dense stromatolites with colliders could wall off the bar: there must always be a way across. (Task 5)
4. Species that live in one zone must not appear in another (eurypterids on land, plants under water). (Task 4)
5. Tall swimmers clamped in shallow water could cut the bottom or the surface. (Task 4)

### Task 1: Crouch
**Files:** `src/game/player.ts`, `src/ui/visor.ts`, `tests/world.test.ts`
**Produces:** `Player.crouch: number` (0–1, read-only from outside); eye height `EYE - CROUCH * crouch`, `CROUCH = 1.15`.
- [ ] Tests: holding `rise: -1` on land for 1 s lowers the camera (`apply`) by more than 1 m and `y` is unchanged; releasing brings it back; walking crouched is slower than 0.6× normal; in 1 m of water crouching puts the camera under the level while `diving` stays false; jumping while crouched stands up.
- [ ] Implement: target 1 when grounded and `rise < 0`, exponential approach; speed × 0.45 at full crouch.
- [ ] Add the row `[['C'], ['B'], 'abbassati', 'terra']` to `CONTROLS`.

### Task 2: Stop, terrain, planet map
**Files:** `src/eras/layout.ts`, `src/eras/timeline.ts`, `src/eras/looks.ts`, `tools/terrain.ts`, `tests/world.test.ts`
**Produces:** `EraId` includes `'siluriano'`; `CORAL_KNOLLS`; mask r = offshore distance measured from the bar, g = wet green on land / hard ground under water, b = mats, a = rock.
- [ ] Tests: from the spawn, yaw 0, the walker crosses in order land → lagoon (deepest 1–2.4 m) → bar (< 0.9 m) → below 5 m, in under 170 s.
- [ ] Def `siluriano()` (seed 422), `bun run terrain siluriano`, `MAP_AGES` + 422, `bun run planet`.

### Task 3: Species
**Files:** create `src/engine/life/siluriano.ts`; modify `src/engine/species.ts`
**Produces:** `SILURIANO = { cooksonia, centopiede, kampecaride, eurypterus, acutiramus, nerepisacanthus, guiyu, megamastax, entelognathus }`
- [ ] The existing `modelli` test covers each (finite, lods decreasing, size 0.6–2.6).
- [ ] Portraits with `bun run shoot`, corrected until they match the described anatomy.

### Task 4: Era definition
**Files:** create `src/eras/siluriano.ts`; modify `src/eras/index.ts`; `tests/life.test.ts` or `tests/world.test.ts`
- [ ] Tests: every observation whose thing is an animal of the three sites has a «trovato in» row; each settled species finds places only in its zone (land h > 0.2; lagoon h < 0; open sea h < -2.4 and beyond the bar); swimmers' homes are deep enough for `height[0]` + size.
- [ ] Content, materials, rocks, stromatolites, life, sound.

### Task 5: See it
- [ ] Screens of every zone, crossing the bar with the real colliders in the browser, frame time compared with the Ordoviciano, `public/assets/menu/siluriano.jpg`, `stills` script.

### Task 6: README, memory, full proof
- [ ] README table, controls, sources, «sei tappe», planet note; memory file; `bun run test`, `bun run build`.
