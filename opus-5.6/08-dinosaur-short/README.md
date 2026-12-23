# 8. YouTube Short

"Dinosaurs had 372 days in a year", 67 seconds. It is [live on YouTube](https://www.youtube.com/shorts/K5FtMDLFYBU).

![YouTube Short](preview.jpg)

**Work time:** 48 min

## The prompt

> Make me a 60-second animated YouTube Short (vertical video) about a surprising science fact of your choice. Write the script, make the animation and add a voiceover, and give me the finished MP4.

We made one edit: two extra lines about seasons in the shell.

## Open it

Watch `dinosaur-year-short.mp4` (a smaller copy of the published version).

## The code

`src/` is what Claude made from the prompt. `src-v2/` adds the two lines we asked for. To render it again you need Node, ffmpeg, the Kokoro voice model, and the PALEOMAP coastlines from [EarthByte](https://www.earthbyte.org/), turned into `assets/paleo.json` by `src/paleo.py`. We left that data out because it is not ours to share.

## Credits

Map data: C. R. Scotese, PALEOMAP Project. Font: Bricolage Grotesque (OFL). Voice: Kokoro.
