# WaitGoogle handoff for Codex · 2026-11-29 KST (evening)

This handoff starts where [docs/HANDOFF.md](HANDOFF.md) left off ("Latest (2026-11-29, later)": the role-tagged, schema-constrained Nano brief adopted at 25/36). It covers what changed after that point and where the project stands now. For dated history see [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md). Every experiment is in the [QA log](../qa/image-handoff/README.md).

- **Deadline:** Devpost submission, **2026-12-01 07:00 KST**.
- **Git:** nothing from this work is committed. Run `git status --short` first. All changes below are uncommitted in the working tree.

## Product direction changes (decided by the user)

1. **Text first, no invented visuals.** The user wants a product that does not fail.
   - Nano's colors and counts were the main source of wrong answers. The brief now carries **printed text, each line's role and rough 3×3 location, and plain product types only**. Colors, counts, materials and sizes are no longer sent.
   - The cloud prompt tells Gemini those attributes are not recorded, and to say so when asked.
2. **Goal set by the user: near-perfect text extraction from the ad.**
3. **The extension must work on Windows too.** Do not use OS-specific or flag-gated APIs. `TextDetector` was rejected for this reason.
4. **Cloud grading uses Claude Haiku.** Cloud Gemini hit its usage limit, so blind Haiku readers stood in for it in QA. Reconnecting Gemini and re-confirming the results is deferred to the end of the project.

## Architecture now (extension)

On each ad click, `src/panel.js` runs these steps:

1. **On-device OCR** (`src/ocr.js`).
   - Engine: PaddleOCR PP-OCRv6 *tiny* via `ppu-paddle-ocr` on `onnxruntime-web` (WASM backend only, one thread).
   - Models and dictionary ship in `public/ocr/` (6.4 MB). The ORT WASM is bundled by Vite (14.8 MB). `vite.config.js` aliases `onnxruntime-web` to its `/wasm` build, which keeps the 29 MB WebGPU build out.
   - `wasmPaths` is set explicitly, so nothing is fetched remotely.
   - Time: about 0.3–0.6 s per ad, plus about 2.5 s on first load.
2. **One Gemini Nano call** (`imageEvidenceModel` in `src/inference.js`).
   - Prompt: `textTypePrompt` + `textLocationHint` from `src/image-evidence.mjs`.
   - Schema: `textTypeLocationSchema`, which returns `{text, role, location}` per line (`maxLength` 200) plus `productTypes`.
   - Stall handling: each attempt has an `AbortController`. Its signal goes into `onDeviceParams.promptOptions`, which Firebase passes to Chrome's `session.prompt()`, so a timeout really cancels the call. Timeout is 30 s, with one retry.
3. **Merge** (`mergeOcrSpans` in `src/ad-text.mjs`). Nano's tagged lines are kept. From each OCR line with confidence 0.8 or higher, only the words Nano missed are added:
   - Words are compared word to word, within a 20% edit tolerance.
   - Run-together OCR words are matched against Nano's text with spaces removed. Web addresses are matched exactly.
   - Stacked lines are rejoined. Schema-name leaks are dropped.
   - If Nano fails twice, `briefFromOcrOnly` is used instead, so a click never ends with nothing.
4. **Evidence and prompt.**
   - `readImageEvidence` keeps up to 20 text lines and holds price-like lines back for shopper confirmation.
   - `buildOpeningPrompt(..., {textOnly: true})` builds the opening prompt.

Supporting changes:
- `public/manifest.json` adds `content_security_policy.extension_pages` with `'wasm-unsafe-eval'`.
- `dist/` is 22 MB.

## Bugs fixed

All have tests in `test/` (15 tests pass).

- **Price-filter false positives.** "won't" was matched as the won currency. "Choose From 8 Pigmented Shades" was matched by price word + digit. Either way the whole line was withheld from the cloud. A price word now needs a bare amount ("from 49", "orders 75+").
- **12-line evidence cap** dropped OCR-recovered lines. The cap is now 20.
- **Hung Nano calls** blocked the next call (17 s instead of 7 s). This is now fixed by the abort signal.
- **Leaky prompt examples.** Examples overlapping test ads ("blue glass bottle…", "tote bag", "running shoes") leaked into Nano output, so they were replaced with neutral ones.

## Measured results

**Metric: direct text extraction** (`qa/image-handoff/text-metric.mjs`).
- A reference line counts as read when it appears within 10% character error. Wrapped lines count as read.
- Junk is extracted lines that are not in the reference.

| Set | Read | Whole line | Junk |
| --- | --- | --- | --- |
| **Fresh held-out, 9 ads** (NYX, Maybelline ×5, Tory Burch ×3; references frozen before any run) | **95% (38/40)** | 75% | 4% |
| Same fresh set: Nano alone / OCR alone | 83% / 70% | | |
| Tuning set, 15 ads (two Nano runs) | 95–98% | 86–90% | 6–7% |
| Previous adopted brief (tuning set) | 87–88% | 81% | 9% |

The first strict score on the fresh set was 83%. It rose to 95% after the price-bug fix and the wrap-tolerant metric. Both changes are disclosed in the QA log.

**Q&A, blind Haiku reader (tuning set):**
- Printed text: 30–32/39 on run 1.
- Wrong answers: 0–2.
- **Every** unanswerable question declined, and every color or count question declined.

The gap between about 95% extraction and about 77% Q&A comes from layout-relative questions ("lower-right corner of the photo"), which a 3×3 grid of the whole image cannot answer.

**Remaining extraction misses:**
- A brand stamp printed on a photo.
- OCR words run together ("2-IN-1EASY DRAW").
- Print a few pixels tall at capture resolution (Clinique jar label, "STUDIO FIX").
- The "MACximal" script logo.

