# 1. The 8-hour shooter

"The Ninth Firing": 6 missions, 5 guns, 7 kinds of enemies, a final boss and 2 endless arenas.

![The 8-hour shooter](preview.jpg)

**Work time:** 7 h 56 min

## The prompt

> Make me a first-person shooter game I can play in my browser. Work on it alone for 8 hours, making it as good as you can, without asking me anything.

We also asked for an original game, not a copy of an existing one.

## Open it

Download `index.html` and open it in your browser. It is one file and needs no install. A computer with a real graphics card helps: we built and filmed it on a machine without one.

## The code

```
npm ci
node build.mjs --release
```

This writes `dist/index.html`. The levels, textures and voices are already in `assets/`; the Python scripts that made them are in `tools/` (they need Blender's `bpy`, `xatlas`, `shapely` and `kokoro-onnx`). `log.md` is Claude's own diary of the 8 hours.

## Credits

three.js, three-mesh-bvh, recast-navigation (MIT and similar licenses). Fonts: Bodoni Moda, Barlow Condensed (OFL). Voices: Kokoro.
