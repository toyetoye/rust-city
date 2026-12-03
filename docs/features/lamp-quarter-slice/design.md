# Lamp Quarter slice

**Status:** designed · **Updated:** 2026-12-03 · [GDD](../../GDD.md)

The vertical slice: three linked screens in the lowest quarter of Rust City. The great lamp over the Lamp Stair dies, Tock's moth companion Flit drifts off into the dark, and Tock has to find a bulb and get current back to the socket. It exercises every core mechanic once alone and once in combination, and it serves pillar 3: there is no way to get stuck.

## Story beats (all wordless)
1. **Opening.** Night. Tock dozes on his charging hook in an alcove under the footbridge. The lamp flickers and dies; Flit circles the dark glass twice and flutters off east. Tock wakes; a sepia memory bubble shows the lamp glowing with Flit around it, then the bubble's lamp goes dark.
2. **Ending.** The lamp catches, an amber pool spreads down the stair, Flit returns and settles on Tock's head. The light reveals an upper stair that was black until now.

## Rooms
Three rooms in a row. Every exit works in both directions at all times.

```
[R1 lamp-stair] ⇄ [R2 tinkers-yard] ⇄ [R3 boiler-loft]
```

| Room | Sky and far layer | Midground | Props and characters | Foreground silhouette |
|---|---|---|---|---|
| R1 `lamp-stair` | sepia smog, leaning chimney stacks, a far viaduct | canal wall, iron footbridge, Tock's alcove, the tall lamp post | grate, wire coil on the railing, Tock | sagging cables, a dripping outfall pipe |
| R2 `tinkers-yard` | the same stacks from further east, a slow airship | shop fronts, the Scale-keeper's booth, boiler-house wall with a vent | wheel-less handcart, shuttered fuse board, bulb in a glass case | awning chains, a bent railing |
| R3 `boiler-loft` | skylight with soot-streaked glass and city glow | riveted boiler, generator, pipe runs | valve manifold, high shelf, steam leak | hanging chains, a big pipe elbow |

## Hotspots

| ID | Room | Needs height | What happens |
|---|---|---|---|
| `r1.wire` | R1 | tall | Take the copper wire coil from the bridge railing |
| `r1.grate` | R1 | short | Look: the metallic glint of a handwheel in the drain water, out of arm's reach. No bubble names a tool. With the magnet line: fish out the handwheel |
| `r1.lamp` | R1 | tall | Empty socket. With the bulb: fit it. Lights at once if the circuit is closed, otherwise when it closes |
| `r2.cart` | R2 | short | Take the horseshoe magnet stuck under the handcart |
| `r2.keeper` | R2 | normal | The Scale-keeper's arm squeals. Bubble: a balance with an oil can in one pan and the bulb in the other. With the oil can: trade for the bulb |
| `r2.bulbcase` | R2 | normal | The Scale-keeper waves Tock off and shows the trade bubble again |
| `r2.vent` | R2 | tall | Peek into the loft: the manifold with one bare valve stem and a dotted outline where a wheel should be |
| `r2.fuseboard` | R2 | normal | Steam off: a brass shutter covers it; bubble shows a slack pressure gauge. Steam on: opens the contact-board mini-game |
| `r3.shelf` | R3 | tall | On the near side of the leak. Take the oil can |
| `r3.leak` | R3 | short to pass | A steam leak crosses the walkway at head height. Walking in at normal height stops Tock at its edge with a flinch; crouched he passes under |
| `r3.manifold` | R3 | normal | On the far side of the leak; its stand-point is outside the leak's low zone. Without the wheel: bubble of the bare stem and a wheel outline. With the handwheel: fit it. Wheel fitted: opens the valve mini-game |

## Items

| ID | Got from | Used on | Notes |
|---|---|---|---|
| `wire` | `r1.wire` | combine with `magnet` | |
| `magnet` | `r2.cart` | combine with `wire` | |
| `magline` | `wire` + `magnet` | `r1.grate` | the only recipe in the slice |
| `handwheel` | `r1.grate` | `r3.manifold` | |
| `oilcan` | `r3.shelf` | `r2.keeper` | |
| `bulb` | `r2.keeper` | `r1.lamp` | |

## Puzzle dependency graph

```
take wire (R1, tall) ──────┐
                           ├─ combine → magnet line ─ fish handwheel (R1, short)
take magnet (R2, short) ───┘                               │
                                                fit handwheel (R3, past the leak)
                                                           │
                                                 valve mini-game → steam on
                                                           │
                                          contact-board mini-game (R2) → circuit closed ──┐
                                                                                          ├─ LAMP LIT
take oil can (R3, tall) ─ trade with Scale-keeper (R2) → bulb ─ fit bulb (R1, tall) ──────┘
```

Two branches that can be done in either order and interleaved. The shortest playthrough is 10 interactions and 6 room changes.

