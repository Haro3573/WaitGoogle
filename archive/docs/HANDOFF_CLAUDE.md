# WaitGoogle handoff for Claude

**Status as of 2026-11-29 KST.** The installed Chrome extension on Mac passes the fictional sample from click through Cloud Gemini follow-up. The next priority is capture on fresh publisher ads. Devpost remains a draft with a deadline of **2026-12-01 at 07:00 KST**.

Start in `<repo>`. Run `git status --short` and read [AGENTS.md](../AGENTS.md) and [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md). The worktree contains uncommitted user and agent changes. Preserve them and wait for the user's authorization before committing. The [previous handoff](HANDOFF_CODEX.md) explains the architecture transition. This document supersedes its verification status.

## Expected shopper flow

1. The shopper grants site or all-sites access once. A lightweight DOM listener waits. OCR and Nano run only after an eligible click.
2. The shopper left-clicks a display ad. WaitGoogle captures the selected visual and shows it in the Chrome side panel. Supported video and playable canvas ads yield a still at the click. eBay item listings, including results marked Sponsored, are excluded.
3. Bundled PaddleOCR reads printed text. A local Gemini Nano call returns text lines with roles and rough 3×3 locations, plus product types. The extension merges high-confidence OCR spans into the Nano result. A stall triggers one shorter retry, and a second failure yields an OCR-only draft. A new ad cancels the previous Nano read.
4. The shopper can edit, cancel, or approve the text. Printed prices require separate confirmation before inclusion. The image stays local. The extension may download the public creative asset to obtain its pixels.
5. Cloud Gemini receives approved text and opens the conversation. The shopper can ask written follow-ups about the same ad. Gemini should quote supported claims and abstain on details the evidence cannot establish. The scope is the clicked creative. Merchant-page analysis, surrounding listing content, microphone input, and live voice Q&A are out of scope.

Success means strong printed-text recovery and a blind text-only reader that answers from that evidence without needing the image. The payload omits inferred colors, counts, sizes and materials.

## Verified

| Check | Evidence |
| --- | --- |
| Installed Mac approval and follow-up | Chrome profile 2 , extension ID `njhgeddcfmnghealjomjadndlcjpnpil`, loaded from `dist/`. The user saved the App Check debug token. The fictional Tide Buds click reached Nano review, approval and two Gemini replies. Gemini quoted “Active noise cancellation” at bottom center and declined to infer material. |
| Packaged extension privacy | Disposable Chrome for Testing reached review via OCR. Network recording showed zero external requests before approval on the bundled fixture. App Check and two Cloud Gemini requests followed approval. Both inference request bodies contained only text parts. |
| Actual ad pixels | Installed Chrome produced Nano-tagged drafts on locally replayed NYX and Maybelline display creatives. Some logo-area and small-print extraction was garbled. A prior live Adobe Firefly click in eBay’s Google SafeFrame reached review via OCR fallback. It downloaded the public creative and showed no Firebase request before approval. |
| Extraction and reader checks | Nine held-out creatives yielded 38/40 reference lines under wrap-tolerant scoring. A three-creative Cloud Gemini spot check answered 6/6 supported questions in substance, 4/6 exactly, and declined 6/6 unsupported questions. See the [QA log](../qa/image-handoff/README.md) and project record for caveats. |
| Regression checks | `npm test` passed 19/19, and `npm run build` passed with the existing Vite config-loader warning. The isolated browser suite matched all 21 expectations, including video, canvas, cancellation, shorter Nano retry and OCR fallback. |

Windows is required for eventual compatibility. The user confirmed no Windows machine or VM is available now, so native Windows verification remains open. The browser control and installed Mac profile are available for the live-ad retest. Keep App Check credentials private and out of source, logs and chat. The local QA credential is already in the gitignored `.env.appcheck-local` file.

## First task for Claude

Reproduce and fix capture on a fresh non-eBay publisher ad. On the latest run, trusted artwork clicks opened the expected advertiser sites while WaitGoogle kept the previous Tide Buds preview and conversation.

- **Yahoo homepage.** Best Buy’s animated “Save up to 50% on select Cyber Monday Deals” banner opened Best Buy. Chrome’s accessibility tree placed the creative in an `about:srcdoc` frame nested inside a Google SafeFrame. AdBlock already showed **Resume Ad Blocking** on Yahoo and was left as found.
- **Weather Underground homepage.** The Verizon iPhone 17 Pro creative opened Verizon. Chrome showed the ad inside a publisher ad frame. The specific click path and visual element still need inspection.
- Ad inventory rotates. Use the next visible display creative and verify the rendered artwork before clicking. Keep the source tab open because the click can open the advertiser in a new tab.

Inspect [capture registration](../src/capture.js), [click and pixel selection](../public/ad-click.js), and [background capture and asset loading](../public/background.js). Registration uses `allFrames`. The current SafeFrame branch checks the document’s HTTPS hostname. Origin-fallback injection for nested `about:srcdoc` frames and the creative’s click overlay are hypotheses to verify. Determine which frame owns the click and whether a video, canvas, image, or click overlay is under the pointer before changing the detector. Keep ad recognition scoped to verified ad contexts and preserve eBay item exclusion.

## Verification for the fix

1. Reproduce the frame and overlay in the [capture QA suite](../qa/ad-capture/HANDOFF.md), then run `npm test`, `npm run build`, and `bash qa/ad-capture/run.sh full`.
2. Reload WaitGoogle at `chrome://extensions`. Re-enable the existing all-sites capture registration if the panel shows it is needed after unpacked reload. Reload the publisher tab so it receives the updated script.
3. Left-click the visible creative and compare the panel preview to the pixels clicked. Record local OCR and Nano or fallback status, extracted lines, roles, locations and product types where available.
4. Record Network on the panel before clicking. Distinguish a creative asset download from Firebase traffic. Check that inference starts locally and Cloud Gemini receives only reviewed text after explicit approval.
5. Verify one answerable question against the visible ad and one abstention for an unavailable detail. Keep the live test distinct from saved-creative replays and the fictional sample. Record results in [PROJECT_CONTEXT.md](../PROJECT_CONTEXT.md).

The [Devpost draft](../SUBMISSION.md) already describes the text-first design. Update verification claims only after the corresponding checks pass.
