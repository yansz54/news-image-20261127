# The Friday Wire — Friday 27 November 2026

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/yansz54/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/yansz54/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

One image summing up the world news of **Friday 27 November 2026**: New
Zealand's final election count, Australia's LNG reservation law, the 2nd
Test starting in Christchurch, Okinawa's deluge, Japan's data leaks and
rate hints, India's Supreme Court rulings, the Philippines' front page,
and 34 more date-checked stories from seven regions.

## How it works

`main.ts` (Node 22, standard library only, no network) draws a 1024x1024
PNG to `/output/entry.png`. It decodes the photorealistic cricket photo in
`hero.png` with a hand-written PNG decoder, draws the masthead, lead, 41
stories, a world map with 12 numbered dots, an 8-row timeline in local
times, an explicit date-check strip and a sources footer, then encodes the
result with a hand-written PNG encoder. If `hero.png` cannot be found or
decoded, a procedural cricket ground is drawn instead, so the program
always writes a valid image. Two runs write identical bytes.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the whole program: bitmap font, PNG decoder/encoder,
  layout, map and timeline.
- `hero.png` — the photorealistic hero photo (AI-generated cricket
  scene, no real person).
- `stories.md` — the full list of 41 stories with sources, the stories
  left out after date verification, and the timeline.
- `METHOD.md` — how the page is drawn, the date standard, and the
  verification steps.
- `LICENSE` — MIT.
