# Build It Up

A calm 3D assembly puzzle: drag parts from the tray onto the glassy outlines to finish everyday
objects, one per level. The level shelf opens on the next unfinished object. After assembly,
Continue opens the next level directly. Built on the Tiny Wonders architecture (same geometry kit, drag-and-snap
engine, camera orbit, audio synth and Poki wrapper).

## Run

ES modules need a local server:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/

## Poki build

```bash
./build.sh
```

Writes `build/build-it-up.zip`, ready to upload to Poki: the same game plus the Poki SDK script, with
no ads. Run `./build.sh ads` instead to include the short ad between levels. The local copy has no SDK.

Debug URL flags: `?level=N` (jump to a level), `?unlock` (open every level), `?auto` (assemble the
level by itself), `?sheet` (every finished object on one page), `?debug` (exposes `window.engine`).

## Files

| File | What it does |
| --- | --- |
| `src/kit.js` | Geometry kit: rounded boxes, bevelled cylinders, wheels, tubes… merged into one vertex-coloured mesh per part, plus outline edges for the placeholder. `Plan` is the level-building API. |
| `src/engine.js` | Rendering, lights and shadows, camera framing and swipe-to-turn, drag / snap / return-to-tray, placeholders, thumbnails, showcase spin. |
| `src/main.js` | Home screen, HUD, tray gestures, progress dots, completion card, settings, saving, tutorial hand and idle hints. |
| `src/levels*.js` | The original 50 objects in linear order, beginning with Table Lamp, Alarm Clock and Toaster. |
| `src/alive.js`, `src/completion-sfx.js`, `src/confetti.js` | Functional animations, on-demand sound cues and the completion burst. |
| `src/i18n.js`, `src/locales/` | Language detection and 22 translation catalogues. |
| `src/audio.js`, `src/poki.js`, `src/style.js` | Reused unchanged from Tiny Wonders. |
| `assets/font/` | Fredoka and WOFF2 subsets for Thai, Vietnamese, Japanese and Korean, with their SIL Open Font Licenses. |

## Saves and thumbnails

Progress is saved by object ID in `builditup.v1`. World-version completion flags for the vacuum,
fish tank, fridge and coffee machine also credit the restored Chair, Table, Teapot and Steam
Train. Settings and historical IDs are preserved.

The level shelf uses a single preloaded WebP atlas. After changing a model, regenerate the atlas and
its index with `/tools/thumbnail-atlas.html`.

## Adding an object

```js
const kettle = {
  id: 'kettle', name: 'Kettle', bg: ['#e0f2ff', '#a3d0f7'], tint: 0x5a80b8, az: 0.6,
  build(P) {
    P.part(g => g.rcyl(1, 1.4, 0, 0, 0, 0x4fcfa6), { name: 'Body' });
    P.part(g => g.torus(0.5, 0.1, 0, 1.4, 0, 0xffd24a), { name: 'Handle' });
    for (const s of [-1, 1]) P.part('foot', g => g.sph(0.15, s * 0.6, 0, 0, 0x323a58), { name: 'Foot', tol: 1.3 });
  },
};
```

- Model every part in its final position: the geometry carries its target position and rotation.
- Parts that share a kind (`'foot'`) can go in any matching outline.
- `tol` scales the snap radius; raise it for small parts.
- Levels start as an empty outline. Parts reach the tray four at a time, in the order they are
  declared, so list the base or body first. Set `batch` on the level to change the batch size.
- Optional level fields: `pol` (camera tilt), `assist` (outlines glow as soon as a matching part is
  picked up; on by default for levels 1–8), `ghost` (outline colour).

## My World

My World opens from the home screen and reads the existing completed-level IDs. Its only
save fields record which discoveries the player has seen and whether the full collection
celebration has played. The level order and Continue flow stay linear.

The world modules load on the first visit. `src/my-world-layout.js` defines the connected board
and all 50 placements. `src/my-world.js` draws it using the game renderer, builds only collected
models, and frees the scene when the player returns home. Drag to rotate and use the wheel or
pinch to zoom. Shift-drag or move two fingers together to pan. The focused scene also supports
arrow keys, Shift+arrows, +, −, and Escape.
