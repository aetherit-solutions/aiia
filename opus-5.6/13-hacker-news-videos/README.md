# 13. YouTube without the algorithm

"Seconded": the videos people recommend most in Hacker News comments.

![YouTube without the algorithm](preview.jpg)

**Work time:** 30 min

## The prompt

> Build me a website that shows the YouTube videos people recommend most in Hacker News comments, so I can find great videos without YouTube's algorithm. Give it its own name and design rather than copying YouTube's. Use the Hacker News data (the Algolia HN Search API at hn.algolia.com works).

## Open it

Needs Node 20 or newer. The data is not included, because it is made of other people's comments. The first command downloads it (about 4 minutes):

```
npm run update
npm start
```

## Credits

Data: Hacker News through the Algolia search API. Fonts: Mona Sans, Literata (OFL).

## How it works (written by Claude)

1. `scripts/harvest.mjs` downloads every comment with a YouTube link from the Algolia HN Search API.
2. `scripts/titles.mjs` asks YouTube's public oEmbed address for titles and finds deleted videos. `scripts/lost.mjs` looks up titles of the deleted ones in HN stories.
3. `scripts/build.mjs` counts one vote per person, adds up duplicate uploads, picks quotes and writes `site/data`.

To correct things by hand: topics are in `scripts/labels.mjs`, duplicate uploads in `scripts/merges.mjs`, words of praise in `scripts/praise.mjs`. Then run `npm run build`.
