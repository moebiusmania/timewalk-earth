# Permiano — design

Approved in conversation on 2027-01-02: option 3, "From beginning to end", and "fine with no sea".

## Why

The Permiano is the next stop on the timeline after the Carbonifero. It is the period in which the ancestors of mammals take over the land, and it ends with the largest extinction known. The walk should let you feel both: first a world full of large animals, then the same place almost empty.

## Approaches

1. **One real place, Texas ≈ 275 Ma.** *Dimetrodon* and its ponds. Honest and simple, but it stops long before the extinction, which is what the period is known for.
2. **One real place, the Karoo ≈ 255 Ma.** Good herds and predators, no *Dimetrodon*, the extinction only told in a card.
3. **From beginning to end (chosen).** An invented walk, disclosed like the last three: Texas, then the Karoo, then a threshold in time, then the same plain after the extinction. It costs more (seven large land animals, herds, a second kind of threshold) and mixes places that were an ocean of time apart.

## What gets built

Walking forward (-z) is walking forward in time.

| Stretch | Real place | What you meet |
| --- | --- | --- |
| Red plain with ponds | Texas, ≈ 275 Ma | *Dimetrodon*, *Eryops*, *Diplocaulus*, walchian conifers, *Calamites* |
| Ford, levee, *Glossopteris* wood | Karoo, ≈ 255–253 Ma | a *Daptocephalus* herd, *Diictodon* pairs, *Pareiasaurus*, *Inostrancevia* |
| Time threshold | the same plain, ≈ 252 Ma | dead trunks, the same river bed dry, hazy light, *Lystrosaurus* |

- **Geography.** The dry bed repeats the exact course of the living river, shifted beyond the threshold: it is the same river. Soil, plants and the first threshold all split along the river's axis (`fromFord`, with the same curve in GLSL), not along a straight line. All water is shallow. The thick wood hides the far side until you are through it.
- **No sea.** First walk since the Proterozoico without a dive. Ponds and river use the existing water at level 0, without `dive`.
- **Thresholds.** Two, in a row: the ford (275 → 253 Ma, along the river's own curve) and the end of the wood (253 → 252 Ma). The first was added on request after the first build, which only had the second. `Threshold` derives the direction of time from `ages`: crossing towards -z goes back in the Devoniano and forward here. An optional `light` on a crossing describes the far side (sun, ambient light, fog and grade), blended over the same seconds as the age. With reduced motion the image does not bend, the light still fades.
- **Herds on land.** With `members > 1`, every walker is a body of its own with its own pace and footing, follows the leader loosely, and treats large neighbours as obstacles.
- **Walking (every era, `stroll`).** An animal strolls between random spots in its territory and rests in between; `rest` is the share of time spent still. Its heading changes only with distance walked, along an arc no tighter than its body: it never pivots on the spot, and backs up when it has no room.
- **Solid animals.** You cannot walk through an animal longer than a metre.
- **Large quadrupeds.** One builder (`life/quadrupedi.ts`, like `pesci.ts` for fish): body, jointed limbs, planted feet. Trunk, muscles and limbs are volumes fused into one closed skin (`life/pelle.ts`), so a leg grows out of its shoulder or hip instead of being stuck to the flank. A foot on the ground moves back exactly as fast as the body moves forward, and stays where it is when the animal stops.
- **Menu date** 260 → 255 Ma.

## What the sources changed

- Texas is "≈ 275 Ma", not 280: the Clear Fork Group is now placed in the Kungurian, and it has no radiometric date of its own.
- *Inostrancevia africana* comes from the last stretch before the extinction (≈ 253 Ma). Its card says so.
- Whether the Karoo dried out is disputed (Smith & Botha-Brink against Gastaldo and colleagues). The card tells both sides and the dry bed is listed as artistic licence.
- The *Glossopteris* collapse 370,000 years before the marine extinction is measured in Australia, not in South Africa.
- On land the extinction took about a million years, in the sea far less. The threshold text must not describe a single bad day.
- Herds are an assumption for *Daptocephalus*. Pairs are documented for *Diictodon*.

## Limits

- No view above 1.5× the frame time of the heaviest existing era at `alta`, 1600×900.
- True sizes. No flashing. No hunting or killing on screen.
- Every card has a source; each animal's card says where and when it was found.

## Non-goals

A sea, *Helicoprion*, animal behaviour beyond walking, stopping, lowering the head and keeping away.
