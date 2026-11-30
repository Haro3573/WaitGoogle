# Comparison QA: URL only vs Ad'I (2026-12-01 KST)

**Question:** which session gives the more appealing answer to "I just clicked this ad. What exactly is being offered, and is it worth it for me?"

- **A, URL only:** a plain shopping assistant gets the advertiser page link (and, in run 2, that page's text).
- **B, Ad'I:** Ad'I's message for the ad (exact text with roles, Gemini Nano's picture line, advertiser site, the same link and page text) with the ad image.
- Same cloud model (gemini-3.5-flash-lite), 10 real ads (`cases.json`). A blind judge (Gemini, shown the ad image, answers in random order) picks the more appealing answer. The judge answered in prose; its pick was read by hand (`results.json`, `judgeRaw`).

## Run 2: both sessions get the same page text (made up)

At the user's direction, each ad has a made-up stand-in for its landing page (`pageText` in `cases.json`), identical for both sessions, so the only difference is Ad'I's reading of the ad.

| Result | Ads |
|---|---|
| Ad'I preferred | 4 (Enter Pro, Best Buy Speck, GEICO banner, DoorDash) |
| URL only preferred | 6 (Antigravity, Shopify, Start Now, Datingrise, Best Buy Sennheiser, GEICO quote) |

Almost every verdict was "slightly better", and the judge said both answers identified the offer correctly in most ads. Its reasons were mostly thoroughness and formatting ("clearer verdict", "get them if / skip them if"), not facts about the ad. **Reading:** when the page text already states the ad's offer, Gemini can answer well without Ad'I's reading of the ad; Ad'I adds little.

Limits: the stand-in pages were written from the ads, so they repeat each ad's offer (price, deadline, terms); real landing pages often do not (home pages, generic sign-up pages). The judge is one Gemini call per ad, with no repeat runs.

## Run 1: link only, no page text (`results-run1.json`)

Gemini's URL context tool could not open any page ("I cannot access the live internet"), so session A had only the link. 5 ads were answered (the rest hit the free-tier rate limit); the judge's replies were not read. By hand: Ad'I's answer was clearly more specific on 3 (Enter Pro: named the AI website builder vs. guessed "marketing analytics"; Start Now: "impossible to tell what is offered" vs. asked the user to describe the page; Datingrise: named the site and pitch vs. generic dating advice), about equal on 1 (Shopify), and both wrong on Google Antigravity (URL only: "an April Fools' prank"; Ad'I: "almost certainly malware"), Ad'I's mistake being the more harmful.

## Takeaway

Ad'I's value is largest when Gemini cannot see what the ad said, which is the usual case: Gemini could not read advertiser pages through URL context, and landing pages often do not repeat the ad. When the page already repeats the offer, both sessions answer about equally well.
