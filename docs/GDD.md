# Rust City — Game Design Document

**Version:** 0.1 · **Updated:** 2026-12-03 · [Features](#feature-index) · [Decisions](#decisions) · [Change log](#change-log)

## Summary
You are Tock, a small telescoping lamplighter robot in a soot-stained dieselpunk city. You walk, stretch, crouch, pocket odd bits of junk and coax stubborn machinery back to life, one hand-inked screen at a time. Nobody speaks or writes: every goal, clue and joke is a pencil thought bubble. The vertical slice ends when the dead lamp over the Lamp Stair glows again and Tock's moth companion comes home.

| | |
|---|---|
| Genre and camera | 2D point-and-click puzzle adventure; fixed side-on diorama per screen, slight parallax |
| Audience | Teens and adults who like slow, tactile puzzle games; no reflex skill needed [ASSUMPTION] |
| Platforms and input | Desktop browsers, mouse only; touch later [ASSUMPTION] |
| Session | Vertical slice: 3 screens, 15–25 minutes first time [ASSUMPTION] |
| Engine | TypeScript + Vite + Phaser (WebGL); rules in plain TypeScript so scenes can port to Godot 4 |
| Scope | Vertical slice first; full game length undecided |
| References | Amanita Design's *Machinarium*: reach-limited interaction, a stretching body, wordless bubbles, hints behind a mini-game. Setting, cast, screens and puzzles are our own |

## Pillars
1. **Nothing is written.** Goals, clues, trades and menus are drawings and sounds. A puzzle that needs a caption is redesigned; numerals and letters count as captions.
2. **The body is the cursor.** Tock can only touch what he can physically reach at his current height. Every screen asks for a walk, a stretch or a crouch; no interaction happens at a distance.
3. **You cannot get stuck, only puzzled.** No deaths, timers, one-way doors or wasted items. Every reachable state can still reach the ending, and a test proves it.
4. **Drawn by a shaky hand.** Wobbly ink, rust and warm lamp pools on every pixel, including UI and debug-free builds. A flat rectangle or a neon colour is a bug.
5. **Machines answer back.** Every click gets a clunk, a hiss or a shrug. Close-up panels are physical objects with weight, never abstract boards.

## Core loop
```
look around → find what is out of reach or broken → walk / stretch / crouch to it
→ pocket or combine junk → use it on the world or solve a close-up panel
→ something in the city wakes up → a new place or need appears → back
```
- **Seconds:** [reach and stretch](features/reach-and-stretch/design.md), thought bubbles, foley feedback.
- **Minutes:** [inventory and combining](features/inventory/design.md), close-up mini-games, carrying things between screens.
- **Session and between sessions:** finish [the Lamp Quarter slice](features/lamp-quarter-slice/design.md); autosave resumes mid-puzzle.

## Feature index

| Feature | Status | Scope | Summary | Docs |
|---|---|---|---|---|
| Lamp Quarter slice | designed | MVP | Three linked screens, ten interactions, two mini-games; ends when the lamp is lit | [design](features/lamp-quarter-slice/design.md) |
| Reach and stretch | designed | MVP | Walk to stand-points; three body heights gate what Tock can touch and where he fits | [design](features/reach-and-stretch/design.md) |
| Inventory | designed | MVP | Chest-compartment pickup, auto-hiding top bar, drag to combine or use | [design](features/inventory/design.md) |
| Thought bubbles | idea | MVP | Sketchy pencil bubbles for goals, trades, refusals and daydreams; the only way anyone communicates | — |
| Mini-game overlays | idea | MVP | Zoom into a brass-and-rivet panel; exit any time, no fail state, solved panels latch (slice rules live in the slice note) | — |
| Hints | idea | MVP | Lightbulb gives one bubble for this screen's next obstacle; the sketchbook walkthrough opens after a clockwork-key mini-game of about 20 s | — |
| Idle animations | idea | MVP | After 10 s without input Tock oils a joint, taps a foot or daydreams | — |
| Atmosphere | idea | MVP | Four or more depth layers per room, dust motes, steam, vignette, paper grain, lamp flicker and bloom | — |
| Foley and ambience | idea | MVP | Procedural clunks, hisses and sighs with per-play variation; room ambience loops; no speech | — |
| Save | idea | MVP | Versioned JSON autosave of the pure game state on every change | — |
| Gear menu | idea | later | Pictogram-only corner menu: sound, restart, quit | — |
| Further chapters | idea | later | The stair beyond the lit lamp leads into the upper city | — |

## Milestones
1. **M1, ink greybox of the slice:** reach and stretch, inventory, all three rooms with rough inked art, both mini-games, save · done when: a fresh player can light the lamp start to finish, and the soft-lock test passes on the real state module.
2. **M2, alive:** thought bubbles for every refusal and trade, hints, idle animations, foley and ambience · done when: three first-time players finish without being told anything.
3. **M3, final art pass:** all four depth layers per room, atmosphere shaders, final animation · done when: each room's Playwright screenshot passes the look-and-feel review with no flat primitives.

## Direction
- **Art.** Hand-inked, slightly wobbly contours over watercolour washes; nothing ruler-straight, no two railings alike. Surfaces: rusted iron `#7A3E26`, soot charcoal `#242220`, weathered ochre `#B88B4A`, verdigris teal `#4E6B66`, dusty sepia sky. Interactive things sit in pools of tungsten amber `#F2B857`; everything else falls into cool smog shadow. That contrast is how the player finds hotspots, so no highlight outlines.
- **Layers.** Every room: hazy sky and city silhouette (parallax), painted midground architecture, depth-sorted props and characters, dark foreground pipes and cables.
- **UI.** Diegetic and wordless: a rusty inventory bar that slides down from the top edge, a small gear in the corner, a lightbulb and a locked sketchbook for hints. No fonts ship in the game.
- **Audio.** Foley first: metal on metal, steam, water, Tock's servo sighs. Sparse, melancholy ambience; no voiced words.
- **Tone.** Melancholic but warm. Tock is small, patient and a little vain about his lamp. Failure is a shrug, never a punishment.

## Game-level acceptance
- From every reachable state of the slice the ending is still reachable. *(design model, 2026-12-03: 108 abstract states, 0 dead ends; must be re-proven by a unit test over the real state module)*
- A first-time player finishes the slice without reading any text, because there is none: no glyphs, letters or numerals are rendered in gameplay.
- Every room screenshot shows four or more depth layers and no flat-colour primitive.

## Decisions

| ID | Date | Decision | Alternatives considered | Why | Affects |
|---|---|---|---|---|---|
| D-001 | 2026-12-03 | The slice is three screens in a row (Lamp Stair ↔ Tinker's Yard ↔ Boiler Loft) with one goal: relight the lamp | a single large scrolling screen; a hub with four exits | the brief asks for three screens; a row keeps backtracking short and the room graph trivial to test | [slice](features/lamp-quarter-slice/design.md) |
| D-002 | 2026-12-03 | All puzzle flags are monotonic and no use of an item is ever wasted | allow resettable world state with a restart button | makes "zero soft-locks" provable by search and keeps autosave simple | [slice](features/lamp-quarter-slice/design.md), [inventory](features/inventory/design.md) |
| D-003 | 2026-12-03 | Tock has three discrete heights (short, normal, tall), not a continuous stretch | continuous height with thresholds | discrete states are testable in the pure state module and readable in animation | [reach and stretch](features/reach-and-stretch/design.md) |
| D-004 | 2026-12-03 | Hotspots are found by lamp light and cursor change, never by outlines or a "show all" key | hotspot highlight key | pillars 1 and 4; lighting already has to pool on interactives | [slice](features/lamp-quarter-slice/design.md) |
| D-005 | 2026-12-03 | Target Phaser 4 for the scaffold [ASSUMPTION, PM owns `package.json`] | Phaser 3.90 | new project; Phaser 4's filter system is the supported path for vignette, grain and bloom | Atmosphere |

## Open questions
- **Assumptions to confirm:** audience and mouse-only desktop; 1920×1080 design resolution; slice length 15–25 minutes; Phaser 4 (D-005); foley authored offline with chirp and varied at runtime, as opposed to fully synthesised in the browser; sketchbook stays unlocked per room until that room's next obstacle changes; names (Tock, Flit, the Scale-keeper) are for docs only.
- **Risks:**
  - *Can generated art reach the hand-inked look?* Find out in M1 with one finished prop and one finished background before drawing the rest.
  - *Is reach-limited clicking charming or tiresome?* Watch for repeated shrugs on the same hotspot in M2 playtests.
  - *Do players discover stretch and crouch unprompted?* The first two hotspots on the Lamp Stair teach them; measure time to first stretch.
  - *`assets/backgrounds/**`, `docs/**` and the build config files have no owner in `AGENTS.md`.* Needs a PM ruling before parallel work starts.

## Change log
**0.1 (2026-12-03):** first draft; slice, reach and stretch, and inventory designed; D-001 to D-005 logged.
