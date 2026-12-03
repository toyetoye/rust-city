# Reach and stretch

**Status:** designed · **Updated:** 2026-12-03 · [GDD](../../GDD.md)

Tock can only touch what his arm can physically get to. The player clicks a thing; Tock walks to the spot from which it can be touched, and if his body is the wrong height for it he says so with his whole body. Stretching tall and squashing short are the player's two verbs besides walking. This is pillar 2: the body is the cursor.

## Rules
1. Tock has three heights: **short**, **normal** and **tall**. He starts each room at normal.
2. Hovering Tock shows two brass arrow handles, one above his head and one at his feet. Clicking the upper one steps one height up, the lower one steps one down. Dragging vertically on Tock by at least the drag threshold does the same. A step takes the stretch time and cannot be interrupted.
3. Tock walks only on the room's nav polygon. He walks at normal or short height; if told to walk while tall he retracts to normal first.
4. Rooms may mark **low zones** (under a pipe, through a leak). Tock may enter a low zone only while short. Walking into one at normal height stops him at its edge with a flinch. Inside a low zone the upper handle is disabled and plays a head-bonk if clicked.
5. Every hotspot has a grab point, a stand-point on the nav polygon, and optionally a list of heights it accepts.
6. A hotspot is **reachable** when Tock is standing within the stand tolerance of its stand-point, the distance from his shoulder to the grab point is at most his arm length, and his height is in the hotspot's accepted list if it has one. Shoulder height and arm length are multiplied by the depth scale at his feet.
7. Clicking a hotspot resolves in this order:
   1. reachable now → interact;
   2. a path to the stand-point exists → walk there, then interact if reachable;
   3. at the stand-point but the wrong height → Tock cranes toward it and falls short. From the second miss on the same hotspot, a bubble shows him stretching or crouching;
   4. no path → shrug and a metallic sigh.
8. Clicking empty walkable ground walks there. Clicking anywhere else does nothing.
9. Tock is drawn smaller the further back he stands: scale runs linearly from the front of the room's depth band to the back.
10. Input is ignored during pickups, flinches, stretch steps and room transitions. A new click during a walk replaces the walk's destination.

## Numbers
All lengths are in design pixels at depth scale 1.0 on a 1920×1080 canvas [ASSUMPTION].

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
| Depth scale, front to back | 1.0 to 0.72 | × | |
| Misses before the stretch bubble | 2 | | whether players find stretch before the bubble shows |

## Edge cases
- Stretching up while short inside a low zone: refused with a bonk, height unchanged.
- Clicking a hotspot whose stand-point lies beyond a low zone while normal height: Tock walks to the zone edge, flinches, and stops there. No automatic crouching; discovering the crouch is the puzzle.
- An inventory item dragged onto a hotspot follows the same resolution order as a click.
- Room exits are hotspots with no height list; Tock retracts to normal before leaving.
- Save and load restore position and height.

## Open questions
- [ASSUMPTION] Reach is a circle around the shoulder. If art needs odd shapes (around a corner, behind bars), a hotspot's accepted-heights list plus stand-point already covers it without true polygons.
- [ASSUMPTION] Mouse only. Touch needs bigger handles and a long-press in place of hover.
- Should Tock return to normal height on his own after a few seconds, or hold the pose until told?

## History
- 2026-12-03: designed.
