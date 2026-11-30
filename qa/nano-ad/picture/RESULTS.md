# Picture-only Nano QA (2026-12-01 KST)

26 picture-first ads from the AdImageNet dataset (little or no printed text: product photos, people, food, vehicles, game art, illustrations, posters), run through the extension's own path for an image ad with no frame text: the production prompt with `- (none)` as the ad text, the image as a 720 px JPEG, the `what_the_picture_shows` schema, then `checkAdBriefing`. Real Gemini Nano in Chrome (profile with Nano). Ground truth in `cases.json` (`must`: things a correct description names). Raw and kept answers in `results.json`. Runner: `run.js`.

## Summary

| | Result |
|---|---|
| Answered | 25 of 26 (one 40 s timeout, the second call of the run) |
| Named the main subject (all `must` facts, judged by hand where wording differed) | 25 of 25 answered |
| Contained at least one wrong or invented detail | 8 of 25 |
| Cut off mid-sentence after the check | 0 |
| Time per ad | 2.5–4.7 s once warm (median 3.7 s); first call 14.1 s |

Nano reliably says what the picture is about: the product, the people and what they are doing, the setting, colours, and the printed words it can see (it read the ad's text from the picture in almost every ad, although no text was given). Its errors are small details stated with confidence.

## Errors (judged against the images)

| Ad | Wrong detail |
|---|---|
| p03 Eton | "holding sunglasses" (he is wearing them) |
| p06 caps and shoes | "four pairs of shoes and a cap… two pairs are flat caps" (two caps, two pairs of shoes) |
| p09 Foundation | names "Jared Leto" (not in the series) |
| p11 Lamps Plus | "holding a golden table lamp" (she sits beside a yellow lamp) |
| p13 J.ING | brand read as "JINE" |
| p33 Tacoma | "2WD" (not shown) |
| p34 ChmpsDiet | "a measuring tape wrapping around a waist" (the tape is around the food; no waist) |
| p47 logistics | "holding a flashlight… box decorated with drawings of flowers" (a tape gun; a box with a gold bow) |

Smaller additions not counted as errors: invented accessories in p04 (a pocket knife, a nautical book), "cream cheese" on p36's brownies.

## Notes

- **Real people are named.** Nano identified Michael Douglas and Catherine Zeta-Jones in a clickbait ad (p39), correctly, and wrongly named an actor in p09. Naming people from their faces can be wrong and is sensitive.
- **Speed is back to normal** in this Chrome: the slow 18–39 s readings in earlier live checks were the first calls after a stall, not steady state.
