# WaitGoogle session handoff

**Status as of 2026-11-29 KST.** The goal is paused at the user's request. Use this document to resume when the user asks to continue. Read [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md) for the dated project history. The local worktree contains tracked and untracked project changes. Inspect `git status --short` before editing and preserve those changes.

## Goal and how to prove it

Make WaitGoogle’s lightweight, click-triggered on-device Gemini Nano extraction sufficient for Cloud Gemini to answer supported questions about a captured ad without receiving or reading the image. Verify this with a blind text-only handoff against human-checked ad visuals, including accurate abstention for unsupported details.

The image is the source of truth. The cloud can use only the brief the shopper approves and subsequent text questions and replies. Current scope is desktop Chrome and the selected ad visual. Merchant pages, nearby listing details, voice input and live Q&A are outside scope. A separately attributed link label is a QA experiment.

## Shopper flow

1. **Set up once.** Open WaitGoogle from the Chrome toolbar. Choose **Set up local AI** if Nano is needed. Choose **Enable on this site** or **Enable on all sites**, then approve the relevant Chrome site access. The extension listens for supported clicks while enabled. Image capture and inference begin after a click. Cloud conversation needs the installation's App Check configuration.
2. **Left-click the ad visual.** Click directly on the ad image, video, or playable canvas. Use a normal left click without modifier keys. The content script uses the click target, DOM geometry, and ad-disclosure signals to select the visual. The site's own navigation can proceed. The worker opens the side panel and stores the selected ad for this session. Organic items and clicks that cannot be tied to a readable visual do not produce a brief.
3. **Inspect the captured visual.** The panel shows the selected pixels. DOM capture preserves the visible crop and available source resolution up to 720 pixels. A supported video or canvas can supply a click-time frame. A browser-decoded animated image can instead yield its default or first frame, so image-element and fetched assets are treated as stills. If the pixels are unavailable and an asset URL is available, the shopper can grant access to that image source and try loading the selected asset. The panel shows an unavailable state when it cannot obtain pixels.
4. **Let Nano prepare the brief.** An available capture triggers one on-device Nano request with a JPEG. The model returns readable printed text, visual observations, and specific uncertainties. The parser bounds the evidence and holds possible price lines outside the draft. If Nano is unavailable or returns an unreadable record, the shopper can retry from the panel.
5. **Review and approve.** Compare the editable draft with the preview. Edit or cancel when the brief is wrong. Check any proposed price against the image before using the price confirmation control, which adds the confirmed text to the draft. Select **Approve and start conversation** to send the final text. Before approval, the image and brief stay in the browser.
6. **Ask about the same ad.** Cloud Gemini opens the conversation from the approved brief. The shopper can ask what is shown or printed, including offer terms. The answer should state what is known and abstain on missing details. A new captured ad replaces the current preview and resets the draft and conversation.

## Implementation and evidence

| Area | What is verified | What remains |
| --- | --- | --- |
| Capture | Isolated browser suite matched 19 expectations (14 passes, 5 expected limits, zero Firebase calls). It exports original capture JPEGs and verified higher-resolution crop retention. | Same run uses simulated Nano. Live coverage is limited. Animated image elements can yield a frame other than the one displayed at the click. |
| Exact video and canvas captures | Real Nano processed each controlled capture JPEG once. Cloud requests contained only text. Supported answers 8/8 and correct abstentions 4/4. | Both openings contained visual errors. These were controlled fixtures and capture and inference ran in separate browser sessions. |
| Real ad archive and marketplace | Archived banner set scored 11/12 supported and 6/6 abstentions. Earlier MONSTER and AeroClip assets scored 6/8 and 4/4. Cleer and Xiaomi scored 4/8 and 4/4. | Small details, counts, text locations and false visual claims in openings remain inconsistent. Asset tests do not verify live click-to-cloud execution. |
| Shokz sponsored listing | Asset baseline scored 0/4 supported and 2/2 abstentions. Local OCR bounds recovered the warranty-card wording and position in a replay. Separately attributed link metadata recovered the linked product name. | Live click navigated normally, but the panel was awaiting eBay site activation. Link metadata did not improve image extraction. |

The production extractor remains one full-image Nano call. Automatic crops and coordinate hints regressed on the tested samples. Instance-first extraction improved some marketplace details but regressed on held-out banners and misread a web address. OCR bounds helped selected answers, with low coverage on marketplace photos and no browser integration. Treat those variants as QA evidence. The paused Shokz comparison of thumbnail versus source resolution was still extracting when work stopped. No verified result was collected.

## Latest (2026-11-29 KST)

