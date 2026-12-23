# 7. Paper airplane, Blender

The same 10-second film, made in Blender.

![Paper airplane, Blender](preview.jpg)

**Work time:** 3 h 30 min, mostly rendering

## The prompt

> Make a 10-second 3D animation of a paper airplane flying through a small city at sunset, as an MP4 (1280x720). Use Blender.

## Open it

Watch `paper-plane.mp4`.

## The code

```
pip install bpy==5.0.1 numpy scipy
python3 build.py
sh run.sh
python3 post.py frames final
```

`build.py` makes the scene, `run.sh` renders the frames (about 3 hours on 4 processor cores), `post.py` adds the glow and colours and saves the pictures. Join them with ffmpeg.

## Credits

Blender.
