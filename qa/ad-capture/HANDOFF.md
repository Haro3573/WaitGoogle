# WaitGoogle capture QA

Read [the current goal and scope](../../PROJECT_CONTEXT.md) first. This suite verifies captured pixels and the approval boundary. The blind text-only evaluation is described in the [research note](../../docs/IMAGE_EXTRACTION_RESEARCH.md).

## Run on the current worktree

```sh
git rev-parse --short HEAD
git status --short
node -p "require('./public/manifest.json').version"
bash qa/ad-capture/run.sh smoke
bash qa/ad-capture/run.sh full
```

The runner builds into a temporary directory, uses a disposable Chromium profile and loopback fixtures, grants the all-sites permission a shopper approves once, and simulates Gemini Nano. Record the printed artifact path and read its `results.json`. Expected full-run result (2026-11-30, ad click → landing page): **11 PASS, zero Firebase requests**. If setup fails, inspect `build.log`, `browser.log`, or `trace.log` before retrying. See the runner for `WG_CHROMIUM` and `WG_PLAYWRIGHT_CLI` overrides. [Playwright extensions](https://playwright.dev/docs/chrome-extensions)

| Cases | What to verify |
| --- | --- |
| 20, 20b, 20c | Clicking a Google ad's frame captures it: at the click (human speed), on return to the tab (instant click), and on two clicks in a row. |
| 20d | An HTML ad in a cross-origin Google frame: exact in-frame text with roles from the layout, the advertiser site from the click link, no AdChoices label. |
| 21–23 | An AdSense unit click, a non-Google ad ignored, the sample ad captured. |
| 30 | The ad's new tab is linked and read: schema.org product data and text, Nano page summary, draft with ad, page data and summary; nothing sent. |
| 31 | The sample ad opens the sample product page in the same tab; the draft compares the ad's claim with the page; Cancel sends nothing. |
| 32 | Nano page summary stalls twice: both calls aborted, the draft keeps the ad and the store's page data. |

## Live and on-device verification

Use authorized desktop Chrome for real Nano. On a visible sponsored image, record the site, ad disclosure, clicked image, selected preview, model output and any blocker. Current calibration samples are [eBay AeroClip](https://www.ebay.com/itm/335859407208) and [eBay MONSTER](https://www.ebay.com/itm/137955879490). Observe the [Walmart overlay layout](https://www.walmart.com/shop/savings/wirelessandaccessories?cat_id=3944_133251_1095191_1230478) when it renders. The [Google GPT demo](https://googleads.github.io/google-publisher-tag-samples/ad-sizes/js/demo.html) can help check responsive frame behavior. Demo placements and fixtures cannot stand in for a successful live capture.

For real Nano without a live site, start the fixture server and open the printed `primaryOrigin` with `/real-nano` appended. Click its image and inspect the prompt. Leave approval untouched for capture-only testing.

```sh
wg_fixture_dir=$(mktemp -d "${TMPDIR:-/tmp}/waitgoogle-real-nano.XXXXXX")
node qa/ad-capture/fixtures.mjs "$wg_fixture_dir/sites.json"
```

Report the app version, inputs, results, evidence paths and blockers. Distinguish pixel selection, real Nano interpretation, and the blind cloud handoff. Only the latter can verify the product goal.

On 2026-11-29 KST, the capture record distinguished DOM image-element stills from video frames. The panel and Nano evidence identify DOM image and fetched asset captures as stills. This prevents a browser-selected default GIF frame from being presented as a verified click-time video frame. The isolated capture suite matched all 19 expectations after this change (14 passes, five expected limits, zero Firebase requests).

The suite now saves the original side-panel JPEG alongside screenshot artifacts for the positive visual captures. Find the filename in the `exactJpeg` field in `results.json`. This exports the browser fixture's data URL without resizing or re-encoding. The 2026-11-29 KST verification passed all 19 expectations with zero Firebase calls. The fixture suite still uses simulated Nano.

On 2026-11-29 KST, DOM captures began preserving source resolution within the visible crop, up to the existing 720-pixel cap. A 64 × 64 CSS-pixel crop of a 288 × 96 asset produced a 96 × 96 JPEG of the correct blue region. The browser suite matched all 19 expectations and made zero Firebase requests. This verifies retained pixels and crop selection. The effect on Nano answer accuracy remains unmeasured.