## Rules
1. **Flags only ever turn on:** `wire.taken`, `magnet.taken`, `oilcan.taken`, `grate.fished`, `keeper.oiled`, `manifold.wheelFitted`, `steam.on`, `circuit.closed`, `lamp.bulbFitted`. Nothing in the slice turns a flag off.
2. The slice is won when `lamp.bulbFitted` and `circuit.closed` are both set; the ending plays in R1, on arrival if the player is elsewhere when the second one is set.
3. Every item has exactly one use, and that use always succeeds when attempted in the right place. Any other use returns the item to the bar unharmed ([inventory](../inventory/design.md)).
4. Height requirements come from [reach and stretch](../reach-and-stretch/design.md). Tock can change height anywhere except under a low ceiling, so a height requirement can never block progress.
5. Mini-games can be left at any time, keep their arrangement when left, have no fail state, and latch when solved (a pawl clunks and the panel stops accepting input).
6. `r2.fuseboard` cannot be opened before `steam.on`; `r3.manifold` cannot be opened before `manifold.wheelFitted`.
7. Nothing in the slice moves on a timer except cosmetic animation; the steam leak is constant, not rhythmic.
8. `r3.leak` is a low zone that spans the walkway but ends before `r3.manifold`'s stand-point. Tock crawls under it short, comes out the far side, and stands back up to normal there to work the manifold. No hotspot's stand-point in the slice lies inside a low zone.
9. **Flit.** In R2 and R3, while that room has a step whose prerequisites are all met, Flit circles slowly near (not on) that step's hotspot, dim and small, and cannot be clicked. With several such steps he picks the one listed first in the Hotspots table. If the room has none, he is not there. He is absent from R1 until the ending.
10. **Lightbulb hint for the grate.** The Tier 1 hint in R1, while the handwheel is still in the drain and Tock holds no magnet line, is a bubble of the magnet's outline dangling into the grate. This is the only place the magnet outline is shown.

## Mini-games

**Valve manifold (R3).** Three handwheels and three pressure gauges, each gauge with a painted amber wedge and no numbers. Each wheel clicks through 4 positions (0 to 3 quarter-turns) and feeds two gauges: gauge A reads wheel 1 + wheel 2, gauge B reads wheel 2 + wheel 3, gauge C reads wheel 1 + wheel 3. Wedges sit at A = 3, B = 4, C = 3, which has one solution: wheels at 1, 2, 2. Needles swing with a short overshoot; when all three rest in their wedges for 0.6 s the generator spins up and `steam.on` is set.

**Contact board (R2).** A 4×4 grid of porcelain posts carrying cloth-wrapped jumper bars (straight, elbow or tee). A click turns a bar 90° clockwise with a clunk. Current enters at the left edge, row 2, and must reach the lamp terminal at the right edge, row 3; connected bars glow amber one after another from the source. Reaching the terminal sets `circuit.closed`. The authored layout must need at least 6 turns and is validated by a solver in the state tests.

## Numbers

| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| Rooms | 3 | | |
| Interactions on the shortest path | 10 | | |
| Room changes on the shortest path | 6 | | whether backtracking still feels like a chore with double-click exits |
| Valve wheel positions | 4 | per wheel | players brute-forcing (64 combinations) instead of reading gauges |
| Gauge settle time before solve | 0.6 | s | accidental solves while spinning through |
| Contact board size | 4×4 | bars | time to solve; target 1–3 minutes |
| Contact board minimum turns | ≥ 6 | turns | |
| First-time completion | 15–25 | minutes | |

## Teaching order
1. `r1.wire` glints overhead beside the start: clicking it walks Tock under it, he reaches and falls short, and after the second miss a bubble shows him stretching. Teaches reach, then stretch, alone.
2. `r1.grate` glints at his feet a few steps on. Teaches crouch alone, and plants the need for something long and grabby. The glint is all the first look gives.
3. R2 tests each again (`r2.cart` short, `r2.vent` tall) and introduces trading and a locked panel.
4. R3 combines them: crouch while walking under the leak, then stretch for the shelf.
5. Combining is prompted by an idle daydream bubble of the magnet meeting the wire, once both are held.

## Soft-lock proof
- Because flags are monotonic, items are never wasted and exits never close, any state can still do every step it has not yet done.
- Checked on 2026-12-03 with an exhaustive search over an abstract model (room, inventory, flags): 108 reachable states, 0 from which the ending is unreachable.
- This must become a unit test over the real state module that fails if a later edit introduces a dead end.

## Edge cases
- Bulb fitted before the circuit is closed: the bulb sits dark; the lamp lights the moment `circuit.closed` is set.
- Player combines magnet and wire before ever seeing the grate: fine, the line simply waits in the bar.
- Player holds the handwheel but walks into the leak standing: flinch at the zone's edge, wheel kept.
- Player crawls under the leak and clicks the manifold while still short: Tock is at the stand-point but too low, cranes and falls short; stretching to normal there is allowed because the stand-point is outside the low zone.
- Leaving R3 from the manifold side by double-clicking the exit while at normal height: the leak is in the way, so the skip is refused and the ordinary walk stops at the leak ([reach and stretch](../reach-and-stretch/design.md)).
- Reload mid mini-game: the saved arrangement is restored; a solved panel stays solved.
- Ending trigger while a mini-game overlay is open (contact board solved in R2): overlay closes first, ending waits for R1.

## Open questions
- [ASSUMPTION] Flit follows steps that can be done now, not steps still locked. If players read his absence as "this room is finished", he could instead wait by the exit that leads toward work.

## History
- 2026-12-03: designed.
- 2026-12-03: PM rulings: Flit breadcrumb, grate shows the glint only, manifold stand-point stated to be outside the leak, completion time locked.
