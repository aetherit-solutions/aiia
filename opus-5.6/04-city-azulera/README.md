# 4. City game with a detailed prompt

"Azulera": a seaside town at golden hour, with 7 odd jobs and 68 people.

![City game with a detailed prompt](preview.jpg)

**Work time:** 1 h 54 min

## The prompt

> Make me an original open-world city game I can play in my browser, with its own name, characters, look and music, not those of an existing game. You explore freely on foot, take any car, and pick up odd jobs around town.
>
> The place: an invented seaside city at golden hour. Terraced white and terracotta buildings with rounded corners and patterned cobalt tiles, small shops with lit interiors, a tree-lined seafront avenue, a harbour, a beach and hills behind. light-reference.jpg shows the quality of light, the density of detail and the depth I want. Use it only for that; do not copy its buildings, signs or cars.
>
> What matters most:
> - Buildings: real 3D windows with frames, sills and glass that reflects the sky, plus balconies and awnings. Procedural textures on every surface (plaster, asphalt with cracks, paving, sand). Trim must stop cleanly at corners.
> - Cars: your own designs, no real brands. A small coupe, sedan, taxi, patrol car, van and truck, carefully shaped with cut wheel arches, glossy paint, dark glass, lights, readable lettering, and wheels that spin and steer. Do not use ready-made car models.
> - People: use skinned, animated models from the start. The free CC0 Quaternius Animated Men and Women packs are at huggingface.co/datasets/codepawl/quaternius-glb. Vary clothes, hair, height and walking speed; some stand, sit or chat. Keep a credits file.
> - Light: low sun, long soft shadows, gradient sky, light haze, filmic tone mapping. Shadows must not swim: snap the shadow area to its texels.
> - Nothing overlaps or floats. Props and trees have collisions. The player and camera never start inside or pass through a building. The game starts calm, with no alarm or damage screen.
> - Traffic keeps a steady flow, stops smoothly at lights and never jerks.
> - Driving feels good and it stays smooth on a normal laptop.
>
> Work in passes. After each one, take screenshots from at least six places (avenue, close to a facade, close to a car, close to people, beach, rooftop), list what looks wrong, and fix the worst things first. Also play it: walk, take a car, drive, finish a job. Do at least four passes before you stop.

This is the one prompt that is not lazy: it uses what we learned from earlier tries. The reference photo it mentions is not included here.

## Open it

Download `index.html` and open it in your browser. It is one file and needs no install. A computer with a real graphics card helps: we built and filmed it on a machine without one.

## The code

```
cd game
npm ci
node build.mjs
```

## Credits

See [CREDITS.md](CREDITS.md). The people are by Quaternius (CC0).
