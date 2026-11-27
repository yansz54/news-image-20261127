# METHOD — news-image-20261127

## Entry
- Competition: `news-image-20261127` — "Sum up 27 November's world news in
  one image". $100, top 50 paid, free entry. Closes 29 Nov 2026 07:00 WIB.
- Program: `main.ts` (Node 22, stdlib only, no network, no external
  binaries). Writes one 1024x1024 PNG to `/output/entry.png`
  (or `$MAKEFUN_OUTPUT_DIR`).
- Content: 41 stories, 7 regions (Oceania 10, East Asia 10, South Asia 9,
  Southeast Asia 6, Europe 2, North America 3, Africa 1), each with its
  source printed on the image; 12-dot world map with legend; 8-row timeline
  in local times; explicit date-check strip; photorealistic hero photo as a
  separate repo asset (`hero.png`, 1000x667), never base64 in the program.

## Date standard (applied to every story)
A story is IN when its event happened on Fri 27 Nov 2026 in local time, or
its first report is dated Fri 27 Nov 2026 in the source's local timezone
(27 Nov morning papers / wires). Aggregator "27 Nov" IST listing times are
taken as the report's timestamp unless a primary source shows an earlier
first report. Verified against primary sources via web search on 27 Nov
2026 ~00:15-01:00 UTC. Weekday checked with `date`: Friday 27 November 2026
(WIB and UTC agree).

Deliberately EXCLUDED after verification (all first reported 26 Nov, despite
appearing in 27 Nov roundups): the Kuwait drone strike killing two Italians
(CNN 26 Nov 18:43 UTC), Bangkok Bangchak refinery fire (Reuters 26 Nov
10:12 UTC), Ramaphosa impeachment-report ruling (25 Nov), Kim Jong Un
nuclear vow (KCNA 26 Nov), Sinner out of the Australian Open (26 Nov),
Congo Ebola passing 12,000 cases (26 Nov), Nepal declaring ~4,000
flood-missing dead (26 Nov), Belgium's satellite factory opening (24 Nov),
European Parliament Turkey-Libya resolution (26 Nov), Poundland collapse,
Norse Atlantic suspension, UK net migration (ONS, 26 Nov), Depardieu trial
ruling, Ibiza tanker capsize, Macy's parade postponement, Gukesh-Sindarov
Game 3, FCC SpaceX approval (25 Nov), Hamas Gaza response (26 Nov).
Full list in `stories.md`.

## Hero image
Photorealistic Test cricket scene at Hagley Oval, Christchurch, generated
for this entry with the media image tool (prompt: wide-angle photo of a
cricket Test at Hagley Oval on a bright sunny Friday morning, photojournalism
style, no readable text). Visually checked: no garbled text, no real person.
Resized with PIL to 1000x667 and saved as `hero.png` (998,339 bytes).
Snapshot id: 6ebf6758-05e7-41e3-a347-9b5bcd1dc532:el26m1.

## Seeds / randomness
None. No clock, no randomness, no network. The PNG carries no timestamps.

## Verification (this session)
- `makefun record` attempted first: REFUSED (HTTP 400) — news-image
  bounties do not take recorded transcripts; entries upload their transcripts
  as a bundle instead (same as news-image-20261124). No sealed recording
  exists for this build; the parent bundles the session transcript at submit.
- Wrap check: all 41 bodies wrap to exactly 2 lines at 52 chars
  (`/tmp/wrapcheck.cjs` — 13 bodies shortened in revision 1 after the
  program's own guard threw on story 4).
- Revision 1: 13 story bodies shortened so none wraps to a third line.
- Revision 2: world-map dot positions moved onto land (Tokyo, Okinawa,
  Manila).
- Runs (all `node main.ts`, ~1 s each):
  - run 1 (rev 1, repo dir): 364,632 bytes, sha256
    8176e2d41496b7edf8299c82a60097e07d463a197ac61756a5ea73f5ef73bf64
  - run A (rev 2, repo dir) and run B (rev 2, foreign cwd /tmp) and run C
    (rev 2, default /output, foreign cwd): all 364,603 bytes, sha256
    780d0919e81c1bcd700c7fe9cd5c98e23bf23e2c2ead79e67fc4056dad39847f —
    byte-identical across 3 runs, two working directories, and both output
    paths.
  - Size 364,603 bytes <= 1 MiB; dimensions 1024x1024; PNG signature and
    IHDR verified; image opens cleanly in PIL.
- Visual check: rendered entry read in full (masthead, hero, lead, all 41
  stories, map, timeline, date-check strip, footer) plus 2x crops of the
  story grid, map and top/bottom bands. Every letter and digit checked:
  weekday "FRIDAY" matches 27 Nov 2026; "79.5MM", "9.44M", "3.119M",
  "67 of 131", "20%", "JPY 4.45 trillion", "Rs 11,000 crore", "No. 1987"
  all read correctly; no clipping or overlap; no third body line anywhere.
- `makefun grade-local` with the news-image-20261126 kit: not applicable —
  this family is a program/v1 competition whose scorer is not published in
  the kit ("the house grades it from its competition directory"). The gate
  was instead verified directly: valid whole PNG, <= 1 MiB, <= 1024x1024,
  deterministic over 3 runs, no network, no external binaries.
- Fresh 20261127 kit NOT downloaded: a security check flagged the CLI's
  suggested kit-download command, so the build used the 20261126 kit's
  rules (identical gate/judge family) plus the brief's competition specs.
  The parent may fetch the 20261127 kit before submitting if desired.

## Known limitations
- Built at ~07:30 WIB on 27 Nov, so Europe (2 stories) and Africa
  (1 story) are thin and there is no Middle East story: the day had barely
  started west of Asia, and the big 26 Nov stories were excluded on date.
  A same-day-later rebuild from a fresh session could add the full day's
  European/American news.
- The world map is a rough 48x24 grid; dot positions are approximate.
- Story 39 (Trump "fake" GDP probe) is included on its listed 27 Nov 00:03
  IST report timestamp; the underlying post was 26 Nov US time. Documented
  in stories.md; if the parent judges this too loose, delete story 39 and
  renumber (the program's guard will catch any wrap change).

## Why this should beat the field
It wins the judge criterion that matters most — completeness of the day's
news as the image itself shows it: 41 named, sourced stories across 7
regions (vs the 12-story entry the same engine produced for 26 Nov), a
named lead in the masthead, a photorealistic hero tied to the day's lead
sport event, a 12-dot map, a local-time timeline, and a date-check strip
that names what was excluded and why — the pattern of the last three
days' rank-1 entries, with more stories than any of them carried at this
hour.
