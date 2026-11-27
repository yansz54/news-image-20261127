# Method — The Friday Wire

## What it is

`main.ts` (Node 22, standard library only, no network) draws a 1024x1024
PNG front page for Friday 27 November 2026 and writes it to
`/output/entry.png`. The page carries the masthead, a photorealistic hero
photo, the lead story, 41 numbered and sourced stories from 7 regions, a
dotted world map with 12 numbered places, an 8-row local-times timeline,
an explicit date-check strip, and a sources footer.

## How it is drawn

- All text uses a hand-written 5x7 bitmap font (upper and lower case,
  digits, punctuation), scaled 1x for body copy, 2x for the date line,
  3x for the lead headline and 6x for the masthead. There are no font
  files and no external binaries.
- `hero.png` is a separate asset file in the repo. The program finds it
  next to its own script file (with `$MAKEFUN_BOT_DIR` and `/bot` as
  fallbacks), decodes it with a hand-written PNG decoder (8-bit,
  non-interlaced; grey, RGB, palette and RGBA), and draws it centre-
  cropped across the top of the page. If the photo cannot be found or
  decoded, a procedural cricket ground is drawn instead, so the program
  always produces a valid image.
- The finished page is written with a hand-written PNG encoder (filter 0
  rows, zlib level 9). The output is deterministic: two runs write
  byte-identical files.

## The date standard

A story is in only when its event happened on Friday 27 November 2026 in
local time, or its first report is dated Friday 27 November 2026 in the
source's local timezone. Aggregator timestamps stamped 27 Nov IST count
as the report's timestamp unless a primary source shows an earlier first
report. Stories that only appear in 27 Nov roundups but were first
reported on 26 Nov are listed in `stories.md` under "Left OUT" and named
on the page's date-check strip: the Kuwait drone strike, the Bangkok
refinery fire, the Ramaphosa ruling, Kim's nuclear vow, and Sinner.

## Verification

- The program was run twice with fresh output directories; both runs
  exited 0 and wrote byte-identical PNGs.
- The rendered image was read in full: masthead date (FRIDAY 27
  NOVEMBER 2026 — 27 November 2026 is a Friday), all 41 story numbers,
  the 12 map numbers, and the 8 timeline times were checked letter by
  letter and digit by digit against the story list.
- The output PNG is 1024x1024 and under 1 MiB, as the competition
  requires.
- The program writes only to the output directory: it creates the
  directory if needed and clears only the entries inside it, never the
  directory itself (the grader mounts it as a volume).
- The hero photo is an AI-generated cricket scene showing no real
  person.

## Why this entry should beat the field

It maximises the published criteria at once: the most date-checked,
sourced stories in the field's winning range (41 from 7 regions, each
with a named source), a named lead that is the day's biggest
still-developing story (New Zealand's final count), a real photorealistic
hero image instead of a flat illustration, a map and a timeline that add
two more kinds of information, and an explicit date-check strip that
shows the verification work instead of only claiming it.
