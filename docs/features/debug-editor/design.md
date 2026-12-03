# Debug editor

**Status:** designed · **Updated:** 2026-12-03 · [GDD](../../GDD.md)

A developer overlay, opened by adding `?debug=1` to the URL, that draws a room's invisible geometry over the running game and lets us nudge it live. It exists so that walkable areas, low zones and reach can be checked by eye against the art instead of guessed from numbers. It is a tool, not gameplay: it is the one place where text and plain shapes are allowed.

## Rules
1. Without `?debug=1` nothing of the editor is created: no overlay, no listeners, no change to the game's behaviour or screenshots.
2. With it, an SVG/DOM layer sits over the canvas and draws, for the current room:
   - the nav polygon and the depth band's front and back lines;
   - every low zone;
   - every hotspot's grab point, its stand-point, a line joining the two, its ID and its accepted heights;
   - Tock's reach circle around his shoulder at his current height and depth scale, redrawn as he moves and stretches.
3. Hotspots that are reachable right now are marked differently from those that are not, using the same reach test the game uses.
4. Each of the four kinds of shape (nav, low zones, hotspots, reach) can be shown or hidden on its own.
5. Polygon vertices, grab points and stand-points can be dragged. The running room uses the moved geometry at once, so a walk or a reach can be tried immediately.
6. A stand-point dragged off the nav polygon, or into a low zone, is flagged in the overlay.
7. The editor never writes files. A copy button puts the room's edited manifest on the clipboard as JSON, to be pasted into `src/rooms/` by hand.
8. While a vertex or point is being dragged, the click does not reach the game.
9. The cursor's position is shown in design pixels.

## Numbers

| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| Drag handle radius | 8 | px | handles hard to grab on dense polygons |
| Coordinates rounded to | 1 | px | |

## Edge cases
- Room change with unsaved edits: the edits are kept in memory per room for the page's lifetime and dropped on reload.
- Mini-game overlay open: the editor hides until it closes.
- Screenshots for the verification gate are taken without `?debug=1`.

## Open questions
- [ASSUMPTION] The editor is left out of production builds, not merely hidden.
- [ASSUMPTION] Moving and reading geometry is enough for M1; adding or deleting vertices and hotspots is done in the manifest file.

## History
- 2026-12-03: designed, at the PM's request for M1.
