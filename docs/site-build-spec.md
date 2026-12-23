# Site Build Spec — Build an AI Guide

## 0. Meta

- site_type: `game_demand_hub` (guide + one browser-local tool)
- posture: launch on pages.dev first; `buildanai.top` is purchased but NOT bound or written as canonical yet.
- official entity: **Build an AI** — Roblox universe `10776505075`, root place `125668991074299`, group **dog go brrrrr** (`462910444`, owner Fifth_5, 36,067 members), Simulation, created 2026-11-14T03:20:32.835Z, record updated 2026-12-23T04:52:18.002Z. Read 2026-12-23 15:45 CST: playing 37,552 · visits 46,016,070 · favourites 177,397 · upvotes 56,474 · downvotes 7,112 · maxPlayers 6 · published badges 0.
- origin (pages.dev fallback): `https://build-an-ai-guide.pages.dev`.
- scaffold: `throw-an-egg-into-space-guide` (newest i18n template at copy time); `.git` removed, new repo on `main`.
- languages: English only served (`LOCALES=["en"]`, URLs have no locale prefix). Planned locales in `docs/locales.contract.json`: `en, tl, es, pt, de`; a locale joins only with a complete dictionary copy and an independent review receipt.

## 1. Why this site exists (research decision)

`Build an AI` is a 39-day-old Roblox simulation with 46.0M visits and 37.5k players at the check. The name collides with generic "build an AI" software intent, so the site states the disambiguation on the homepage and About: this is the Roblox game by dog go brrrrr, not advice on building AI applications or agents.

Measured intent (Google autocomplete, 2026-12-23, batch runs):
- `build an ai` → `build an ai codes`, `build an ai roblox`, `build an ai codes roblox`, `build an ai roblox wiki`, `build an ai roblox game` (the bare phrase is mostly game-led, with `build an ai agent` also present).
- `build an ai roblox` → codes, wiki, game, script, small warehouse, server, discord.
- `build an ai roblox codes` → 9 lines including 2026 and redeem; `build an ai roblox guide` → tips, game guide; `build an ai roblox data center` → 1; `how to play build an ai roblox` → 1; `how to get money in build an ai roblox` → 1.
- Several probes returned `n_queries_used: 0` (measurement fault, not a zero); those were re-probed raw and returned real empty lists. System words (`gamepass`, `best pc`, `contracts`) have no autocomplete but the SERP and YouTube carry the tasks, so they are covered inside pages rather than as thin leaves.

Competition: the codes head term is served by many publisher tables; the site therefore does not pose as a codes-only tracker. Its differentiators are (a) exact official pass text plus bundle arithmetic and a planner, (b) a named-parts ledger that separates what the listing/passes actually name from community readings, (c) a record-stamp timeline that never calls itself patch notes, and (d) the site-wide separation of official vs community-reported facts.

Community evidence (2026-12-23): six public YouTube results on small warehouse, apartment, cooling, data centre and codes (21–23 Dec 2026), plus six dated player reports (power, heat, cables, contracts, server-output question). All are labelled Community-reported; no creator footage, thumbnails or transcripts are republished.

Tool gate: **yes**. A **pass budget planner** on `/game-passes` is useful for a purchase decision and is built entirely from official prices (seven on-sale passes only; Borealis PC excluded because it is not for sale). It needs no backend, account or API key; selection persists in `localStorage` under `buildanai.passPlanner.v1` and has a reset button.

## 2. Frozen payloads

`src/data/` (sha256 at build):

- games.json `c26943a1910a773c53252242668a614845219cf91aa42070b6307f7e4b36948d`
- group.json `faf2bb5079e02a9fd063445a231384762de753d7823ccd188f72facf1b019fb4`
- badges.json `7a6e51515f27184395d7d4ae8f1c4eeb691a09a580572f3adc2e40beda968411` (zero rows, as the API returns)
- game-passes.json `3302b0edd9cd88ca98404a862db4651c4fe3ee32875bfbdbc49088000037cab2` (8 records: 7 on sale, Borealis PC off sale with null price; Starter Pack description is the masked `#` string)
- codes.json `2097ee481fa3016719a8f1b3726c5fb9a40d18b71369f30d7b83a09d7efe3bdf` (7 community rows, listing prints none)
- community-facts.json `a37d690487ae4188e77d823b9b94a933305277e69883376e989f93feb7480ee2`
- media-manifest.json `290b4919683207b9b8728cb8dd0a51836b78043958d42766a059420503270639`
- media: listing-hero `57668affb27d923ca7a87e464b845baa8c9ffcdf6ca1755ddba823a95f32d77f` (768×432), game-icon `f9038a272e2174a9961eaaecd82fcb31ea3e3e3024f471f18f3c918043c0d9fd` (512×512), both official listing artwork.

Pages render from these payloads. `prebuild` does not collect facts.

## 3. Routes, titles, nav (11 URLs)

Word floors: home 650; task/support 800 (acquisition target, above the 450/350 hard floors); purchase 800; policy 300 + modules.

