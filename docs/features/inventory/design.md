# Inventory

**Status:** designed · **Updated:** 2026-12-03 · [GDD](../../GDD.md)

Tock keeps what he finds in a hatch in his chest. The player sees it as a rusty bar that slides down from the top edge, drags one item onto another to build a tool, and drags items onto the world to use them. It serves pillar 5 (every item has weight and sound) and pillar 3 (no item can be lost or wasted).

## Rules
1. **Pickup.** When Tock takes something he grasps it, opens his chest hatch, stows it, and the item then flies up into the next free slot of the bar. The item is in the inventory from the moment he grasps it; the rest is animation.
2. **Bar.** The bar is hidden by default. It slides down when the cursor enters the reveal band at the top of the screen, when an item is added, and while an item is being dragged. It slides away after the hide delay once none of those holds.
3. **Drag.** Pressing on a slot lifts the item onto the cursor. Releasing it:
   1. on another slot → try to **combine**;
   2. on a hotspot → try to **use**, with the same walk-and-reach resolution as a click ([reach and stretch](../reach-and-stretch/design.md));
   3. anywhere else → the item springs back to its slot.
4. **Combine.** Recipes are unordered pairs. If the pair is a recipe, both items leave the bar and the result appears in the lower-numbered of the two slots, with a snap and a small puff of rust. If not, both wobble, a dull clank plays, and nothing changes.
5. **Use.** Each hotspot accepts items according to its current puzzle state. At the end of the walk, recheck the current room, reach, item and prerequisites. Commit consumption, the reward if any, and flags together on success. Anything else leaves the slot order unchanged and gives the appropriate use or reach feedback.
6. **Nothing is wasted.** An item leaves the inventory only through a successful recipe or an accepted use. There is no drop, no trash, and no hotspot that eats a wrong item.
7. Slots keep their order; a gap left by a used item is closed by sliding later items left.
8. A drag cannot start during a pickup, use or trade animation, flinch, stretch step, mini-game or room transition. Starting a drag during a walk stops Tock at his current feet position and clears the pending action and exit gesture before lifting the item. This applies to walks for pickups, uses, panels and exits. A canceled walk has no arrival callback. During the drag, only its drop or cancellation resolves the cursor item.

The slice's items and its single recipe are listed in [the slice note](../lamp-quarter-slice/design.md#items).

## Numbers

| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| Slots | 8 | | the slice never holds more than 3 at once |
| Reveal band height | 90 | px | bar popping down when aiming at high hotspots |
| Hide delay | 2.5 | s | |
| Bar slide time | 0.25 | s | |
| Stow animation (grasp to hatch closed) | 0.9 | s | pickups feeling slow by the sixth item |
| Fly-to-bar time | 0.5 | s | |
| Spring-back time | 0.2 | s | |

## Edge cases
- An item dropped on its own slot springs back; it is not a combine attempt.
- An item dragged onto a hotspot Tock cannot reach: he walks there first; if the use then fails for height, the item springs back and the usual miss feedback plays.
- The bar's reveal band overlaps high hotspots in some rooms: a click (not a drag) on a hotspot under the open bar goes to the bar; room art keeps grab points below the band.
- Canceling a drag, including lost pointer capture or window focus, leaves the item in its original slot. Drag and pending walk state are transient. Save and load preserve the exact slot order and only completed pickups, recipes and uses.
- Pressing a slot while a new item is still flying to the bar: nothing happens until the item has landed (rule 8).

## Non-goals
- Clicking a slot without dragging does nothing in the slice. A wordless examine close-up is deferred until after it.

## Open questions
- [ASSUMPTION] Items are consumed on use. A reusable tool would need a "kept on use" marker per hotspot; none exists in the slice.

## History
- 2026-12-03: designed.
- 2026-12-03: PM rulings: examine deferred; rule 8 reworded so no item can arrive mid-drag.
- 2026-12-03: Phase 1 review specified atomic item use, walk cancellation and drag recovery.
