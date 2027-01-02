# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Timewalk is a first-person walk on the ancient Earth, in the browser: from orbit you scroll through the planet's history, then drop into an epoch and explore it on foot. TypeScript, three.js with custom shaders, Vite, Bun. No UI framework. Git remote: `github.com/moebiusmania/timewalk-earth` (public, SHA-256 object format). `README.md` (Italian) has the player controls, scope and full source list. Code is AGPL-3.0, original content CC BY 4.0; a new source or third-party asset goes in both `CREDITS.md` and `README.md`, and `vite.config.ts` copies the credit and license files into `dist/`.

## Commands

```sh
bun run dev                 # http://localhost:5173
bun run check               # tsc --noEmit
bun run test                # bun test tests
bun test tests/world.test.ts -t devoniano   # one file, filtered by name (era id works)
bun run build               # type check + dist/
bun run terrain [era]       # regenerate public/assets/terrain (needed after layout.ts or terrain.ts changes; tests read these files)
bun run shoot <dir> <era>[:x,z,yaw,pitch[,alt[,fov[,walkSpeed]]]]   # headless GPU screenshots; needs `bun run dev` running
bun run shoot <dir> cambriano:@trilobite,2.4,0.7,2.4                # animal portrait: azimuth, elevation, distance in body lengths
bun run stills              # re-render arrival images in public/assets/menu (needs dev server)
bun run assets|planet       # re-download and prepare scans / planet maps (large, into .cache)
```

Pushing to `main` tests, builds and deploys to GitHub Pages (`.github/workflows/pages.yml`). The site lives under a subpath, so asset URLs must go through `import.meta.env.BASE_URL`.

There is no linter. `shoot` and `stills` use `/usr/bin/brave` unless `BROWSER=` is set; `SIZE=`, `Q=` (quality) and `URL=` also apply. `?prova&era=<id>` in dev loads an era with no menu (`src/dev.ts`). Visual changes are verified with `shoot` images; effects such as trails and motion blur only show with a walk speed.

## Architecture

**Data-driven eras.** Each walkable epoch is one `EraDef` (`src/eras/types.ts`) in `src/eras/<id>.ts`: sky, ground layers, era GLSL, rocks, plants, sea, life, audio, `surfaceAt`/`blocked`, and `content` (all user-facing text, facts, observations, sources). The engine (`src/engine`) and game logic (`src/game`) consume this definition; era-specific behaviour belongs in the definition, not in `if (id === ...)` branches.

**Shared geography.** `src/eras/layout.ts` holds positions (lakes, reefs, river axis, spawn points) read by both the offline terrain generator (`tools/terrain.ts`) and the runtime. Whatever carves a basin and whatever fills it must use the same constants. Units are metres; -z is forward on entry.

**Life.** Animals and algae are built in code (`src/engine/life/<era>.ts`, helpers in `anatomy.ts`, `pesci.ts` for fish and `quadrupedi.ts` for four-legged animals, whose trunk, limbs and muscles are fused into one closed skin by `pelle.ts`), registered in `engine/species.ts`, placed by `fauna.ts` from the era's `life` list, moved by `motion.ts`. `stand.ts` plants are different: they exist everywhere and block the walker.

**Observations.** `gaze.ts` decides what is being looked at (a place, a sky region, a species or a ground type), `compass.ts` where each one is, `guide.ts` + `route.ts` walk the player along `content.tour`, `engine/trail.ts` draws the path. Any new observation reachable on foot must be added to `tour` by title (a test checks it). An observation's `source` is the beginning of an entry in `sources`.

**Wiring.** `src/main.ts` owns the frame loop and the screen transitions (orbit → menu → loading → world). Menus never pause the world. `engine/world.ts` assembles and renders an era; `engine/planet.ts` is the orbital view, driven by `eras/timeline.ts` (all stops) and `eras/looks.ts` (planet appearance per stop). DOM UI is in `src/ui`.

**Adding an epoch:** id in `EraId` and `ERA_IDS` plus `SPAWN` (`layout.ts`), definition in `ERAS` (`eras/index.ts`), terrain `Def` in `tools/terrain.ts`, new species in `engine/life/<id>.ts` spread into `ANATOMY`, generated terrain, and `public/assets/menu/<id>.jpg` (add it to the `stills` script in `package.json`). The menu then makes it explorable.

## Project rules

- All UI and scientific content is in Italian, as are most code comments. Identifiers mix Italian and English; follow the surrounding file.
- Scientific claims need a source (era `sources`, and README "Fonti scientifiche"). Where the scene departs from the data, say so in the era's `content.licence` ("Licenza artistica").
- Siluriano, Devoniano and Carbonifero are invented composites of three real fossil sites each, Permiano of two (Texas and the Karoo, the latter before and after the extinction); this is disclosed in the scene title, arrival text, data sheet and each animal's "Trovato in" line.
- No objectives and no touch controls for now; keyboard+mouse and gamepad must both work everywhere, and `prefers-reduced-motion` is honoured.
