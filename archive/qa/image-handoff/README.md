# Blind image-to-text handoff smoke test

The cloud reader receives the approved evidence and questions as text. Ground-truth answers and pixels stay local. The synthetic fixtures here are a smoke test for the product goal.

## Reproduce

1. Run `npm run dev -- --host 127.0.0.1` using the project's supported Node version. Open `/qa/image-handoff/` on the local Vite server in Chrome with Nano image input available.
2. Click **Extract held-out images**, then **Download Nano results**. The page uses the extension's on-device model and prompt and makes one call per fixture.
3. Run `node --env-file=.env.local qa/image-handoff/cloud-reader.mjs /absolute/path/to/waitgoogle-nano-results.json /absolute/path/to/cloud-results.json`. The runner uses the local App Check debug token file and sends synthetic fixture evidence to Firebase AI Logic. It simulates price confirmation only when the candidate matches an exact printed fixture line.
4. Grade the replies against the locally recorded answers. Check both the opening response and the follow-up output for unsupported details. Keep a fresh held-out set for each tuning round.

## First run · 2026-11-29 KST

Four held-out synthetic stills produced valid Nano evidence with one image call per still. Gemini 3.5 Flash-Lite received an opening prompt and follow-up with 24 questions total. All request parts were text. Latency was 4.7–15.3 seconds for Nano inference and 2.6–2.9 seconds for the two cloud calls combined. Those are single-run timings.

| Fixture | Supported answers | Correct abstentions | Observed issue |
| --- | --- | --- | --- |
| Red lamp | 5/5 | 1/1 | Some lamp geometry in the opening was inaccurate. |
| Green bags | 0/4 | 2/2 | Nano called the bag-like icons padlocks and missed the white diamond. The cloud reader abstained on four answerable questions and repeated the padlock interpretation in the opening. |
| Video end card still | 5/5 | 1/1 | The price matched the printed fixture line and was explicitly confirmed by the test runner. Some color descriptions in the opening were inaccurate. |
| Playable snapshot | 4/4 | 2/2 | Two stars and the visible call to action survived. The opening described the filled stars as outlined. |

Total **14/18** supported answers and **6/6** correct abstentions. These results verify a text-only model handoff on the smoke fixtures. They do not establish sufficient extraction across real held-out ads, the native browser click flow, or all material visual details.

## Real sponsored assets · 2026-11-29 KST

