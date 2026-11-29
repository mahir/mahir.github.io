# A sculpture, off its pedestal: the 10x rebuild (plan and decisions)

Asked 2026-11-29: "make it 10x more interesting, engaging and beautiful… do all of it, in the order you think best."

## Order
1. The scene is the whole page: full-bleed theater, captions over the scene, contextual act panel, kit drawer, rail inside the stage.
2. Neighbors: stand-ins for the real works of each stop around yours, threads of light from LINKS and SHOWS.
3. Constellation: a zoomed-out overview of the century, its own blended state (fades the room like `s.map`).
4. Build by hand: pick pieces up from the floor and drop them on the stack; pare by dragging; gestures at stops.
5. Open in Brancusi's studio (skylight, pieces on the floor).
6. Sound, synthesized, off until the visitor turns it on.
7. Keepsake: a plaque or poster with the seed; the URL carries stack, pare, dest, letgo, holes, c.

Each stage ends working and committed locally. Pushing needs the user's yes each time.

## Rules that hold across stages
- Gestures go through one dispatcher at pointerdown: raycast; a hit on your work manipulates it, a hit on a neighbor is a tap unless it moves past a threshold, empty space orbits. No new `if (i === …)` per stop.
- Every presence is a continuous weight from the rail position (`near(pos, move)`), never `Math.round(p)`. Opacity goes through `fade()` (the transparent flag must flip with `needsUpdate`).
- Neighbors live in their own group outside `work` (`build()` clears `work`; framing, blob shadow and overlay coordinates read it). Instanced, shared materials, no shadow-map casting.
- Stand-ins are made from the kit's vocabulary, never models of real works (the footer promises forms are drawn in code, not copied).
- Threads only from LINKS and SHOWS; LINKS with `name` and no `b` end in a labeled point, not a work.
- DOM controls stay (kit, sliders, chips, rail, play): they are the keyboard path and the 2D fallback.
- Captions are `pointer-events: none`, except links inside them.
- On touch, the canvas pans vertically (`touch-action: pan-y`) except at stops whose gesture needs free drag.
- New modules have no leading underscore (Jekyll would not publish them).
- Verify per stage: click-through (`run.mjs`), fresh-load rail scan + `spikes.py`, 390px, CDN-blocked fallback; real-GPU frame time once neighbors are in.
