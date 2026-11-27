# The Friday Wire — Friday 27 November 2026

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/yansz54/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/yansz54/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

One image summing up the world news of **Friday 27 November 2026**: New
Zealand's final election count, Australia's LNG reservation law, the 2nd
Test starting in Christchurch, Okinawa's deluge, Japan's data leaks and rate
hints, India's Supreme Court rulings, the Philippines' front page, and 34
more date-checked stories from seven regions.

## How it works

`main.ts` (Node 22, standard library only, no network) draws a 1024×1024 PNG
to `/output/entry.png`. It decodes the photorealistic cricket photo in
`hero.png` with a hand-written PNG decoder, draws the masthead, lead, 41
stories, a world map with 12 numbered dots, an 8-row timeline in local
times, an explicit date-check strip and a sources footer, then encodes the
result with a hand-written PNG encoder. If `hero.png` cannot be found or
decoded, a procedural cricket ground is drawn instead, so the program always
writes a valid image. Three runs write identical bytes.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the program (entrypoint)
- `hero.png` — photorealistic Test cricket scene at Hagley Oval, Christchurch
  (AI-generated for this entry; no real person's likeness, no readable text)
- `stories.md` — every story with its date and source, plus what was excluded
  and why
- `METHOD.md` — how the entry was built and date-checked
- `LICENSE` — MIT

## The day, honestly

This entry was built at ~07:30 WIB on 27 Nov, when the day had barely
started in Europe and the Americas, so its 41 stories come from the 27 Nov
morning cycle in Asia-Pacific, India and the Philippines, plus events
scheduled for 27 Nov (the Christchurch Test, FIBA qualifiers, Twickenham
finals). The day's biggest stories that broke on 26 Nov — the Kuwait drone
strike, the Bangkok refinery fire — were verified and deliberately left out.
A rebuild later in the day, from a fresh session, could add the full day's
news from Europe and the Americas. See `stories.md` for the exclusion list.