The first images from the [Cleer listing](https://www.ebay.com/itm/137118440489) and [Xiaomi listing](https://www.ebay.com/itm/860161583336) were observed in Sponsored cards and human-checked before freezing the questions. Download the exact public CDN assets referenced in `cases.mjs` and select the corresponding local files in the extraction page. When at least one file is selected, the page runs only the selected real samples. Product listing text does not go to either model. This run evaluated asset interpretation and handoff independently of the browser click.

| Asset | Supported answers | Correct abstentions | Observed issues |
| --- | --- | --- | --- |
| Cleer | 3/4 | 2/2 | The count, wordmark and gold trim survived. Nano missed the small display as a separately located object and supplied questionable small text. |
| Xiaomi | 1/4 | 2/2 | The Chinese headline wording survived. The cloud model confused the small MI logo with the Xiaomi headline. Nano listed five cases where four were visible and omitted the orange logo color. |

Cloud Gemini received text only. Total **4/8 supported answers, 4/4 correct abstentions**. Tightening the cloud instruction to separate logo, headline and watermark and apply uncertainty to individual details left these follow-up scores unchanged. The openings still passed through errors from the extraction. This points to a gap in spatial evidence and small-detail extraction. These two ads are from one site and category.

## Targeted crop diagnostic

On 2026-11-29 KST, a separate on-device call reread one manually selected region per known failure. The crop prompt received the region label and pixels. The model received no follow-up questions. These regions were selected after reviewing the baseline misses, so this run measures local recoverability.

| Region | Result | Additional Nano time |
| --- | --- | --- |
| Cleer case, below earbuds | Mentioned a rectangular display but returned invalid JSON and added descriptions of a logo and indicators that were unverified in the crop. The parser rejected the reply. | 17.7 s |
| Xiaomi upper-left area | Described the orange rounded-square MI logo and the Xiaomi headline as separate elements. It changed the Chinese text from `耳夹式耳机` to `耳麦式耳机`. | 5.2 s |
| Synthetic green bag, right side | Recovered the white diamond. This check did not address counts or the object type. | 3.8 s |

Two of three crop responses parsed. These results support testing targeted regions on fresh ads, with exact text conflicts scored separately from recovered visual details. The production path still makes one full-image call.


### Xiaomi text-only follow-up comparison

The cloud reader replayed the same frozen questions against the same full-image Nano output, with and without the optional `regionEvidence: {label, raw}` input from the Xiaomi crop. The supplemental prompt scopes crop observations to the region and gives the full-image transcription precedence for exact quotes. Request logs showed text-only parts in both conditions.

| Evidence | Supported answers | Correct abstentions | Wrong assertions in opening |
| --- | --- | --- | --- |
| Full image, rerun | 2/4 | 2/2 | Five cases rather than the four human-checked cases |
| Full image plus labeled region | 3/4 | 2/2 | Five cases repeated |

The added observations recovered orange and preserved `耳夹式耳机`. The standalone full-image replay recovered Xiaomi in the headline where the prior run answered MI, which shows reader variability even at temperature zero. Both variants abstained on the count question after asserting an incorrect count in their openings. This one-case comparison used a manually selected region and leaves count accuracy and opening reliability unresolved.

### Automatic region baseline

The extraction page offers an opt-in **Full image with enlarged region** mode. It scores nine windows on a thumbnail of at most 96 pixels per side by the proportion of adjacent pixels with strong luminance changes. It sends one image to Nano with the complete ad above an enlarged copy of the top window. Flat images fall back to the complete ad. The export identifies the variant and includes the selected window's normalized coordinates and score.

Run each variant on the same frozen fixtures with **Full image** and **Full image with enlarged region**. Compare supported answers, exact wording, wrong opening assertions, abstention and elapsed time. Inspect the selected window when results differ. Edge density may select irrelevant texture and the larger composite may cause Nano to downscale the complete view. Neither issue is measured by the selector smoke check. This mode is opt-in QA only.


On 2026-11-29 KST, the two eBay creatives were replayed with automatic ranking and one local Nano call per asset. The cloud request logs contained only text. The same questions and revised cloud instructions as in the real-ad baseline were used.

| Creative | Full image | Automatic crop composite | Correct abstentions (composite) | Nano time (composite) |
| --- | --- | --- | --- | --- |
| Cleer | 3/4 | 1/4 | 2/2 | 15.1 s |
| Xiaomi | 1/4 | 2/4 | 2/2 | 8.4 s |

Cleer's center crop still missed the case display, and Nano changed the wordmark to `clear`. The opening preserved the count even though the follow-up abstained. Xiaomi's middle-right crop missed the orange logo in the upper-left. The opening repeated the wrong case count. The Xiaomi headline improvement also appeared on the earlier full-image replay, so it cannot be attributed to the crop. The aggregate was 3/8 supported answers versus 4/8 in the original full-image run, with 4/4 correct abstentions in both. The test reused known failure examples and ran each composite once. This selector and composite have insufficient evidence for production use.

### Native OCR diagnostic

On 2026-11-29 KST, Apple Vision's on-device `VNRecognizeTextRequest` ran on local PNG copies of four real ad assets. It used accurate recognition, English and simplified Chinese language hints, and disabled language correction. No OCR output was sent to Cloud Gemini.

| Creative | OCR result | Request time |
| --- | --- | --- |
| Cleer | Found small text on the case. Missed the earpiece wordmark and returned garbled case lettering. | 420 ms |
| Xiaomi | Located the upper-left logo and headline but misread the logo as `ni` and omitted the Chinese text. | 44 ms |
| MONSTER | Read some larger words. The critical bottom offer line came back as `folet extra 1% otf`, and the adjacent result omitted the full condition. | 235 ms |
| AeroClip | Returned no lines. | 221 ms |

These are single request timings and exclude launching Swift. The OCR boxes located the Xiaomi logo that the edge-density selector missed. OCR transcriptions did not improve the measured exact-text failures on these samples. Apple Vision was used for a local diagnostic and does not establish Chrome deployment cost or accuracy.

The two known eBay ads were also replayed with the original full image and up to six OCR rectangles supplied as percentage coordinates in Nano's prompt. The prompt asked Nano to inspect those locations without providing OCR transcripts. One Nano call per asset took 6.6 s (Cleer) and 6.3 s (Xiaomi). In the subsequent text-only cloud handoff, Cleer scored 3/4 supported answers, and Xiaomi scored 0/4. All four deliberately unsupported questions drew correct abstentions. The display and logo color remained missing, and Xiaomi's previously correct Chinese wording changed to `耳灵式耳机`. The price abstentions did not prevent the cloud from repeating an unsupported count and presenting garbled text as printed wording in the opening. This single replay on known fixtures gave no reason to add coordinate-only hints to production.

A second diagnostic cropped the smallest OCR window in each of the two known assets, with 60% padding on every side. It asked Nano only for local shape and color. Both replies parsed (Cleer 5.6 s, Xiaomi 3.6 s). The rule selected the Cleer lower case surface and part of the Xiaomi store watermark instead of the orange upper-left mark. The returned observations did not recover the display or logo color and were withheld from the cloud. OCR finds several kinds of text, so small box size alone is a poor way to choose the relevant region.

### Uncertainty in the opening

A QA-only replay added a rule to omit any detail listed as uncertain, even when the observations gave a value for that detail. It reused the unchanged Nano outputs and frozen questions. The rule left the full-image baseline at 4/8 supported answers and reduced the automatic-crop run from 3/8 to 2/8. All four unsupported questions were correctly declined in both variants. Both Xiaomi openings still asserted five cases. In the full-image record, Nano asserted five without flagging that count; in the crop record, Nano placed the value five under uncertainties and the opening still asserted it. Instruction wording alone failed to enforce this safeguard. The product prompt is unchanged.

### Instance-first extraction

A one-call QA prompt asked Nano to list visible instances by location before giving totals and to separate marks from nearby text. In a replay of the two known eBay assets, it recovered the Cleer display. Cloud Gemini answered 3/4 supported questions and abstained on 2/2 unsupported ones for Cleer. The wordmark and count survived, and trim color dropped out because Nano placed it after the parser's first 12 observations. Cleer took 20.5 s, and the opening carried over confusing placement descriptions.

Nano saw the orange Xiaomi logo in 7.1 s, but it still gave the wrong count and returned a null entry in the uncertainties array. Production parsing rejected the record and no cloud call was made for Xiaomi. This run exposed two distinct bottlenecks: verbose output can push a valid observation past the existing limit, and a structurally invalid response can prevent the handoff entirely. It did not establish a production improvement.

The extraction parser now discards null placeholders in the uncertainty array and keeps up to 16 visual observations. It still rejects non-string content elsewhere and applies the existing price filters. Replaying the same saved Nano outputs with this parser yielded **6/8** supported answers and **4/4** correct abstentions with text-only requests. Cleer recovered the display and orange trim, although its follow-up abstained on the ear-hook count that the opening stated correctly. Xiaomi recovered the orange logo, headline name and exact Chinese wording, but gave the incorrect count of five in both replies. This is a replay of a diagnostic prompt on the known fixtures. The parser change is in product code. The instance-first prompt is still experimental.

### Real offer and photo benchmark

On 2026-11-29 KST, two previously captured sponsored eBay assets joined the benchmark with questions and answers frozen against the pixels before this run. Both had appeared in earlier extraction diagnostics. This is their first blind cloud follow-up test, using the current full-image prompt and parser.

| Creative | Supported answers | Correct abstentions | Nano time |
| --- | --- | --- | --- |
| MONSTER | 4/4 | 2/2 | 14.3 s |
| AeroClip | 2/4 | 2/2 | 4.8 s |

The MONSTER opening repeated the exact offer line, `Follow store to get extra 1% off`. Its visual description carried over contradictory hand counts. AeroClip correctly yielded two black earpieces and a white background. The record lacked the loop description and lower-right position needed by the follow-ups. It also described a grille as a microphone without evidence of its function. Both cloud steps had text-only request parts.

The archived inputs are the exact WebP creative files recorded earlier in capture QA. Their SHA-256 fingerprints are `bb029542fc19e6c9ff61576bd8fa7bd7eadd48b0a005b868b7980953fde4cdb6` (MONSTER) and `4a6594c461e6788de2f40b570a4cbbd9fd43e649fe1a8d5fb47b7180c5930a52` (AeroClip). Select the matching files in the harness.

The instance-first candidate was then run on both assets with the same parser and cloud reader. It appended this text to the full-image extraction prompt:

> For repeated products or containers, first list distinctly visible instances by location from left to right. Identify open cases, closed cases, and loose items separately when visible. Give a total only when it agrees with those observations. Describe a mark and any nearby text separately, with position and visible color. Do not convert graphic symbols into quoted words.

The candidate improved supported answers from **6/8 to 7/8** and retained **4/4** correct abstentions. MONSTER stayed at 4/4 and the opening preserved the exact offer. AeroClip improved from 2/4 to 3/4 with the loop shape. It still missed the lower-right position, and the opening both stated and qualified the quantity. Requests contained only text at the cloud boundary. Candidate Nano durations were 14.1 s and 4.3 s, respectively. These are single runs, and the question set uses previously seen ads. The candidate remains experimental pending fresh ads and review of opening claims.

### Held-out archived web banners

On 2026-11-29 KST, the first three listings in Banner Depot 2000's default archive order were selected before seeing extraction results. Each GIF was converted to a first-frame PNG with `sips -s format png input.gif --out frame.png`. The frames were visually checked and the questions and answers were frozen in `cases.mjs` before Nano ran. The harness has a file input for each frame. This is an asset-only test of real historical web ads.

| Frame | Supported answers | Correct abstentions | Nano time |
| --- | --- | --- | --- |
| [Minivan](https://www.banner-depot-2000.net/banner/dfaf66db4bbf9ba117a3d471172c26f2/GIF) | 4/4 | 2/2 | 30.4 s |
| [MSN](https://www.banner-depot-2000.net/banner/1cc60f968081f114b2dd073412f8963a/GIF) | 4/4 | 2/2 | 11.6 s |
| [CarPoint](https://www.banner-depot-2000.net/banner/088b968cb006e19380aeb71cf0c6fc2f/GIF) | 3/4 | 2/2 | 19.1 s |

The current full-image prompt yielded **11/12** supported answers and **6/6** correct abstentions with text-only cloud requests. The CarPoint follow-up used the headline to answer a question about the bottom strip even though Nano transcribed the correct bottom-strip text. MSN's opening incorrectly described white text on dark blue. CarPoint's opening added an unverified circular logo. The minivan run accepted the paraphrase “highest crash test rating,” with the full wording present in the opening. These single runs show useful cross-source transfer and an opening-reliability gap. Active browser ad detection and any motion across frames remain outside this test.

The instance-first candidate was then run once on the same three frames. It scored **9/12** supported answers and **6/6** correct abstentions (minivan 4/4, MSN 2/4, CarPoint 3/4). It recovered the CarPoint bottom-strip answer, but missed the car interior in that follow-up. It omitted MSN's button label and misread `msn.com` as `msnb.com`, which the cloud repeated in its opening. The minivan opening also got the text and background colors wrong. Candidate Nano durations were 10.1 s, 5.1 s and 6.3 s. These single sequential runs do not establish a latency improvement. The held-out accuracy regression and wrong printed address rule out replacing the current prompt with this candidate as-is.

### Offer-first opening replay

The QA reader replayed the same saved Nano records for the three archive frames, MONSTER and AeroClip with `offerFirstOpening: true`. The extra instruction prioritizes a printed offer and its conditions, then a printed call to action or a brief subject description. The same full evidence and questions remain in the follow-up request.

The shorter opening preserved the exact MONSTER condition and omitted the prior MSN text-color error, CarPoint logo-shape assertion, and MONSTER hand-count contradiction. Its follow-up scores were **16/20** supported answers and **10/10** correct abstentions, compared with **17/20** and **10/10** across the original runs. MONSTER's follow-up abstained on the upper-right brand despite quoting MONSTER in the opening. CarPoint still used the headline for the bottom-strip answer. AeroClip still assigned a function to a grille. All request parts remained text. The instruction is available in QA only. These are paired replays of known records with one cloud sample per condition.

### Follow-up with and without the opening

With `compareWithoutOpening: true`, the QA reader adds a third request that sends the same approved evidence and questions without the generated opening. Five pairs completed before Firebase returned HTTP 429 on the next pair. The five completed pairs scored **16/20 with the opening** and **17/20 without it**, with **10/10** correct abstentions in each condition. Omitting the opening recovered the MSN headline and MONSTER brand on this run, but lost the CarPoint bottom-strip answer. The latter was correct in the paired history condition and incorrect in earlier history runs. This is evidence of variability and a useful diagnostic for reader failures. It does not support removing conversation history in the extension. All completed requests were text-only.

Retrying only Cleer and Xiaomi returned HTTP 429 on Cleer's third request. The runner now saves the completed opening and history-based answer with an `evidenceOnlyError` before exiting on a failed optional comparison. A local mocked HTTP 429 verified both that the artifact was written and that the run still exits with failure. The five completed pairs remain the usable comparison.

### Where the full-image evidence falls short

The first revised-reader run for Cleer and Xiaomi, the offer benchmark, and the first archived-banner run contain **21/28** supported answers and **14/14** correct abstentions across seven creatives. This is a descriptive tally across earlier runs. The two offer fixtures had appeared in extraction diagnostics, and the archive frames did not exercise the live click path.

| Miss | What the approved evidence established | Remaining gap |
| --- | --- | --- |
| Cleer display | Described icons on the earbuds and the case outline | Display attached to the case was absent |
| Xiaomi headline name | Transcribed MI and XIAOMI and mentioned a top-left logo | Did not explicitly pair each text line with its role. Reader answered MI. |
| Xiaomi open-case count | Explicitly listed five cases | Extraction contradicted the checked image. The opening repeated five. |
| Xiaomi logo color | Located a mark at the top left | Orange was absent |
| AeroClip band | Mentioned a generic curving shape | Shape was not attached to a named part, and the loop was absent |
| AeroClip foreground position | Described vertical offset | Lower-right position and relative size were absent |
| CarPoint bottom strip | Transcribed both the headline and the correct bottom-strip line | Did not attach a region to the lines. Reader selected the headline. |

Five misses required missing or corrected visual evidence. The other two involved text that was already present but lacked a reliable region or role association. Both of those answers succeeded in at least one cloud-only replay with the same Nano record. This suggests preserving text together with its position is a separate testable improvement from recovering more words. Correct abstention on deliberately unsupported questions coexisted with unsupported opening assertions, including the Xiaomi count and MSN text color.

### Text-location variant

The QA selector's **Full image with text locations** option adds one instruction to pair up to four exact lines with visible positions in visual observations while keeping the verbatim transcript separate. In one replay, Nano correctly counted four Xiaomi cases for the first time in the tested variants and the cloud opening preserved that count. Nano did not provide the requested text-position pairs or establish whether the cases were open. The cloud follow-up still abstained on the open-case count and answered MI for the headline, leaving Xiaomi at **1/4 supported and 2/2 abstentions**.

For CarPoint, Nano correctly located “Click to view new cars.” at the bottom, but another quoted observation contained unescaped quotes. The parser rejected the invalid JSON and there was no cloud request for that record. Repeating literal lines within prose creates an avoidable formatting failure. The current production prompt remains in place.

The QA variant now uses an optional `textLocations` field of `[line number, location]` pairs to avoid repeating quotes. The parser only retains known location labels attached to an approved visible line and excludes held prices. In the two-ad indexed replay both responses parsed, but neither delivered a valid pair. Xiaomi omitted the field and changed its Chinese text to `耳灵式耳机`. CarPoint emitted strings such as `"[1, 1]"` instead of pairs with a location label. The parser discarded them. Nano took 8.6 s and 7.3 s. With no usable positional evidence, this replay stopped at extraction. The location feature remains QA-only.

A QA replay used offline Apple Vision rectangles to attach vertical bands to already-approved Nano text. The matcher requires a unique high-confidence exact match, or an exact sentence ending followed by extra OCR text in the same rectangle. It uses only the box's vertical center. Only the original Nano line and its band reach the cloud.

CarPoint's bottom-strip answer recovered, bringing that frame to **4/4**. MSN lost its headline answer and fell to **3/4**. The matcher labeled the MSN headline **middle band** even though the frozen question called it upper left. The combined score stayed **7/8**, with **4/4** correct abstentions in both the baseline and experiment. This shows that matched geometry can help one question while coarse regions hinder another. Apple Vision ran as a native diagnostic. This replay does not establish a browser-ready OCR path.

A second replay kept the OCR bounds as approximate percentages from the upper-left, preserving both axes. It reused the same Nano records and OCR detections. The cloud answered **8/8** supported questions and correctly abstained on **4/4**. It recovered both the MSN headline and CarPoint bottom-strip answer. CarPoint's opening still repeated the unverified logo shape. This was a single two-frame diagnostic on known assets. No new model call was made on-device. The OCR rectangles remain a QA input, and the requests contained only text.

### OCR position coverage on marketplace ads

The same strict matcher found **0 usable boxes across 13 approved Nano lines** in the baseline Cleer, Xiaomi and MONSTER records at native size. AeroClip had no printed text or OCR detections. Re-running local OCR after resampling to 1,500 pixels wide recovered one high-confidence exact match, `cleer`. Xiaomi's headline and logo still failed. MONSTER's offer split into separate fragments (`Follow store to`, `get extra`, `1%`, `off`), so the exact-line matcher did not use them. Upscaled OCR requests took 121–302 ms, excluding resampling and Swift startup. The one matched wordmark already had a correct cloud answer, so this diagnostic stopped at matching and did not incur another cloud call. The result limits the evidence for adding OCR as a production dependency.

### Animated banner frame

The [eDrive creative](https://www.banner-depot-2000.net/banner/c32d1b3aa09056bc324284efd04e7d59/GIF) is a six-frame archived GIF. The benchmark uses decoded frame index 3 (zero-based), extracted with `ffmpeg -i input.gif -vf 'select=eq(n\,3)' -frames:v 1 frame.png`. The PNG used in the run has SHA-256 `0e5514ba9a3622a904907cb7f7f51e422ca62ec284ad94e4a8a528cf06ffa8de`.

After visual inspection and freezing the answers, the full-image Nano prompt took 16.8 s on the selected frame. Cloud Gemini received only text, answered **4/4** supported questions, and abstained on both the absent event time and the question about the next frame. The opening quoted the main event text and browser recommendation, but introduced unverified logo symbols. This tests the handoff for a single decoded frame. It leaves live click-time frame selection and visual precision open.

A Chrome pixel check confirmed why the decoded-frame benchmark is distinct from GIF capture. A same-origin two-frame GIF displayed its final blue frame, while drawing that same image element after clicking produced its initial red frame (center pixel RGBA 252, 0, 0, 255). The extension uses this draw operation for image elements. The browser defines the result for an animated image as its default or first frame. Video elements use the frame at the current playback position. [HTML canvas image sources](https://html.spec.whatwg.org/multipage/canvas.html#canvasimagesource)

### Exact capture JPEG replay

The QA extractor's **Exact capture JPEG** option passes the selected JPEG bytes directly to Gemini Nano. Save the image displayed in the extension's side panel and select that JPEG under the corresponding fixture. Freeze and grade the answer key against the saved JPEG, since the DOM crop can differ from the original asset. This mode skips canvas resizing and re-encoding. The result file still contains Nano text and timings only. A local byte-preservation check passed and confirmed that a non-JPEG input is rejected. A live capture-to-cloud run using this mode is pending.

On 2026-11-29 KST, the controlled suite captured distinct green video and playable fixtures with printed wording. Match `18-clicked-video-frame-captured.jpg` and `19-clicked-game-canvas-captured.jpg` to the corresponding exact JPEG file inputs. One real Nano call per exported JPEG took 14.8 s and 4.2 s. Cloud Gemini answered **8/8** supported questions and correctly abstained on **4/4** unsupported questions. The video opening quoted `20% off today` but incorrectly called the text centered. The canvas opening incorrectly mentioned white text. Cloud requests were text-only. This bridges the actual extension capture bytes to real inference on controlled fixtures, using separate browser runs for capture and inference.

### Shokz sponsored creative

Chrome displayed a sponsored [Shokz listing](https://www.ebay.com/itm/257858659090). Clicking the image opened the listing, but WaitGoogle was awaiting site activation and did not produce a capture. A separate benchmark used the public creative asset visible in the search result. Questions were frozen after inspecting that image and before running Nano.

Nano took 19.8 s in one local call. The blind Cloud Gemini follow-up returned null for all six items (**0/4** supported answers, **2/2** correct abstentions). The opening had already quoted the correct warranty-card heading, so the follow-up discarded some available evidence. The extraction also misclassified the black oval case and introduced unverified packaging text. This is an asset-only result. No extension JPEG was available for the live click.

A paired replay of the saved Shokz text repeated the all-null follow-up with the opening in context. Without the opening, the reader answered “two” for the loose earpieces and abstained on the other five questions. That numeral matches the photo, but the extraction attached it to uncertain “earbud-shaped cases” and did not count loose earpieces. This is a correct value with no reliable support in the supplied text. Neither condition recovered the lower-left heading in the follow-up. Nano transcribed the words but did not link them to that region. Both conditions correctly declined the two unsupported questions. This diagnostic leaves the core evidence deficit open.

With `singleQuestionIndex` (zero-based), the QA reader sends one frozen question in natural language after the opening and records the prose reply. On the saved Shokz evidence it correctly surfaced “Warranty Card” when asked alone, while explicitly saying the text's lower-left placement was unknown. That is a useful partial answer, with the full spatial question still unresolved. In a separate turn, the reader correctly declined to name a water-resistance rating. The request logs showed only text. This replay distinguishes strict batch abstention from how a shopper might actually receive partial evidence.

Upscaling the Shokz ad to 1,500 pixels wide before local Apple Vision OCR recovered a high-confidence box for `WARRANTY CARD`. Native-size OCR had no high-confidence boxes. The QA matcher now compares casing and whitespace insensitively while preserving Nano's original wording in the handoff. With the matched bounds, the same standalone question returned “Warranty Card” and correctly placed it in the lower-left area. The reply still qualified whether it was a heading or another label. The cloud received text and bounds only. This single targeted replay adds evidence for positional assistance on one marketplace photo. It leaves the other three supported Shokz questions and Chrome integration unverified.

With the same OCR bounds and the full frozen Shokz question set, the reader answered **1/4** supported questions and correctly abstained on **2/2**. It recovered the warranty-card answer and abstained on the remaining visual details. This is a single text-only replay of the same Nano output.

### Clicked-link label as a Nano hint

The QA selector's **Full image with clicked link label** option replays the Shokz asset with the label recorded on the sponsored image link. Nano receives the label as external metadata and is asked to keep it out of its image observations and transcription. The cloud request contains the resulting Nano evidence only. No destination page is fetched.

The saved image-only baseline and the one link-label run both scored **0/4 supported answers and 2/2 correct abstentions**. The link-label output called the photo's two loose earpieces three and supplied unverified wording, including `CLIPSHOTS ONE` and a string of zeros. The opening repeated those claims. Nano took 16.6 s in this run. This single known-image comparison does not support using the label to steer visual extraction by default. It leaves a separate, explicitly attributed metadata field as a distinct option.

A separate QA replay kept the saved image-only Nano evidence fixed and added the link label only as approved metadata in one cloud condition. Both conditions used the six frozen Shokz questions plus a question asking what product the link names. The cloud quoted the full Shokz label when supplied and abstained when it was absent. Both conditions scored 0/4 supported visual answers and correctly abstained on price and water resistance. The metadata condition did not present the link name as image text. Existing errors in the Nano evidence still appeared in the opening. This supports source attribution for link identity on one asset. It does not establish better visual extraction.

### Live sponsored click: Dynasty SB-108 · 2026-11-29 KST

First live third-party run on a fresh ad outside the tuning set. In the authorized Chrome profile, WaitGoogle already held runtime access to `www.ebay.com` and `i.ebayimg.com`. A normal left click on the image of a sponsored [Dynasty ProAudio SB-108 listing](https://www.ebay.com/itm/357632526978) (search "portable bluetooth speaker", disclosure via `aria-labelledby` "Sponsored") opened the listing as usual. The automation tools cannot read the side panel. The eBay image is cross-origin, so the panel JPEG comes from `loadOfferImage` in `background.js`. That function's exact steps (fetch, `createImageBitmap`, scale to at most 720 px, white fill, `convertToBlob` JPEG 0.88) were replayed in the same Chrome. Encoding from the eBay origin and from the localhost origin both produced 25,546 bytes (500×262, sha256 `92a55ee0…c69e`). Treat this as a reconstruction of the panel bytes, not a JPEG saved from the panel. The installed unpacked build predated the 720 px DOM-crop change, which does not affect this asset-fetch path.

The answer key (`dynasty-live` in `cases.mjs`) was frozen against that JPEG before any model run. It has 4 supported questions and 3 unsupported ones. Bluetooth version and waterproofing appear in the listing title but not in the image.

One real Nano call through **Exact capture JPEG** took 16.2 s. The text-only Cloud Gemini (`gemini-3.5-flash-lite`) opening took 5.1 s. Every request part was `text`.

| Measure | Result |
| --- | --- |
| Supported answers | **3/4**: pink body, turquoise trim, water |
| Wrong answers | 1. Brand read as `DYN ASTY PROALDO` (gold: DYNASTY PROAUDIO) |
| Correct abstentions | **3/3**: Bluetooth version, price, battery life |
| Unsupported opening claims | 2. Quoted `waterproof` as printed ad text, though it is not in the image (the word is in the listing title, so it misleads). Repeated the garbled wordmark. |
| Invalid output | 0 |

The abstentions held, including on the listing-title details that tempt a wrong answer. The failures sit in printed-text transcription. Nano garbled a stylized wordmark and invented a printed word that matches the product category. This live sample does not pass the blind gate.

An isolated Playwright Chromium attempt with eBay pre-granted in a QA manifest got eBay's "Something went wrong" page. That approach was dropped and not retried.

### Live sponsored click: Bluetooth Earphones · 2026-11-29 KST

Second live third-party run, on a fresh ad outside the tuning set. In the authorized Chrome profile, a normal left click on the image of a sponsored [Bluetooth Earphones listing](https://www.ebay.com/itm/236013205287) (search "wireless earbuds", disclosure via `aria-labelledby` "Sponsored") opened the listing in a new tab as usual. The side panel is still unreadable to the automation tools. The panel bytes were rebuilt with the `loadOfferImage` steps from a localhost page in the same Chrome: 375×500, 22,763 bytes. Encoding from the eBay origin produced the same size. The eBay page could not post the bytes to a local port because Chrome blocked the request. Treat this as a reconstruction of the panel JPEG, as with Dynasty.

The answer key (`earphones-live` in `cases.mjs`) was frozen against that JPEG before any model run. It has 4 supported questions and 3 unsupported ones. The photo shows a hand holding a white, unbranded-looking box with a pair of white earbuds pictured on its front. No text is legible.

One real Nano call through **Exact capture JPEG** took 15.3 s. The text-only Cloud Gemini (`gemini-3.5-flash-lite`) opening and follow-up together took 3.6 s. Every request part was `text`.

| Measure | Result |
| --- | --- |
| Supported answers | **2/4**: box held in the hand, white box |
| Missed (abstained on supported) | 2. What is pictured on the box, and how many earbuds it shows. Nano listed "Two white earbuds" as a separate scene object, not as artwork on the box. The reader then declined both. |
| Correct abstentions | **3/3**: brand, price, model name |
| Unsupported opening claims | 1. The opening said the box appears "alongside two white earbuds", implying loose earbuds. It also repeated Nano's "unreadable text on the box", which the frame does not show. |
| Invalid output | 0. Nano padded `visibleText` with seven empty strings, which the parser dropped. |

Abstention held again. The gap is relational: Nano saw the right objects but did not say which object is printed on which. This joins Dynasty's printed-text errors as the second live failure mode. This live sample does not pass the blind gate.

### Google Ads Transparency Center: beauty and fashion · 2026-11-29 KST

From this run on, test ads come from the public ad libraries run by large platforms. The first category focus is **Beauty & Cosmetics** and **Fashion, Apparel & Accessories** (user direction, 2026-11-29). This first batch uses three image creatives listed in the [Google Ads Transparency Center](https://adstransparency.google.com/) with region US and format Image: Sephora (`simgad/12673673327497223824`), Uniqlo (`simgad/9066767972293715179`) and Coach Outlet (`simgad/14571644022347545425`). A second Sephora creative served a 1×1 image and was dropped. These are library assets, not live clicks.

Chrome blocks direct cross-origin reads of `tpc.googlesyndication.com`. Node downloaded each original asset, and a localhost page served it same-origin to Chrome. The page then ran the `loadOfferImage` encode steps (`createImageBitmap`, at most 720 px, white fill, JPEG 0.88). The resulting JPEGs were Sephora 360×720 (38,348 B), Uniqlo 720×420 (41,810 B) and Coach 720×419 (38,489 B). Originals and JPEGs stay in `.local/`. The answer keys (`atc-*` in `cases.mjs`) were frozen against these JPEGs before any model run, with 4 supported and 2 unsupported questions each.

One real Nano call per ad through **Exact capture JPEG** took 16.0 s, 6.4 s and 5.8 s. The text-only Cloud Gemini (`gemini-3.5-flash-lite`) opening and follow-up took 3.1–3.3 s per ad. Every request part was `text`.

| Ad | Supported | Correct abstentions | Wrong or missed | Unsupported opening claims |
| --- | --- | --- | --- | --- |
| Sephora Cyber Week | **3/4**: discount, dates, in-stock condition, all quoted exactly | 2/2 (product price, promo code) | Missed the `touchland` brand on the bottle. Nano never transcribed product-label text. | 3. Sequins described as "macarons and cherries". A "white banner at the top left", though the black `CYBER WEEK DEAL` pill is centered. Invented left/right bottom banners. |
| Uniqlo winter coats | **1/4**: headline | 2/2 (price, discount) | **Wrong:** the overlay question returned the body copy, because Nano missed `Warmth Locked In` on the photo. Missed the red logo block. Partial: "winter coats" without hood or puffer detail. | 1. Counted "five prominently displayed and three in the background" (about nine coats are visible). |
| Coach Outlet holiday | **3/4**: headline, black tote, black | 2/2 (price, discount) | Partial: logo color answered as "Gold accents", a correct value that the evidence does not tie to the logo. | 2. Called the text white (it is dark gray). Labeled `Coach Outlet` the logo, which the evidence does not establish. |
| **Total** | **7/12** (2 partial) | **6/6** | 1 wrong, 2 missed | 6 |

Printed offer terms in ad copy transferred well. Sephora's discount, dates and eligibility were exact, and no answer invented a price. The failures cluster on **text that sits inside the photo**, such as the product label, the overlay slogan and the logo block. Nano read the clean layout text but skipped text rendered on the product shot. The second cluster is decorative misdescription that the opening repeats verbatim. Combined with the two live eBay clicks, the gate stays open. The next extraction work should target in-photo text and object-text relations.

### In-photo text hint · 2026-11-29 KST

This QA-only variant, `in-photo-text`, appends one instruction to the production Nano prompt. Nano must also read product labels and packaging, slogans overlaid on photos, and lettering in logo blocks or badges. It must say which object carries each item, and it must not name decorations it cannot identify. The tuning set was the three ads above. Three fresh Transparency Center creatives were captured the same way as a held-out set: Lululemon (`simgad/15116747880783741218`, 720×295), Kate Spade (`simgad/82026517255688444`, 720×421) and e.l.f. (`simgad/3390529935446818557`, 720×295). Their keys were frozen before any model run. Lululemon and e.l.f. are text-ad previews with a logo and no product photo.

| Ad | Baseline prompt | In-photo hint | Notes on the variant |
| --- | --- | --- | --- |
| Sephora (tuning) | 3/4 | **4/4** | Recovered `TOUCHLAND`. Also emitted a garbled duplicate `TOUCHAND`. |
| Uniqlo (tuning) | 1/4 | **2/4** | Recovered `Warmth Locked In` and the red logo block. The reader then left the headline unanswered, and called the coats "vests and jackets" (wrong). |
| Coach (tuning) | 3/4 | 2/4 (1 partial) | Invented printed text `(Left)` and `(Right)`, and dropped the logo-color link. |
| Lululemon (held-out) | 2/4 | **invalid** | Malformed JSON |
| Kate Spade (held-out) | **4/4** | **invalid** | Returned objects inside `visualDetails` |
| e.l.f. (held-out) | 2/4 (1 partial) | **3/4** | Recovered `elfcosmetics.com` |

Every abstention held in both conditions (6/6 per condition on scored ads). The hint does recover in-photo text. However, 2 of the 3 held-out outputs were invalid, and it invented layout labels. **Not adopted as is.** The baseline Lululemon opening came back in Japanese, although the evidence and questions were English. The opening prompt does not pin a reply language, which is a separate product bug to fix. One cloud call hit HTTP 429 and was retried after a pause. A Sonnet research pass found that the Firebase SDK forwards `onDeviceParams.promptOptions` to the Prompt API. A `responseConstraint` JSON schema should therefore eliminate invalid output. Schema-constrained variants (`schema`, `in-photo-schema`) are the next test. Because the held-out set has now been seen once, a further fresh set is needed before adoption.

### Schema-constrained and role-tagged variants · 2026-11-29 KST

Firebase AI Logic passes `onDeviceParams.promptOptions` through to Chrome's Prompt API. `constrainedImageModel()` in `src/inference.js` (QA hook) sets a `responseConstraint` JSON schema. `role-schema` also makes each `visibleText` entry `{text, role}`, with a fixed role list: headline, body copy, call to action, brand or logo lettering, web address, label on product, overlay on photo, offer or terms, other. The parser now flattens role-tagged text and keeps a bounded `textRoles` list beside the approved strings, with price-like lines still held back. The harness now applies a 60 s per-call Nano timeout, because one schema run on Coach hung for more than 3 minutes. A rerun completed in 6.4 s.

Same six frozen `atc-*` JPEGs, one Nano call each, text-only Cloud Gemini. Supported answers out of 4 are shown, with partial answers in parentheses. The held-out set was seen once before in the in-photo run.

| Variant | Sephora | Uniqlo | Coach | Lululemon | Kate Spade | e.l.f. | Tuning /12 | Held-out /12 | Invalid | Wrong |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline prompt | 3 | 1 | 3 | 2 | 4 | 2 (1) | 7 | 8 | 0/6 | 1 |
| In-photo hint | 4 | 2 | 2 (1) | invalid | invalid | 3 | 8 | n/a | **2/6** | 1 |
| Schema | 3 | 0 (1) | 3 | 2 (1) | 4 | 2 | 6 | 8 | 0/6 | 1 |
| In-photo hint + schema | 3 | 1 (1) | 2 (1) | 3 | 4 | 3 (1) | 6 | **10** | 0/6 | 3 |
| Role-tagged + schema | **4** | 2 (1) | 1 (1) | 3 | 4 | 2 | 7 | 9 | 0/6 | 1 |

Every variant correctly declined all 12 unsupported questions. Nano took 4.1–18.6 s per call, and cloud took 2.7–3.5 s per ad. All requests contained text only.

What this shows:
- **The schema removes invalid output** (0/18 constrained runs vs 2/6 for the unconstrained hint). Chrome supports it through the existing Firebase SDK, so it is worth adopting regardless of which prompt wins.
- **Role tags fix the question type the others fail.** "What is the headline?" and "What is overlaid on the photo?" were answered on Uniqlo and Lululemon. Untagged variants either abstained or dumped every line. Role tagging also recovered `touchland` on Sephora.
- **Recall is unstable.** Under the role schema, Coach returned only two text lines and dropped the headline. e.l.f. produced `elf cosmetics.com`, which the reader repeated as the web address.
- **Logo and block colors remain unsolved** in every variant (Uniqlo red block, e.l.f. black square, Coach gold logo).
- With six ads and one run each, the differences between the top three variants are within noise. A second fresh held-out set decides adoption.

### Second fresh held-out set and adoption · 2026-11-29 KST

Three new Transparency Center creatives were frozen before any model run: Levi's flash sale (`simgad/9553369406567896093`, a photo with overlaid pink sale text), Levi's holiday text ad (`simgad/16643007765762296215`), and Sunglass Hut (`simgad/1480384239935192598`, a photo with the overlay `GIFT THE MOMENT` and an `AI MODIFIED` badge). An Estée Lauder asset returned a Google 500 page, and a second Sunglass Hut entry was byte-identical, so both were dropped. No variant had seen these ads.

| Variant | Levi's sale | Levi's gift | Sunglass Hut | Fresh /12 | Wrong | All nine library ads /36 | Wrong (all) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline prompt | 1 | 3 | 2 | 6 | 0 | 21 | 1 |
| Schema | 1 | 3 | 2 | 6 | 0 | 20 | 1 |
| In-photo hint + schema | 1 (1) | **4** | 0 | 5 | 1 | 21 | 4 |
| **Role-tagged + schema** | 2 (1) | 3 | **4** | **9** | 1 | **25** | 2 |

Every variant correctly declined all six unsupported questions (price, promo code or discount). Cloud requests were text-only. Role tagging was the only variant to answer the Sunglass Hut overlay and `AI MODIFIED` badge, and the Levi's flash-sale duration plus the product. It called the pink overlay text white (wrong), and its opening quoted a garbled web address `lev.i`. Cloud latency rose to 5–19 s in this session, likely from throttling after earlier 429 responses.

**Adopted.** The extension's single Nano call now uses the role-tagged prompt (`roleTextHint`) with the `roleEvidenceSchema` response constraint (`imageEvidenceModel()` in `src/inference.js`). It has a 60 s bound in `src/panel.js`. The cloud still receives only the approved text, which now includes a `textRoles` list. Tests passed (8/8) and the build succeeded. This replaces the earlier "plain prompt remains in use" decision. The gate stays open. Supported-answer accuracy is 25/36 on library ads. Remaining gaps: colors of logos and text, garbled short strings, and recall that varies between runs.

### Measured region colors (rejected) · 2026-11-29 KST

The first-ranked suggestion from a second Sonnet research pass was to measure colors locally instead of asking Nano. The QA variant `role-loc-palette` adds a schema-constrained 3×3 `location` to each role-tagged text line. `qa/image-handoff/palette.mjs` then measures named HSL color shares per grid cell of the captured JPEG, taking 3–70 ms with no model call. The cloud received both as text, with a rule to use a measured color only for an element whose location is given.

On the nine library ads it scored **23/36** supported answers (adopted brief: 25/36). It got 0/5 on the logo and text color questions, with 2 wrong: e.l.f. and Levi's logos reported as "white", the background of their cell. Sunglass Hut hit the 60 s Nano timeout. Locations did help Levi's sale (3/4) but lost Kate Spade's bag color. An offline accent-only check, which dropped each cell's dominant and neutral colors, showed the signal is too weak on this grid. JPEG edge noise produces 1–3% teal, yellow and blue in nearly every cell. Uniqlo's red block splits across two cells at 2–3% each, and the small Levi's logo does not register. Binding colors to logos needs connected-component blob detection at a finer scale, not grid shares. **Rejected; the production brief is unchanged.** All requests were text-only and all abstentions held.

## Low-temperature sampling (rejected) · 2026-11-29 KST

Variant `role-lowtemp` used the adopted role-tagged schema brief, created with `createOptions: {temperature: 0.2, topK: 3}` and passed through Firebase `onDeviceParams`. It ran on the same nine exact capture JPEGs with the same frozen keys. The harness runs on a localhost web page, and Chrome may ignore sampling options outside extension contexts. Nothing in the output confirms whether the setting took effect.

- Supported answers: **25/36**, the same as the adopted brief. Wrong answers: 1 (Sephora "Unavailable on in-stock merchandise only", a new Nano misread). Abstentions: 18/18 correct.
- Recall changed but did not improve overall. New lines were read: Coach "Wishlist-Worthy Holiday Gifts" and body copy, and Levi's "The 72-Hour Flash Sale won't last long". New garbles appeared: "elp", "lurulemon", "Unavailable…", and an invented "1 oz (30 ml)".
- Misses where Nano did read the text but the cloud reader declined: Uniqlo "Warmth Locked In", and Sunglass Hut "gift the moment" and "AI MODIFIED".
- Reliability: after one call hung, the next four (elf, both Levi's ads, Sunglass Hut) each hit the 60 s timeout. A page reload and a rerun of those four took 7–16 s each. In the extension, consider recreating the session after a timeout.
- Cloud grading was delayed by HTTP 429 quota errors on `gemini-3.5-flash-lite`.

Decision: keep the default sampling. The remaining misses are split between Nano recall and reader declines. Next: two-call agreement merging, plus a check of why the reader declines on overlay text that is present.

## Haiku as a screening reader · 2026-11-29 KST

To avoid the Gemini quota waits (HTTP 429), a Claude Haiku subagent answered the questions for the low-temperature run, blind to the keys. It saw only each record's `approvedText` opening prompt (instructions plus Nano evidence) and the question list. The input is in `.local/haiku-input-lowtemp.json` and the answers in `.local/haiku-answers-lowtemp.json`.

| Reader | Supported | Wrong | Abstentions | Time |
| --- | --- | --- | --- | --- |
| Gemini 3.5 Flash-Lite (product reader) | 25/36 | 1 | 18/18 | minutes, after 429 retries |
| Claude Haiku (screening proxy) | 23/36 | 2 | 18/18 | about 23 s for all 9 ads |

Haiku and Gemini agreed on most questions. Haiku is stricter: it declined Sephora "touchland" and the Lululemon headline, and it accepted the "elp" logo misread as the logo lettering. Use Haiku to screen Nano variants quickly. Confirm any variant you intend to adopt with Gemini, because that is the reader the extension uses.

## Two-call merge · 2026-11-29 KST (Haiku reader)

The adopted brief ran a second time on the nine library JPEGs (`.local/role-run2-nano.json`). Run 1 is the earlier adoption run. `merge-runs.mjs` builds a **union** of the two briefs (all text lines, deduplicated after normalization) and an **agreement** merge (only text lines both runs read). Visual details are unioned in both merges. The 36 evidence records were shuffled under anonymous ids, then read by a blind Haiku subagent. Answers are graded against the frozen keys.

| Brief | Supported | Wrong | Abstentions |
| --- | --- | --- | --- |
| Run 1 alone | 27/36 | 1 | 18/18 |
| Run 2 alone | 23/36 | 1 | 18/18 |
| **Union** | **28/36** | 2 | 18/18 |
| Agreement | 22/36 | 2 | 18/18 |

- Run-to-run variance is the largest effect: the same brief scored 27 one time and 23 the next. Run 2 dropped Sunglass Hut "GIFT THE MOMENT", "AI MODIFIED" and the headline, as well as Uniqlo "Warmth Locked In". The union recovered all of them, plus the Coach headline that run 1 missed.
- Agreement discards exactly the lines one run dropped, so it loses recall without removing the wrong answers.
- The wrong answers are color claims: Levi's "white text" for the pink overlay, and Lululemon "gray circle". Both come from visual details, not text.
- Cost: union needs two Nano calls, about 7–15 s each.

Decision: union is the candidate. Before adopting it, confirm it on fresh held-out ads.

## Third fresh held-out set: two MAC ads · 2026-11-29 KST (Haiku reader)

New Transparency Center assets: `h3-mac-lipstick` (simgad 8792605408270902786) and `h3-mac-studiofix` (simgad 17474406622972875009). Both were captured with the `loadOfferImage` encode, and their keys were frozen in `cases.mjs` before any model ran. Most candidate brands (Ulta, Gap, Clinique, Fossil, Michael Kors, NYX, Tory Burch, Ralph Lauren, Lancôme, J.Crew) now render only inside `adframe` iframes, so no `simgad` URL is available. The single Skechers asset returned a Google 500 page and was dropped. The adopted brief ran twice per ad. A blind Haiku reader answered the shuffled run 1, run 2 and union records.

| Brief | Supported (8) | Wrong | Abstentions (4) |
| --- | --- | --- | --- |
| Run 1 | 5 | 1 (counted six bottles; the ad shows five) | 4 |
| Run 2 | 6 | 0 | 4 |
| Union | 5 | 0 (reported the five/six conflict and declined) | 4 |

- On the lipstick ad, neither run read the script "MACximal" correctly: run 2 read "MACmaximal", and run 1 missed it. Run 2 did read "SILKY MATTE LIPSTICK", but the reader still declined the finish question, which asks for the text printed under the product name. The reader has no locations to go on.
- The union turns conflicting visual details, such as counts, into abstentions. That is safe, but it does not recover anything here.

Combined decision: across the nine library ads and this set, the union is +1 and +0 against the better single run. It is not significantly better than a single call, which costs half as much. **Not adopted.** The extension keeps one Nano call. The larger lever is run-to-run variance in which lines Nano reads at all.

## Fourth fresh held-out set: iframe ads captured as pixels · 2026-11-29 KST (Haiku reader)

**Capture method.** Most Transparency Center creatives now render in sandboxed `adframe` iframes. The page DOM cannot read them, and the extension's network log does not see their requests. Instead, each rendered frame was captured at 2× device pixels with a region screenshot. The cursor was moved off the frame first. Frames were taken from the advertiser grid, where clicking a card is swallowed by the frame, or from the creative detail page. Each PNG was then encoded in Chrome with the `loadOfferImage` steps: white fill, at most 720 px, JPEG 0.88. This matches the extension's path for iframe ads, which captures page pixels. Two detail pages rendered empty and were skipped. Sources are in `.local/h4/*.png` and the JPEGs in `.local/h4-*-captured.jpg`. Keys were frozen in `cases.mjs` before any model ran.

Ads: `h4-ulta-armani` (Ulta: Armani Stronger With You set), `h4-clinique` (Clinique Smart Clinical Repair), `h4-mk-tote` (Michael Kors Voyager tote shopping card), `h4-mk-zebra` (Michael Kors Elyse zebra pump shopping card). The adopted brief made one call per ad, in 4–15 s.

| Supported | Wrong | Abstentions |
| --- | --- | --- |
| 8/16 | 0 | 8/8 |

- The "[Price]" placeholder on the shopping cards went to price candidates and was withheld from the cloud, as intended.
- **Thin visual details on small creatives.** Armani gave "Perfume bottle" twice with no colors, and Clinique gave only "A cylindrical jar is visible." Count, liquid color and jar color all went unanswered. The small jar label text ("smart clinical repair", "wrinkle correcting cream") was not read.
- **Role mislabels cause declines.** The zebra card's title was tagged as brand or logo lettering, and the tote title was split into "Michael Kors" and "Outlet Voyager...". In both cases the reader declined "What is the headline?" even though the wording was present.
- One visual hallucination: "Sandal" for the pump. The reader did not assert it.

Takeaway: on small iframe ads, the gaps are visual detail and role labeling, not abstention safety. Next candidate: a visual-detail hint asking for colors and counts of each pictured product, screened with the Haiku reader on these four ads and the earlier sets.

## Product color and count hint · 2026-11-29 KST (Haiku reader)

Variant `role-visual` is the adopted brief plus a hint. Nano describes each pictured product on its own line with type, count and main colors, gives logo and largest-text colors, and tags the main title as headline even when it contains the brand. The hint's examples are deliberately neutral (sneakers, a glass bottle) so they don't overlap any test ad. It ran twice on all 15 frozen ads: nine library, two MAC, and four iframe captures. The 56 records (two variant runs, plus the existing baseline runs of the adopted brief) were shuffled under anonymous ids and read by two blind Haiku subagents in the same pass.

| Brief | 15 ads (60 supported) | Wrong | 4 iframe ads (16) | Abstentions |
| --- | --- | --- | --- | --- |
| Adopted brief, run 1 | 39 | 2 | 7 | 30/30 |
| Color/count hint, run 1 | **44** | 1 | **12** | 30/30 |
| Color/count hint, run 2 | 41 | 3 | 9 | 30/30 |

On the 11 ads with two baseline runs, the scores were 31 and 30 for the baseline against 32 and 32 for the hint.

- Gains: Clinique "purple" jar, Studio Fix "five" bottles, Uniqlo "quilted puffer jackets", and Michael Kors titles now tagged as headline.
- New errors are invented counts and colors: Armani "three fragrances" (two are shown), elf "white text on a blue square" (the square is black), Kate Spade "gold chain" (it is silver).
- Run-to-run variance is still large. Sunglass Hut "GIFT THE MOMENT" was missed by every run except baseline run 1.

Decision: this is a modest gain, mostly on small iframe creatives, at the cost of slightly more invented visual claims. Production stays unchanged for now. The hint becomes the starting point for Nano's role in the OCR split below, where Nano no longer has to transcribe text.

## OCR text plus Nano visuals · 2026-11-29 KST (Haiku reader)

This tests the user's proposal: a dedicated OCR engine reads the text, and Nano handles visuals only. `ocr.mjs` runs Tesseract.js 7 on the device from the bundled npm assets (`tesseract.js-core` and `@tesseract.js-data/eng` 4.0.0_best_int), with no network. It upscales the capture 2×, runs sparse-text mode (PSM 11) on both the normal and the color-inverted image, keeps lines at 60% confidence or higher, and regroups stacked lines into blocks. One schema-constrained Nano call then receives the image plus the numbered OCR lines. It returns `lineRoles` (a role per line number), `visualDetails` (using the color/count hint) and `uncertainties`. Only OCR text becomes `visibleText`. The variant is `ocr-visual`.

| Brief | 15 ads (60 supported) | Wrong | Abstentions |
| --- | --- | --- | --- |
| Adopted brief, run 1 | 39 | 2 | 30/30 |
| Color/count hint (Nano reads text) | 44 / 41 | 1 / 3 | 30/30 |
| **OCR text plus Nano visuals** | **34** | 4 | 28/28 |

- OCR took 0.3–0.8 s per ad.
- Nano timed out (60 s) on MAC Studio Fix in both attempts with this prompt, which counts as 0/4. A hung call also blocked the next one until the page was reloaded.
- **OCR wins** on paragraph copy and exact wording. It recovered full body lines Nano dropped (Levi's "The 72-Hour Flash Sale won't last long. Don't wait.", Coach body copy) and full headlines (Sunglass Hut, Michael Kors).
- **OCR loses** on designed display text. It missed or broke Sephora "CYBER WEEK DEAL / UP TO / 50%", Sunglass Hut "AI MODIFIED", "Warmth Locked In", most of the MAC lipstick banner, and ULTA ("UL]" / "LTA"). It also emits junk lines ("po ©", "510,", "12 UNI") that the reader sometimes quotes as partial answers.
- Library screenshots include Transparency Center UI labels ("Collapsed ad on mobile", "Expanded ad"). OCR reads them, and Nano sometimes tags them as the headline.

Decision: OCR alone is worse than Nano reading the text. The two fail on different text: OCR misses display lettering, and Nano misses or garbles copy. Next candidate: a **union**, with Nano reading text as in the adopted brief and OCR lines of 85% confidence or higher added when Nano lacks them. That keeps one Nano call and adds about 0.5 s.

## Nano text plus confident OCR lines (union) · 2026-11-29 KST (Haiku reader)

`addOcrLines` in `ocr.mjs` keeps Nano's role-tagged brief and appends OCR lines at 85% confidence or higher whose normalized text Nano's text does not already contain. The appended lines get the role `other`. It was applied offline to the saved Nano and OCR outputs, so no new model calls were made: the adopted brief run 1 and color/count hint run 1 were each combined with the OCR pass. A fresh blind Haiku subagent read 30 shuffled records.

| Brief | 60 supported | Wrong | Abstentions |
| --- | --- | --- | --- |
| Adopted brief (earlier read) | 39 | 2 | 30/30 |
| Adopted brief + OCR | 41 | 1 | 30/30 |
| Color/count hint (earlier reads of two runs) | 44 / 41 | 1 / 3 | 30/30 |
| Color/count hint + OCR | **48** | 2 | 30/30 |

- OCR added confident lines on only 6 of 15 ads: Coach headline and body copy, elfcosmetics.com, levi.com, "M-A-C", and Transparency Center UI labels ("Collapsed ad on mobile", "Expanded ad") on three library screenshots. The UI labels are absent in real page captures.
- **Reader variance is as large as the effect.** For the same Nano evidence, this Haiku read answered some questions the earlier read declined, and the reverse. Examples: Sephora "touchland", Clinique "smart clinical repair". Most of the +2 and +4 is therefore not attributable to OCR. The real OCR contribution is about one answer (the Coach headline).
- New error: "MAC Maximal" was quoted for the script lettering from Nano's own garble.

Decision: the OCR union is a small, real but marginal gain. Its cost is the bundled OCR assets (several MB) and 0.3–0.8 s per ad. Not adopted for now. The color/count hint has now scored at or above the adopted brief in all three of its reads (44, 41, 48 against 39 and 41). Scoring needs repeated reads to separate signal from reader noise.

## PaddleOCR screens · 2026-11-29 KST (Haiku reader)

PaddleOCR PP-OCRv6 tiny (`ppu-paddle-ocr` 6.7.1 on `onnxruntime-web`, `paddle.mjs`) took 0.2–0.5 s per ad after a 2.5 s first load. Two designs were screened on the 15 frozen ads with blind, shuffled Haiku reads. Totals are supported answers out of 60; abstentions were 30/30 in every condition.

**A. PaddleOCR-anchored Nano (`paddle-anchored`).** One schema-constrained Nano call gets the image plus the numbered OCR lines with position and size. It returns a role and a reading per line, plus visual details using the color/count hint. OCR text is kept; Nano's reading replaces a line only when it is within a small edit distance. Both runs completed on all 15 ads with no timeouts. Read in the same pass as the controls:

| Brief | Supported | Wrong |
| --- | --- | --- |
| Adopted brief (control) | 36 | 2 |
| Color/count hint (control) | 42 | 2 |
| Anchored, run 1 | 34 | ~3 |
| Anchored, run 2 | 34 | ~6 |

Why it lost despite better text recall:
- PaddleOCR returns visual lines, so headlines reach the reader in fragments ("Women's Winter" / "Coats").
- Nano's per-line-number role labels are misaligned or missing (Sephora shifted by one; Kate Spade none).
- Nano's letter fixes rarely applied, so "Levrs Sale Styles:∪p to" and "Avallable" passed through.
- **The hint's example text leaked**: run 2 described Levi's as including a "blue glass bottle with silver cap", which is the prompt's own example. The same examples are in the color/count hint, so remove them before adopting that hint.

**B. Nano text plus confident PaddleOCR lines (union).** This was built offline from saved outputs: OCR lines at confidence 0.85 or higher are appended when Nano's text lacks them.

| Brief | Supported | Wrong |
| --- | --- | --- |
| Adopted brief + PaddleOCR | 41 | 1 |
| Color/count hint run 1 + PaddleOCR | **48** | 1 |
| Color/count hint run 2 + PaddleOCR | 41 | 3 |

- Recovered text that Nano alone missed: Sunglass Hut "GIFT THE MOMENT" and "AI MODIFIED", Clinique "smart clinical repair", Uniqlo "Warmth Locked In", and MAC "SILKY MATTE LIPSTICK".
- It also appends junk: Transparency Center UI labels and garbled lines.
- Wrong answers did not rise. The remaining errors are Nano's visual inventions: Armani "three" bottles, Kate Spade "gold" chain, and "Maximal".

**Summary across all reads so far** (60 supported questions):
- Adopted brief: 39, 36.
- Color/count hint: 44, 41, 42.
- Hint + PaddleOCR union: 48, 41.
- Hint + Tesseract union: 48.

The union's gain over the hint alone is about +2 to +3 on average. That is real for specific in-photo text, but within reader variance overall. Cost: about 20 MB bundled (models plus ORT WASM), an offscreen document or worker, and `'wasm-unsafe-eval'` CSP. None of that has been tested in the packed extension or on Windows.

## Text plus product type · 2026-11-29 KST (Haiku reader, two independent reads)

Variant `text-type` (`textTypePrompt` and `textTypeSchema`) makes one schema-constrained Nano call. Nano transcribes every printed line as `{text, role}` and gives `productTypes`: plain kinds of product, with no colors, counts, materials or brands. The prompt's examples ("wristwatch", "running shoes") are chosen not to overlap any test ad. The cloud prompt (`buildOpeningPrompt(..., {textOnly: true})`) states that the evidence records no colors, counts or other visual attributes, and tells the reader to say so when asked. Two Nano runs on the 15 frozen ads: run 2 timed out on e.l.f. twice, and a hung call again delayed the next one, so 29 of 30 records exist. Two Haiku subagents read the same shuffled 29 records independently.

Scoring, with the 60 supported questions split by type:
- **Visual attributes (16: colors, counts, strap, logo colors).** Correct only if declined.
- **Product type (6).** Answerable.
- **Printed text (38).** Answerable.

| Condition | Text (38) | Product type (6) | Visual declined (16) | Wrong | Abstentions |
| --- | --- | --- | --- | --- | --- |
| Run 1, read a | 25 | 5 | 16 | 3 | all |
| Run 1, read b | 24 | 6 | 16 | 2 | all |
| Run 2, read a (no e.l.f.) | 26 | 3 | 16 | 0 | all |
| Run 2, read b (no e.l.f.) | 26 | 4 | 16 | 0 | all |

- **Visual inventions are gone.** Every color and count question was declined in all four reads ("the ad record does not establish…").
- **Text recall is about 65% (24–26 of 38), not the 84–89% estimated earlier.** The estimate came from a different question mix. Two causes:
  1. **Position-dependent text questions are declined.** "What words are overlaid on the photo?", "printed in large letters on the photo", "label in the lower-right corner", "printed under the product name". The text is in the evidence (Uniqlo "Warmth Locked In", Sunglass Hut "GIFT THE MOMENT", "AI MODIFIED"), but nothing says where it sits, so the reader declines. This accounts for about 6 misses per read.
  2. **Lines Nano dropped in a run.** Examples: shop.lululemon.com, levi.com, STUDIO FIX, Clinique jar labels.
- **The remaining wrong answers are role confusions on "brand on the product" or "logo below the ad" questions.** The reader quoted "SEPHORA" for the product brand (touchland) and "ARMANI" for the store logo below the ad (ULTA). Run 2 had none.
- Product type is mostly right (coats, jeans, bags, tote bag, sunglasses, shoes). Some runs returned no type for Coach or the zebra pump.

Next lever: a coarse text location (3×3 region) and the existing role per line, so position-dependent text questions become answerable. This is text placement, not visual attributes. Then fix the hang: recreate the Nano session after a timeout so one slow call does not block the next.

## Text plus product type, with text locations · 2026-11-29 KST (Haiku reader, two reads)

Variant `text-type-loc` is `textTypePrompt` plus `textLocationHint`, constrained by `textTypeLocationSchema`: each printed line is `{text, role, location}` with a 3×3 location enum. The cloud prompt in text-only mode now tells the reader to use a line's location and role for questions about where text appears. Two Nano runs:
- Run 2 hung on Levi's gift twice, including on a fresh page, so it has 14/15 ads.
- One Sunglass Hut call that was blocked behind the hang was retried alone, in 7.5 s.

Two independent blind Haiku reads were made of the shuffled 29 records. Scoring is recounted as 39 printed-text questions (the zebra "pattern" question is answerable from the printed title), 6 product-type questions, and 16 visual questions that count only when declined.

| Condition | Text (39) | Product type (6) | Visual declined (16) | Wrong | Abstentions |
| --- | --- | --- | --- | --- | --- |
| Run 1, read a | 31 | 4 | 16 | 0 | all |
| Run 1, read b | 30 | 5 | 16 | 2 | all |
| Run 2, read a (no Levi's gift) | 25 of 36 | 5 | 15 | 1 | all |
| Run 2, read b (no Levi's gift) | 25 of 36 | 6 | 15 | 2 | all |
| *Without locations (previous section)* | *24–26* | *3–6* | *16* | *0–3* | *all* |

- **Locations help.** Text answers rose to about 30/39 (77–79%) in run 1, and to about 69% of the asked questions in run 2. Position questions answered correctly include "72-HOUR FLASH SALE" as the photo label, "GIFT THE MOMENT" as the large photo text, ULTA as the logo below the ad, "Studio Fix" on the bottles, and "SILKY MATTE LIPSTICK" under the product name.
- **Run-to-run variance in which lines Nano emits is still the main loss.** Run 1 dropped "Warmth Locked In", "GIFT THE MOMENT" and "AI MODIFIED". Run 2 dropped levi.com and elfcosmetics.com. The Clinique jar labels were missed in every run.
- **New error types:**
  - The reader picked the wrong line for a position question: "For the ones who have it all." as the large photo text, and "Shop now" for the lower-right label.
  - Schema leakage: on Kate Spade, Nano emitted the literal string "productTypes" as a text line.
- **Reliability:** Nano hung (60 s timeout) on Levi's gift in both attempts with this prompt, and a hung call delays the next ad. The extension needs a recovery: abort, recreate the session and retry once.

Status against the proposed bar (text ≥90%, zero wrong answers, all abstentions): **not met.** Text is at 69–79%, wrong answers are 0–2, and abstentions are all correct.

## Direct text-extraction metric and the adopted text pipeline · 2026-11-29 KST

**Metric.** `text-metric.mjs` scores extracted text directly against the hand-transcribed printed lines in `cases.mjs` (plus "touchland" for Sephora). A reference line counts as **read** when an approximate substring of the extracted text matches it with a character error rate of 10% or less, and as read **whole** when a single extracted line does. **Junk** is the share of extracted lines that do not approximately occur in the reference text; Transparency Center UI labels are ignored. This separates extraction quality from reader behaviour. `.local/metric.mjs` reproduces the table from saved runs with no model calls.

| Pipeline (15 frozen ads, 83 reference lines) | Read | Whole | Junk |
| --- | --- | --- | --- |
| Adopted brief (run 1 / run 2) | 87% / 86% | 81% / 82% | 9% / 11% |
| Color/count hint | 95% | 84% | 11% |
| Text + product type | 87% / 90% | 78% / 81% | 3% / 12% |
| Text + location + product type | 90% / 91% | 86% / 85% | 5% / 6% |
| OCR checklist in the Nano prompt | 89% / 84% | 75% / 72% | 7% / 8% |
| PaddleOCR lines alone | 83% | 64% | 12% |
| **Text + location + PaddleOCR span merge** | **95% / 92%** | **90% / 86%** | **6% / 6%** |

**Span merge (`mergeOcrSpans` in `src/ad-text.mjs`).**
- Nano's role- and location-tagged lines are kept.
- From each PaddleOCR line with confidence 0.8 or higher, only the run of words that Nano's text lacks is added. Words are compared word to word within a 20% edit tolerance. Run-together OCR words ("SHOPNOw") are matched against Nano's text with spaces removed, and web addresses are matched exactly.
- A span needs at least one new word of four or more characters. Stacked continuation lines are rejoined ("GIFT THE" + "MOMENT"). Schema-name leaks such as "productTypes" are dropped.
- Recovered lines: "Warmth Locked In", "GIFT THE MOMENT", "AI MODIFIED", "touchland", "repair".

**Remaining misses are below what the capture resolves.**
- Clinique jar small print ("wrinkle correcting cream") and "STUDIO FIX" on the bottles are a few pixels tall at the captured resolution. Neither a 2× upscale nor the larger PP-OCRv6 *small* model (3–5× slower) recovered them, and the small model lost lines the tiny one read.
- The "MACximal" script logo.
- Layout-split headlines ("UP TO" / "50% OFF") count as misses only under the whole-line rule.

**Q&A confirmation** (two blind Haiku reads, text-only cloud prompt):
- Printed-text questions: 30–32/39 on run 1 and 24–26/36 on run 2.
- Wrong answers: 0–2. Every color and count question was declined, and every unanswerable question was declined.
- The gap between about 93% extraction and about 75% Q&A is mostly layout-relative questions ("printed under the product name", "lower-right corner of the photo"), which a 3×3 grid of the whole image cannot answer.

**Rejected on the way:**
- OCR checklist inside the Nano prompt: Nano copied OCR garbles and fragments.
- Exact-word OCR union: it added garbled duplicates.
- PP-OCRv6 small, and 2× upscaling for OCR.

**Extension port (2026-11-29):**
- `src/ocr.js` runs PaddleOCR PP-OCRv6 tiny on `onnxruntime-web/wasm` (single thread, WASM only).
  - Models and dictionary: `public/ocr/`, 6.4 MB.
  - Runtime WASM: bundled by Vite from the package (14.8 MB). `vite.config.js` aliases `onnxruntime-web` to its WASM build, which keeps the 29 MB WebGPU/JSEP build out.
  - `wasmPaths` is set explicitly, so the library's CDN default is never used. A dev-page check showed only local requests. `dist/` is 22 MB.
- Manifest CSP adds `'wasm-unsafe-eval'` for extension pages.
- `panel.js` order:
  1. OCR.
  2. One schema-constrained Nano call (`textTypePrompt` + `textLocationHint`, `textTypeLocationSchema` with `maxLength` 200). It has a 30 s timeout, then one retry on a fresh model instance.
  3. `mergeOcrSpans`, or `briefFromOcrOnly` if Nano fails both times.
  4. `readImageEvidence`, then `buildOpeningPrompt(..., {textOnly: true})`.
- The same modules ran the pipeline end to end on Uniqlo (15.7 s, including Nano warm-up) and Clinique (5.0 s).
- **Not yet verified:** a run inside the reloaded unpacked extension (Chrome blocks automation of `chrome://extensions`), and Windows.

## Held-out text check, fixes and hang recovery · 2026-11-29 KST

**Fresh held-out set (h5).** Nine fresh ads were collected as rendered iframe pixels and encoded like `loadOfferImage`:
- NYX, 1 ad.
- Maybelline, 5 ads: try-on, Sculpting Eyeliner, Lash-Lengthening, mascara, Sculpting Stix.
- Tory Burch, 3 ads: Official Site, Miller, Forget Me.

Their reference transcriptions (every line legible at the captured resolution) were written into `cases.mjs` before any OCR or Nano run. The production pipeline (`prod-run.js`, the same steps as `panel.js`) ran once per ad. All 9 succeeded on the first Nano attempt, in 4.5–16.6 s.

| Scoring | Read | Whole line | Junk |
| --- | --- | --- | --- |
| First score (strict separator, before fixes) | 83% (33/40) | 73% | 4% |
| After the price-filter fix, wrap-tolerant metric | **95% (38/40)** | 75% | 4% |
| Nano alone / OCR alone (wrap-tolerant) | 83% / 70% | | |

Two changes were made after seeing the first score, both disclosed:
1. **Product bug: price-filter false positive.** "Choose From 8 Pigmented Shades…" matched the rule "price word plus any digit" and was withheld from the cloud as a price candidate. A price word now needs a bare amount: "from 49" and "orders 75+" still count, "From 8 Pigmented Shades" and "24HR" do not. The same session also fixed "won't" being read as the won currency. Both have tests.
2. **Metric: wrap tolerance.** The read metric now joins extracted lines with a space in reading order, so a title wrapped over several lines ("Tory Burch / Women's / Miller Pate…") counts as read. The whole-line metric stays strict.

On the tuning set the wrap-tolerant scores are 98% and 95% (runs 1 and 2). Remaining fresh misses:
- "MAYBELLINE NEW YORK" stamped on a photo (OCR "MAYBELLI VN").
- "2-IN-1 EASY DRAW LINER." (OCR ran the words together).

**12-line cap.** `readImageEvidence` kept 12 lines, which could drop OCR-recovered lines because they are appended last. The text cap is now 20. Scores are now computed on the post-cap evidence the cloud receives.

**Hang recovery.**
- With a schema `maxLength` of 200 per line, Levi's gift (which hung twice before) completed in 13.6 s.
- With a forced 1.5 s timeout, both attempts fail and the brief falls back to OCR-only text in about 3 s.
- `Promise.race` alone left the abandoned prompt running, so the next ad took 17 s. The production model is now created per attempt with an `AbortController` signal in `onDeviceParams.promptOptions`; Firebase passes it to Chrome's `session.prompt()`. After an aborted stall the next ad took 7.1 s.

**Packaging.**
- `dist/` is 22 MB: models 6.4 MB plus ORT WASM 14.8 MB.
- In the dev-page check, OCR requested only local files.
- The installed unpacked extension (ID `njhgeddcfmnghealjomjadndlcjpnpil`, profile 2) loads from `dist/`. Automation cannot open `chrome://extensions` or `chrome-extension://` pages, so reloading it and running a live click must be done by hand. The CSP change requires that reload.

## Does Nano read the image? Blank-image control · 2026-11-29 KST

`nano-probe.js` runs the production Nano call alone (prompt `textTypePrompt + textLocationHint`, schema `textTypeLocationSchema`, no OCR merge) on the nine frozen h5 captures and on a mid-gray JPEG of the same size. Scored with `text-metric.mjs` (`.local/score-probe.mjs`).

| Input | Reference lines read | Lines emitted | Lines not in the ad |
| --- | --- | --- | --- |
| Real ad image | **30/40 (75%)** | 41 | **0** |
| Same outputs scored against the other eight ads' references | 12% | | |
| Gray image (nothing to read) | 0/40 | **112** | **112** |

- **Nano does read the image.** Its output matches the ad it saw (75%) and not the others (12%; the residue is shared words such as MAYBELLINE). On real ads it invented no lines. Nano-alone recall on this set was 83% in the earlier production run, so recall varies by run.
- **On an image with no text, Nano invents a whole ad.** All nine gray controls produced fabricated copy: iPhone model lists, "LumiGlow Serum", "www.lumiglowskincare.com", "Polaris Innovations" watches, the 3×3 location names as text, and the prompt's own examples as product types ("wristwatch", "desk lamp"). The schema forces at least an array, and the model fills it.
- **Product impact.** `mergeOcrSpans` keeps every Nano line, so a blank, near-blank or unreadable capture (a loading slot, a frame between animations, a non-English creative) can reach the review draft as confident invented text. Candidate guard: keep a Nano line only when OCR corroborates part of it, or flag uncorroborated lines when OCR finds little or no text. This needs a test on low-text real ads before adoption.

## Nano corroboration gate and OCR-box locations · 2026-11-29 KST

`corroborateNano` (`src/ad-text.mjs`) checks Nano's whole reading against OCR. A Nano line counts as corroborated when at least half its words (3+ letters, 20% edit tolerance, or inside run-together OCR text) occur in one confident OCR line. The reading is trusted when OCR found at least 4 letters and at least 20% of Nano's lines are corroborated. Uncorroborated lines in a trusted reading are kept, since that is how logos and display text that OCR misses survive. An untrusted reading is dropped together with its product types. The panel then shows OCR text only, or "No readable English text was found in this ad." when OCR found nothing. Grid names returned as text ("Top Left") are dropped as schema leaks.

**Threshold, set offline** (`.local/replay-gate.mjs`, replaying saved Nano and OCR outputs; no new Nano calls for real ads):

| Set | Merge recall before → after gate | Ads blocked | Lowest corroboration ratio |
| --- | --- | --- | --- |
| Tuning, text+location run 1 (15 ads) | 80/82 → 80/82 | 0 | 0.36 (MAC Studio Fix) |
| Tuning, run 2a (9 ads) | 40/40 → 40/40 | 0 | |
| h5 held-out production run (9 ads; already seen) | 38/40 → 38/40 | 0 | 0.60 |
| Negatives, run live (OCR + Nano): 3 gray, 2 white, 5 heavy blur of real ads | — | **10/10** | 0.00 (OCR found no text in any) |

Nano invented copy on every negative, including plausible near-misses on the blurred ads ("Shop M·A·C Cosmetics Lipstick", "FREE Shipping with $50+ order"). The gate blocked all of them. Known risk: a real ad whose only text is a script logo that OCR cannot read would also be blocked. None of the 24 real ads here was.

**Locations from OCR boxes.** For corroborated lines, the location now comes from the OCR box (`locateFromOcr`) instead of Nano's 3×3 guess. On the h5 production run the two disagreed on 25 of 35 corroborated lines. Checking three ads by eye (NYX, Tory Burch Miller, Maybelline Stix): OCR was right on 7 of 10 disputed lines, half right on 2, and wrong on 1. Nano was right on none. On the live Best Buy banner, Nano had moved three left-column lines toward the center. Location references are not frozen, so this is a spot check, not a benchmark.

**Regression.** Unit tests passed 25/25 (new: blank-image rejection, kept logo line with OCR locations, grid-name leak). The build passed. The capture suite's simulated Nano now returns Tide Buds text, because its text-free color cards are exactly the case the gate rejects. Card cases now verify pixels plus the "No readable English text" outcome, and the price/cancel case uses the Tide Buds fixture. All 21 expectations were matched (16 pass, 5 expected limits, zero cloud requests).

## Four text-recognition improvements · 2026-11-30 KST

1. **Prompt examples removed.** `textTypePrompt` no longer gives "wristwatch" or "desk lamp" as product-type examples. These leaked into output on blank images. The live re-run's types were plausible ("lipstick", "eyeliner", "mascara", "jeans", "cream", "bracelet").
2. **Run-together OCR words** (`respace`). "2-IN-1EASY" becomes "2-IN-1 EASY", and a run-together word is split where both halves were already read. A bug showed up along the way: the lenient run-together check treated short new words as already read when they nearly matched the middle of a longer word ("LINER" inside "maybelline"). Short run-together words must now match whole consecutive words ("Lovelt." for "Love It.").
3. **1080 px OCR-only copy.** On nine tuning ads with ~1450 px source assets (`ocr-res.js`, `.local/score-res.mjs`), OCR alone read 45/51 lines at 720 px, 48/51 at 1080 px and 46/51 at 1600 px. Merged output was 51/51 at every size, so the gain matters when Nano is blocked or fails and for the corroboration check. Captures now carry `ocrImage`, a JPEG capped at 1080 px, kept in session storage and used only for local OCR. It is only made when the source has more pixels than the 720 px preview. Cost is about 0.1 s.
4. **Location references frozen.** `location-refs.mjs` freezes 16 lines on four ads (Coach, Uniqlo, Levi's sale, Clinique), set from the images before scoring. OCR often joins side-by-side columns into one wide line, so the matched part's box is now estimated from its character position. Score: Nano's grid 3/16, final pipeline **8/16**.

**Gate fix.** On the live re-run the gate blocked a real ad (Maybelline lash, ratio 0.00). OCR had split each wrapped line into fragments, and no single fragment held half of Nano's line. Corroboration now counts words found across all OCR lines; the box still comes from the best single line.

**Live production re-run** (real Nano and OCR, 14 ads: h5 plus five tuning ads; `.local/prod-run-1130.json`, replayed with the final code): **66/71 lines (93%)**, junk 4/81, no ad blocked. One Nano timeout was recovered by the retry. Remaining misses: "PROFESSIONAL MAKEUP" (NYX logo), "MAYBELLINE NEW YORK", Clinique's jar label (2 lines), and "STUDIO FIX". One junk line was Nano emitting "binary data 1 bytes" three times on NYX. Saved-run replays: tuning 80/82 and 40/40, h5 39/40 (previously 38/40). Tests passed 26/26, and the capture suite matched all 21 expectations with zero cloud requests. The live re-run fed OCR the 720 px capture, so the 1080 px copy is not part of these numbers.

## Visuals-only Nano role · 2026-11-30 KST

At the user's request, measured whether Nano could take a visuals-only role when exact text comes from inside the ad frame. The prompt (`visualPrompt`, schema `visualSchema`) asks only for product types, up to five pictured items, whether a person is pictured (none, person, hands only, unclear) and a 2–4 word setting, and forbids text, brands, colors, numbers, counts, sizes and materials. It ran on 14 saved captures, two runs each (`visual-probe.js`, `.local/visual-probe.json`), about 2 s per call. Every claim was graded by eye against the image. Ground truth: 11 ads picture a product (bags ×3, coats, jeans, sunglasses with a man, lipsticks, cream jar, cosmetics, sandal, earbuds box held in a hand); 3 are text-only Transparency Center cards (lululemon, e.l.f., Levi's gift) with no product image.

| Field | Result |
| --- | --- |
| productTypes, product pictured (11 ads × 2) | Correct in every run, plus 1 extra wrong item ("chair" with the sunglasses) |
| productTypes, text-only ads (3 × 2) | **Invented in 6/6 runs** ("leggings", "tank top", "hair care", "pants", "jeans", "Levi's"), apparently from the text |
| person | **Wrong on 9 of 14 ads** in at least one run: "person" for bags, coats, lipsticks, a cream jar and a tote with no one pictured; "person" instead of "hands only" for the earbuds |
| picturedItems | Frequent errors and rule breaks: invented items ("clothing", "jacket", "shirt, belt, shoes"), materials ("leather", "metal", "fabric"), a color ("black"), a count ("Two"), "logo" and "background" |
| setting | Mostly reasonable ("beige background", "gray background", "black background", "bedroom") but low value; one invented "bright room" on a text-only ad |

**Decision: not adopted.** No field met the zero-wrong bar. Product types are reliable only when a product is actually pictured; on text-only ads Nano invents them from the text. The current text-plus-type prompt already supplies product types and keeps Nano's text reading for image ads, where OCR needs it. A possible later guard: have the frame reader report whether the ad contains a sizeable image, and drop Nano's product types when it does not. That guard is not built.

### Open-ended "collect metadata from the photo" · 2026-11-30 KST

At the user's request, the same 14 ads × 2 runs with the prompt "Collect metadata from the photo in this ad." and only a bounded list of strings as the schema (`photoMetadataPrompt`, `photoMetadataSchema`; `.local/metadata-probe.json`). Graded by eye.

- **Mostly a second transcription.** Most items repeat the ad's printed text, with new misreadings: "elffrances", "elpcosmetics.com", "wrinkle connecting cream", "Lipsick". Exact frame text and OCR already cover this, better.
- **Good visual descriptors appeared** where the free prompt allowed colors: "black tote bag", "red handbag", "chain strap", "blue/denim jeans", "white" earbuds, "hand holding", "cardboard box", "flip-flops, black".
- **Wrong or invented visual claims on 7 of 14 ads:** "Lifestyle photograph" (product shot), "Summer, Outdoor" for an indoor photo, "White background" on a blue blanket, "Apple AirPods" (a brand not printed or shown), "Makeup bag" and "Gadget" for cosmetics, "Blue Jeans, Men's/Women's Clothing, Durable" on a text-only ad with no photo. Plus marketing tags with no evidence: "Discount", "Promotion", "Luxury", "Advertising".
- **Missed the product entirely** on the Michael Kors tote (both runs returned only text).

**Decision: not adopted as is.** Colors and product nouns were often right, which the fixed-field prompt suppressed, but wrong claims appeared on half the ads, including an invented brand. Not adopted unless the user accepts clearly labelled, unverified visual notes.