**Tried and rejected** (details in the QA log):
- Low temperature.
- Two-call union or agreement.
- 3×3 pixel palette.
- Tesseract, alone or as a union.
- OCR-anchored Nano (roles by line number).
- OCR checklist inside the Nano prompt.
- PP-OCRv6 *small*, and 2× upscaling.
- The color/count hint. It is better than the old brief but invents visuals, and it is superseded by text-only.

## Verification status

| Check | Status |
| --- | --- |
| Unit tests | 15/15 pass (`npm test`) |
| Pipeline from source modules in Chrome (real Nano, dev page) | Works: Uniqlo 15.7 s, Clinique 5.0 s; fresh set 4.5–16.6 s/ad, no timeouts |
| Packed `dist/` in a real extension context (Playwright Chromium, side panel page) | OCR works under the new CSP, **zero non-extension requests**; Nano reported *unavailable* in that browser, and the OCR-only fallback produced the opening prompt |
| Forced Nano stall | Fallback to OCR text in about 3 s; next call 7.1 s after an abort |
| **Nano inside the user's installed extension** (Chrome profile 2, ID `njhgeddcfmnghealjomjadndlcjpnpil`, loads `dist/`) | **Not verified.** The user reloaded it, but Claude's tools could not bring the eBay tab forward or click Chrome's interface |
| Windows | **Not tested** |
| Cloud Gemini on the new text-only brief | **Not re-confirmed** (quota); Haiku used instead |

## Next steps, in order

1. **Live check in the installed extension.** Open the Bluetooth Earphones eBay listing (`https://www.ebay.com/itm/236013205287`; eBay access is already granted). Open the WaitGoogle side panel and left-click the main product image. Confirm:
   - the status moves from "Reading the text…" to "Gemini Nano is reading…" to "Review the opening prompt…";
   - the evidence has role- and location-tagged lines plus product types;
   - the DevTools Network tab shows no request outside the extension before approval.
2. **Commit the work.** The user asked to commit only when ready, so ask before pushing. Do **not** commit `.env*`, `.env.appcheck-local`, `.firebaserc` contents with secrets, or `qa/image-handoff/.local/` (local captures). `public/ocr/*.ort` (6.4 MB) is meant to ship.
3. **Windows smoke test:** load `dist/` unpacked, run Set up local AI, then do one click.
4. **Reconnect Cloud Gemini** once its quota resets. Re-run one opening and follow-ups with `qa/image-handoff/cloud-reader.mjs` against the text-only brief.
5. **Devpost submission.** It is still a draft (`SUBMISSION.md`). Update the description to match the text-first architecture: on-device PaddleOCR + Nano, with only shopper-approved text going to the cloud.
6. **Optional quality work:**
   - Locations relative to the photo region, for layout questions.
   - OCR on the full-resolution source when the capture is downscaled, for tiny print.
   - Treat a role and position of brand lettering as a stamp.

## How to run the QA tooling

- **Harness:** `npx vite --port 5179`, then open `http://localhost:5179/qa/image-handoff/`. Variants are listed in `index.html` and implemented in `extract.js`. The production pipeline runner is `(await import('/qa/image-handoff/prod-run.js')).run(ids, 'out.json')`. Results are POSTed to a local save server on port 8766, a small Node script that writes into `qa/image-handoff/.local/`.
- **Metric from saved runs:** `cd qa/image-handoff/.local && node metric.mjs`. For a production run: `node score-prod.mjs h5-prod-run1.json`. These helper scripts live in `.local/`, which is gitignored local data.
- **Test cases:** `qa/image-handoff/cases.mjs`.
  - `atc-*` and `h2-*`: library `simgad` assets.
  - `h3-*`: MAC.
  - `h4-*` and `h5-*`: iframe ads captured as rendered pixels (2× region screenshot, then the `loadOfferImage` encode).
  - Freeze keys and references **before** running any model on a new ad.
- **Capture new ads:** Google Ads Transparency Center. Most brands now render creatives only in sandboxed `adframe` iframes, so capture from the advertiser's "See all ads" grid.

## Key files changed since the previous handoff

| File | Change |
| --- | --- |
| `src/ocr.js` (new) | Bundled PaddleOCR loader and `readAdText` |
| `src/ad-text.mjs` (new) | `mergeOcrSpans`, `briefFromOcrOnly`, `normalize`, `substringDistance`, `locationOf` |
| `src/inference.js` | `textTypeSchema`, `textTypeLocationSchema`; per-call `imageEvidenceModel({signal})` |
| `src/image-evidence.mjs` | `textTypePrompt`, `textLocationHint`, `ocrChecklistHint` (QA); `textOnly` opening prompt; 20-line cap; price and currency fixes |
| `src/panel.js` | OCR, then Nano with abort and retry, then merge or fallback, then the text-only prompt |
| `public/manifest.json` | `'wasm-unsafe-eval'` CSP |
| `public/ocr/` (new) | `det.ort`, `rec.ort`, `dict.txt` |
| `vite.config.js` (new) | `onnxruntime-web` aliased to its WASM build |
| `package.json` | Adds `ppu-paddle-ocr`, `onnxruntime-web`, `@tesseract.js-data/eng`, `tesseract.js`. The last two were QA only, and removing them is fine. |
| `test/ad-text.test.mjs` (new), `test/image-evidence.test.mjs` | Merge, fallback, price and currency tests |
| `qa/image-handoff/*` | `text-metric.mjs`, `paddle.mjs`, `ocr.mjs`, `merge-runs.mjs`, `palette.mjs`, `prod-run.js`, new cases and variants, QA log sections |
| `docs/ARCHITECTURE_OPTIONS.md` (new) | Research on architecture options and feasibility checks |
