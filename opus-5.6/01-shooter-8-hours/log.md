# THE NINTH FIRING - work log
Start 08:13 UTC (start.txt). Stop about 16:13 UTC.
Concept: sunlit cliff city of Vessaly, porcelain servants (polite, hollow, ember-lit) want to fire the people in the Great Kiln. You are the last Breaker.
Signature: HEAT enemies (ember weapons) then QUENCH (Q) = thermal-shock shatter chain. Hammer (F) brittle ones, gold mends you.
Missions: 1 Low Tide (harbour, morning) 2 Washing Day (roofs, noon) 3 The Cool Dark (cisterns) 4 The Works (factory) 5 The Ninth Firing (Great Kiln, sundown, boss) + Endless.
Tech: three.js + own shaders, TypeScript, esbuild -> single index.html. Levels authored in Python (tools/kit.py), GI baked with Cycles (bpy in venv), lightmap + probe grid, recast navmesh offline. `. ./env.sh` first.
Vertex world format: pos,normal,uv,uv2(lightmap),tint+layer,params,vlight. Z-up in Python, Y-up in game (x,z,-y).
## Steps
- 08:20 toolchain: venv (bpy 5.2, xatlas, shapely), npm (three, bvh, recast, esbuild)
- 08:30 textures (20 layers), kit.py, props.py, bake.py (Cycles GI lightmap + vertex light + probe cubes), level1.py; quick bake works (`python tools/level1.py -q`, full without -q)
- engine plan: src/gl.ts (glsl), level.ts (decode, collision bvh, probes, nav grid + flow field), render.ts (sun static 4096 shadow + dynamic 1024, post), then player/weapons/foes/fx/audio/hud/game
- 08:40 engine renders level 1 (tools/shot.mjs for screenshots). Next: tools/models.py (foes, weapons), gameplay
- 09:10 all src modules drafted (input, player, guns, foes, fx, dsp, audio, game), voices rendered (tools/voices.py). Next: missions.ts, boss.ts, hud.ts, main.ts then test m1
- 09:10-09:30 Wrote HUD/menu CSS, embedded fonts, audio worker bundling; whole game compiled and ran. Test harness (tools/t.mjs), auto-play bot (tests/bot.js) and nav connectivity check (tests/nav.mjs). Fixed: triggers a sprinting player could skip, a house wall that blocked the Customs House stairs, unreachable pickup, weapons covering too much of the screen. Entities now live in a separate JSON so gameplay edits need no re-bake. Mission 1 completes start to finish with the bot.
10:20 Mission 5 level + boss fight playable; levels 3-5 relit; Endless, menus tested by bot
10:47 Endless: glaze perks between waves; wading, flooding warning; enemy rim light; checkpoint saves; full-quality bakes running
- 11:14 stuck failsafe, mantle can no longer pass through walls, flood in m3 wades instead of drowning, Master/Breaker damage lowered; bots finish m2 (Master) and m3
- 11:25 shader warm-up at load (no compile in play), light floor on guns/foes, brighter cisterns
- 11:32 results screen grades (firsts/seconds/thirds/wasters plate); fixed Continue starting next mission at an old stage
- 11:50 townsfolk calling from behind doors; fixed: gun lost for good when dying right after taking it, small bevels missing on guns; delft pattern on guns; stragglers re-form near the player
- 12:05 hammer arm re-posed; next: a new mission, the opera house
- 12:30 mission V, the opera house: level, waltz, voices, falling chandelier, stage acts; bot finishes it
- 12:50 opera: checkpoints before winch and finale, balance; m5 (kiln) final bake in
- 13:00 Endless: second arena, the opera house, with a chandelier that can be dropped each wave
- 13:15 key rebinding, keyboard-layout and gamepad labels in hints, enemy highlight option, Ctrl removed (Ctrl+W closes the tab), m3 final bake in
- 13:35 m4 drying hall split in three waves, respawn with more health; bots finish 1-6
- 13:42 opera house enriched (boxes, gilding, marble foyer, starred dome), final bake started; release tested over file://
- 14:00 the Prima Donna, mini-boss of the opera finale, also every fifth wave of the opera endless
- 14:10 the Foreman, mini-boss of mission IV with its own checkpoint; checkpoints now restore gates, drums and chandelier correctly
- 14:17 opera final bake in; soak test of both endless arenas clean
- 14:42 slits in the floor of m4 closed, houses on the skyline get windows on every side (l1 and l4 baking), guiding ember finds objectives on plinths
- 14:57 cisterns brighter, Brightness slider in the settings
- 15:31 m4 final bake in, seams at wall feet no longer show sky, l1 hillside lowered (final bake running)
- 15:51 final l1 bake, Foreman eased, Crucible checked against the drums, last regression
- 16:09 final: campaign played through the menus by the bot (3 of 6 last runs to the final screen, the others stopped by bot stalls), release tested over file://
