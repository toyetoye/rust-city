# Reach and stretch

**Status:** designed · **Updated:** 2026-12-03 · [GDD](../../GDD.md)

Tock can only touch what his arm can physically get to. The player clicks a thing; Tock walks to the spot from which it can be touched, and if his body is the wrong height for it he says so with his whole body. Stretching tall and squashing short are the player's two verbs besides walking. This is pillar 2: the body is the cursor.

## Rules
1. Tock has three heights: **short**, **normal** and **tall**. A new game starts at normal. He holds his height until the player changes it. Walking and room exits retract tall to normal. A short Tock arrives short on either kind of exit, and a normal Tock arrives normal.
2. Hovering Tock shows two brass arrow handles, one above his head and one at his feet. Clicking the upper one steps one height up, the lower one steps one down. Dragging vertically on Tock by at least the drag threshold does the same. A step takes the stretch time and cannot be interrupted.
3. Tock walks only on the room's nav polygon. He walks at normal or short height; if told to walk while tall he retracts to normal first.
4. Rooms may mark **low zones** (under a pipe, through a leak). Only short Tock may occupy a low zone, including its boundary. At normal height he stops at a walkable point strictly outside the boundary, flinches, and clears the walk and any pending action. While short in the zone, an upward height request plays a head-bonk and leaves his height unchanged. Every hotspot and exit stand-point, the new-game spawn, and each exit arrival point must be on the room's nav polygon and strictly outside every low zone. The manifest is invalid if it fails these checks. A walkable short route must connect each arrival to the room's stand-points and exits.
5. Every hotspot has a grab point, a stand-point on the nav polygon, and optionally a list of heights it accepts.
6. A hotspot is **reachable** when Tock is standing within the stand tolerance of its stand-point, the distance from his shoulder to the grab point is at most his arm length, and his height is in the hotspot's accepted list if it has one. Shoulder height and arm length are multiplied by the depth scale at his feet.
7. Clicking a hotspot resolves in this order:
   1. reachable now → interact;
   2. a path to the stand-point exists → walk there, then interact if reachable;
   3. at the stand-point but the wrong height → Tock cranes toward it and falls short. From the second miss on the same hotspot, a bubble shows him stretching or crouching;
   4. no path → shrug and a metallic sigh.
8. Clicking empty walkable ground walks there. Clicking anywhere else does nothing.
9. Tock is drawn smaller the further back he stands: scale runs linearly from the front of the room's depth band to the back.
10. Input is ignored during pickups, flinches, stretch steps and room transitions, with the exit-pair exception in rule 11. A new world click replaces the current walk and its pending action. A height step stops the walk and clears its action before checking the current feet position against low zones.
11. **Double-click an exit** by clicking the same exit in the same room twice within 350 ms to skip the walk. Use Tock's travel height after any tall-to-normal retraction. Honor the skip only if a complete route from his current feet to that exit is legal at that height. A blocked skip leaves the ordinary walk from the first click in place. During the first click's automatic retraction, accept the matching second click and finish retracting before taking a legal skip. One pair can cause at most one transition. If the first click already arrived, swallow the matching second click, including when the arrival is under the cursor in the next room. Cancel the pair on intervening input such as a drag or a different target.

## Numbers
All lengths are in design pixels at depth scale 1.0 on a 1920×1080 canvas.

| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| Body height: short / normal / tall | 130 / 220 / 330 | px | silhouettes must read as three clearly different poses |
| Shoulder height: short / normal / tall | 70 / 150 / 290 | px | |
| Arm length | 110 | px | high things must clearly need tall (above 260), floor things short (below 40) |
| Stand tolerance | 24 | px | Tock visibly shuffling to hit the spot |
| Walk speed, normal | 260 | px/s | crossing a room should take under 6 s |
| Walk speed, short | 115 | px/s | crawling should feel effortful but brief |
| Stretch step time | 0.35 | s | |
| Drag threshold | 40 | px | accidental stretches when the player meant to click |
| Double-click window | 350 | ms | single clicks on exits misread as skips |
| Depth scale, front to back | 1.0 to 0.72 | × | |
| Misses before the stretch bubble | 2 | | whether players find stretch before the bubble shows |

## Edge cases
- Stretching up while short inside a low zone: refused with a bonk, height unchanged.
- Clicking a hotspot whose stand-point lies beyond a low zone while normal height: Tock walks to the zone edge, flinches, and stops there. No automatic crouching; discovering the crouch is the puzzle.
- An inventory item dragged onto a hotspot follows the same resolution order as a click.
- Exit targets use their own IDs and stand-points. Each direction has an authored arrival point in the destination room. The initial Lamp Stair spawn and the four directed arrivals all follow rule 4.
- Save and load restore exact room, feet position and height, including short inside `r3.leak`. A loaded pose starts with no pending walk or exit gesture.

## Open questions
- [ASSUMPTION] Reach is a circle around the shoulder. If art needs odd shapes (around a corner, behind bars), a hotspot's accepted-heights list plus stand-point already covers it without true polygons.

## History
- 2026-12-03: designed.
- 2026-12-03: PM rulings: poses are held, double-click exit added, mouse-only and 1920×1080 locked, stand-points barred from low zones.
- 2026-12-03: Phase 1 review specified spawn validation, interrupted walks and the double-click exit lifecycle.