| path | kind | title | h1 |
|---|---|---|---|
| `/` | home | Build an AI on Roblox: Codes, Passes, PC Parts and Data Center Guide | Build an AI Guide |
| `/codes` | task | Build an AI Codes (December 2026): 7 Working Codes, Community-Reported | Build an AI Codes |
| `/how-to-play` | support (overview) | How to Play Build an AI on Roblox: Loop, Rules and First Session | How to Play Build an AI |
| `/game-passes` | purchase | Build an AI Game Passes: All 8 Prices, What They Do and What to Buy First | Build an AI Game Passes |
| `/pc-parts` | task | Build an AI PC Parts: Cards, Chips, Fans, Power and Named Hardware | Build an AI PC Parts |
| `/ai-training` | task | Build an AI Training: Generations, Tests, S Grade and Top Models | Build an AI Training |
| `/data-center` | task | Build an AI Data Center: Garage to Loft, Warehouse and Desert Land | Build an AI Data Center |
| `/updates` | task | Build an AI Update Timeline: Record Stamps and December Changes | Build an AI Update Timeline |
| `/about` | policy | About This Build an AI Guide | About This Guide |
| `/privacy` | policy | Privacy Policy | Privacy Policy |
| `/contact` | policy | Contact and Corrections | Contact |

- Primary nav (8, no More): `/`, `/codes`, `/how-to-play`, `/game-passes`, `/pc-parts`, `/ai-training`, `/data-center`, `/updates`.
- Every non-home primary entry is an evidenced wedge, contiguous after Home in descending declared priority.
- Overview page `/how-to-play` links every task page; smoke asserts it.
- Footer: 7 guide links split into two desktop columns + Official + Site; bottom meta is only `Data checked 23 December 2026.` and copyright.

## 4. Design Brief

1. **Direction:** a garage build bench that grows into a server hall — deep navy, amber pin-light accents, status-green readouts.
2. **Palette (sampled from the listing art):** base `#08111c`, panel `#0e1c2a`, line `#1e3a4f`, amber `#e8a848`, green `#5cd694`, foam `#e6f1f5`, muted `#7f9db0`.
3. **Type:** Oxanium (display, 600–800) for headings/prices; system sans for body; tabular numerals for prices and counts.
4. **Layout signature:** asymmetric hero with image aside and a four-metric stat strip; numbered briefing steps; data tables with row-bound caveats; 2-column link grid; a purchase planner panel; a "next steps" pill row.
5. **Two custom components:** the **PassPlanner** (official-price selection, total, included descriptions, localStorage reset) and the **record-stamp timeline** derived from game/group/pass timestamps (no invented patch notes).
6. **Reference picks:** Linear (thin borders, tabular numerals, quiet metadata), Stripe (alternating editorial bands), plus the portfolio's dark game-hub shell.

## 5. Page notes

- **/** — identity, disambiguation, official six-line arc, December changes, official record table, task cards, limits of the record, FAQ. Home hero image with alt/caption.
- **/codes** — 0 official / 7 community / 0 expired; table with code, reward, status, first listed, checked; redemption steps; what rewards are worth; failure cases; where new codes appear; FAQ.
- **/how-to-play** — background, loop in order, rules (official vs community wattage/heat), every named element, first session, common mistakes, every task page, FAQ.
- **/game-passes** — all 8 records, exact text, planner, what each gives/does not, bundle arithmetic (2x Cash+2x Compute 498 vs OP Pack 499; 2x Cash+VIP 448; triple 597), free path, expiry/one-time wording, goal matrix, Starter Pack mask + Borealis caveat, FAQ.
- **/pc-parts** — named-parts ledger, build order, power/heat, cable checklist, pack matrix, silence list, community reports, FAQ.
- **/ai-training** — generation loop, lever matrix, tests/S grade/Top models gaps, cash/time reasoning, community bottlenecks (incl. the unanswered 105k/min question), session steps, FAQ.
- **/data-center** — four stages, desert line, move changes, preparation, dated videos (2 external links only), scale reasoning, FAQ.
- **/updates** — what stamps prove, full derived timeline, December order, listing change, community coverage, what to watch, FAQ.
- **/about**, **/privacy**, **/contact** — policy modules: scope, sources, corrections, identity; storage/localStorage key, analytics actually none, AdSense ownership loader with Auto ads off and no ad units, outbound links, effective date 2026-12-23; no form/no mailbox, official destinations, report contents, no response promise.

## 6. Standing contract & acceptance

- AdSense trio shipped: `public/ads.txt`, `google-adsense-account` meta, `adsbygoogle.js` loader; Auto ads off, no ad units; asserted in smoke.
- No competitor names or links in body copy; one external YouTube link on the Data Center page and Roblox destinations elsewhere.
- Canonical, sitemap (11 URLs, one locale), robots, llms.txt resolve to `https://build-an-ai-guide.pages.dev` until the domain is bound.
- i18n: all prose in `src/lib/i18n/messages/en.json`; `localePath`/`hreflangLanguages` helpers kept; locale audit must show 1 served locale and 0 alternates.
- Checks: `npm run lint`, `npm run typecheck`, `npm run build:frozen`, `npm run smoke`, all negative suites, `verify_page_depth.py` (0 thin, 0 acquisition_short), `verify_footer.py` PASS, `check_no_competitor_refs.py`.

## 7. Exclusions

No badge page (API returns zero badges). No separate contracts or rocket page (only the pass row and dated community mentions exist). No wiki-style entity dump. No code rows beyond the seven multi-table strings. No inferred exact wattages, test thresholds, drop odds, land price or Starter Pack contents.
