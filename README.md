# Build It Up

A calm 3D assembly puzzle: drag parts from the tray onto the glassy outlines to finish everyday
objects, one per level. The 50 objects are grouped into 10 little worlds (chapters) of five: each
finished object drops into its world's diorama, and finishing all five completes the world and opens
the next. Built on the Tiny Wonders architecture (same geometry kit, drag-and-snap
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

Debug URL flags: `?level=N` (jump to a level), `?unlock` (open every world), `?auto` (assemble the
level by itself), `?sheet` (every finished object on one page), `?debug` (exposes `window.engine`).

## Files

| File | What it does |
| --- | --- |
| `src/kit.js` | Geometry kit: rounded boxes, bevelled cylinders, wheels, tubes… merged into one vertex-coloured mesh per part, plus outline edges for the placeholder. `Plan` is the level-building API. |
| `src/engine.js` | Rendering, lights and shadows, camera framing and swipe-to-turn, drag / snap / return-to-tray, placeholders, thumbnails, showcase spin. |
| `src/main.js` | World home screen (stacked on tall screens, two columns on wide ones: world left, title and Build button right), chapter navigation and unlocking, HUD, tray gestures, object → world transition, World Complete, settings, saving, tutorial hand and idle hints. |
| `src/chapters.js` | The 10 worlds: name key, emoji, five object ids in build order, background, the diorama scenery (`env`) and each object's spot (`x`, `y`, `z`, `ry`, height `h`). |
| `src/levels.js` | Vacuum Cleaner, Fish Tank and Table Lamp, plus the play order (taken from the chapters). |
| `src/levels2.js`, `src/levels3.js` | The other 47 objects. |
| `src/audio.js`, `src/poki.js`, `src/style.js` | Reused unchanged from Tiny Wonders. |
| `src/i18n.js`, `src/locales/` | Language detection, formatting, and one translation catalogue per language. |
| `assets/font/` | Local Fredoka and script-specific fonts, bundled with their SIL Open Font Licenses. |

## Updating translations

Each catalogue has the native language name, UI messages, model names keyed by level ID, and part
labels keyed by the English label passed to `P.part`. Add new labels to all twelve catalogues and
keep message placeholders such as `{n}` and `{total}` intact. Settings saves the language with the
existing local progress and audio preferences. Hebrew sets the document direction to RTL while the
logo and parts tray retain their original orientation. The interface uses Fredoka with script-specific fonts for Thai, Vietnamese, Japanese and Korean. For Turkish Ğ, ğ, İ, Ş and ş, Fredoka supplies the base letters and combining marks.

## Worlds

- A world opens when the one before it is finished (worlds already holding built objects from older
  saves stay open). Progress is saved per object id, so it carries over whatever the order.
- To move an object in a world, edit its spot in `src/chapters.js`; `h` is its height in world units
  (the room floor is about 8 × 8). Scenery helpers there (`walls`, `windowBack`, `rug`, `plant`, `fence`, …)
  are built from the same geometry kit as the objects.
- Engine: `loadWorld(chapter, { defs, isDone, next, arrive })` shows a diorama; built objects in colour,
  the rest as silhouettes, `next` with a bouncing marker, `arrive` dropping onto its spot.

## Title and icon

The title on the home screen is `assets/title.webp` (made from `assets/BuildItUp_Title.png`). The app icons in
`assets/icons/` are made from `assets/GameIcon.jpg`.

## Updating level thumbnails (no longer used by the home screen)

After editing or adding a model, open `/tools/thumbnail-atlas.html` on the local server. Save the
generated atlas as `assets/level-thumbnails.webp` and its matching index as `src/thumbnail-atlas.js`.
The game loads the shared atlas at startup and generates individual thumbnails for levels absent
from the index.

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