The live click on Dynasty SB-108 ran in authorized Chrome and scored 3/4 supported and 3/3 abstentions. It has a wrong wordmark and an invented printed `waterproof` in the opening. Details are in the [QA log](../qa/image-handoff/README.md#live-sponsored-click-dynasty-sb-108--2026-11-29-kst). eBay access was already granted in Chrome Profile 2. The automation tools still can't read the side panel or reload the extension. Reload it from chrome://extensions so it picks up the current `dist` (rebuilt 2026-11-29). Next: printed-text fidelity, i.e. a stylized wordmark and not inventing category words, then more live ads.

A second live click (eBay Bluetooth Earphones) scored 2/4 supported and 3/3 abstentions. Nano described the earbuds as separate objects instead of artwork on the box. [QA log](../qa/image-handoff/README.md#live-sponsored-click-bluetooth-earphones--2026-11-29-kst). **New direction from the user:** source further test ads from the public ad libraries (Google Ads Transparency Center, Meta Ad Library). Freeze each key against the exact image before running Nano.

**Ad-library batch (2026-11-29):** in the user's chosen categories, Beauty & Cosmetics and Fashion, Apparel & Accessories, three Google Ads Transparency Center creatives scored 7/12 supported and 6/6 abstentions. Nano reads layout copy but misses text inside the product photo, and the opening repeats decorative misdescriptions. Method: Node downloads the `simgad` asset, a localhost page serves it, and Chrome runs the `loadOfferImage` encode. Chrome blocks a direct cross-origin fetch. [QA log](../qa/image-handoff/README.md#google-ads-transparency-center-beauty-and-fashion--2026-11-29-kst). Next: add more beauty and fashion creatives (the Meta Ad Library is the next source), then test prompt changes aimed at in-photo text.

**Latest (2026-11-29, later):** the pause is over. The extension now uses the role-tagged, schema-constrained Nano brief. It scored 25/36 against 21/36 on nine ad-library creatives, and 9/12 against 6/12 on a fully fresh set, with all abstentions correct. [Comparison](../qa/image-handoff/README.md#second-fresh-held-out-set-and-adoption--2026-11-29-kst). Next experiments: (1) the 3×3 measured palette was tried and rejected (23/36, 0/5 on color questions; see the QA log). A finer connected-component blob detector is the remaining color idea; (2) two Nano calls merged by agreement for recall; (3) low temperature and topK through a direct `LanguageModel` session. The installed unpacked extension must be reloaded from chrome://extensions to pick up the new `dist`. QA capture method for library assets: Node fetches the `simgad` file, and a localhost page runs the `loadOfferImage` encode in Chrome.

## Resume checklist

1. Check site activation in the authorized desktop Chrome profile. WaitGoogle was installed. The eBay side panel still showed **Enable on this site** at the last check. Site activation was awaiting permission. Use the approved site scope. If capture becomes available, click one visibly sponsored image and save the JPEG from the WaitGoogle preview. Confirm the preview matches the clicked creative before grading it. The [Shokz fixture](../qa/image-handoff/README.md#shokz-sponsored-creative) records the known public asset and question set.
2. Freeze the answer key against the **captured JPEG**, including visible text, concrete visual details, any price or offer conditions, and deliberately unsupported questions. Run the [exact JPEG replay](../qa/image-handoff/README.md#exact-capture-jpeg-replay) or use the extension and record the approved prompt. Keep pixels and the answer key local. If the exact capture or the site markup has changed, update the fixture before looking at either model's output.
3. Verify a text-only cloud boundary and grade the opening and follow-ups. Record supported answers, wrong answers, unsupported opening claims, explicit partial answers, abstentions, invalid output and latency. Do not count a lucky answer that the supplied evidence does not support. Repeat on fresh ads outside the tuning set. The goal stays open until the blind results support accurate answers and abstention across the intended ad types.
4. If live capture remains unavailable, continue with independent held-out asset and exact controlled-frame evaluation. Label the evidence accordingly. The last benchmark priority is getting more grounded visual information into the one-call brief and retaining exact printed terms.

## Files and commands

- [README.md](../README.md) has setup and demo instructions. Use Node.js 24.12 or newer. Run `npm ci`, `npm test`, and `npm run build` as needed. Keep the Firebase and App Check configuration private.
- [public/ad-click.js](../public/ad-click.js), [public/background.js](../public/background.js), and [src/capture.js](../src/capture.js) cover click selection, capture and permission handling.
- [src/panel.js](../src/panel.js), [src/image-evidence.mjs](../src/image-evidence.mjs), and [src/inference.js](../src/inference.js) cover review, evidence parsing and the Nano and cloud boundaries.
- `bash qa/ad-capture/run.sh full` runs the isolated [browser capture suite](../qa/ad-capture/HANDOFF.md).
- `npm run dev -- --host 127.0.0.1` serves the extractor at `/qa/image-handoff/`. Export Nano results, then run `node --env-file=.env.local qa/image-handoff/cloud-reader.mjs /absolute/path/to/nano.json /absolute/path/to/cloud.json`. The [handoff QA log](../qa/image-handoff/README.md) documents the fixtures, App Check setup and results. The [research note](IMAGE_EXTRACTION_RESEARCH.md) documents prior studies.
- The Devpost project is **WaitGoogle**. The last recorded state was Draft. The deadline is **December 1, 2026, 07:00 KST**. [Submission draft](../SUBMISSION.md)

**Update (2026-11-29):** low-temperature sampling (0.2 / topK 3) was tested and rejected: 25/36, the same as the adopted brief. Remaining next steps: two-call agreement merging, investigating reader declines when overlay text is present in the evidence, and resetting the session after a Nano timeout. Cloud grading is rate-limited by HTTP 429 errors.

**Reader (2026-11-29):** Cloud Gemini hit its usage limit. Haiku subagents act as the blind reader for QA until the project is complete, and Gemini re-confirmation comes last.

**Text pipeline (2026-11-29, latest):** `src/ocr.js` (bundled PaddleOCR), `src/ad-text.mjs` (`mergeOcrSpans`, `briefFromOcrOnly`), and `panel.js` (OCR, then one Nano call with retry, then merge). Extraction scores 92–95% of printed lines (`qa/image-handoff/text-metric.mjs`). Next: reload the unpacked extension and run a live click; test on Windows; consider layout-relative locations (relative to the photo) for position questions.

**Superseded (2026-11-29 evening):** see [HANDOFF_CODEX.md](HANDOFF_CODEX.md) for the current architecture and state.
