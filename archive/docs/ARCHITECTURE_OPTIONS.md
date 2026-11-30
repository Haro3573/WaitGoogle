# Ad-image description architecture options · 2026-11-29 KST

Goal: a correct, grounded text brief of a clicked ad image, built on the device. The cloud receives approved text only.

Constraints:
- Normal Chrome on Windows and macOS, with no flags and no OS-specific APIs (so no `TextDetector`).
- MV3: no remotely hosted code.
- One Gemini Nano call per ad.
- Small added size.

Research came from a Sonnet subagent and was cross-checked against this repo's QA results ([QA log](../qa/image-handoff/README.md)). Only three claims were source-verified by the researcher: Prompt API multi-image syntax, PP-OCRv5 file sizes, and the Florence-2 output format. Treat the rest as unverified until measured.

## Measured baseline (15 frozen ads, blind Haiku reader, out of 60 supported questions)

| Pipeline | Correct | Wrong | Abstentions |
| --- | --- | --- | --- |
| Adopted brief (Nano reads text) | 39 | 2 | 100% |
| Plus color/count hint | 41–48 | 1–3 | 100% |
| Tesseract text, Nano roles and visuals | 34 | 4 | 100% |
| Nano text plus confident Tesseract lines | 41 / 48 | 1–2 | 100% |

Failure modes:
1. Run-to-run variance in which lines Nano reads.
2. Missed or garbled display text: script logos, small labels.
3. Thin or invented colors and counts.
4. Wrong text roles.

## Ranked options

### 1. Scene-text OCR, plus one multi-image, OCR-anchored Nano call (recommended)

**Components**
- onnxruntime-web running PP-OCRv5 *mobile* detection and recognition, in an offscreen document or worker.
- The models ship in the extension package. This requires `'wasm-unsafe-eval'` in the `extension_pages` CSP.
- Nano receives the full ad plus 1–2 upscaled crops of the largest text regions, together with the OCR lines, boxes and relative heights as data.
- Nano labels roles, binds text to products and describes visuals. Only OCR text, plus Nano text that OCR confirms, becomes printed wording.

**Cost**
- About 20 MB of models plus about 10 MB of WASM.
- OCR takes an estimated 0.5–2 s on a laptop CPU. This is unmeasured.

**Failure modes addressed:** 1, 2 and 4. Roles can also be derived from box size and position (the largest box is the headline). Mode 3 is only addressed in part.

**Why it differs from our Tesseract result (34/60):** Tesseract failed on detection and binarization of large white-on-color text and text over photos. That is exactly what a DB-style scene-text detector is trained for. This repo has not verified this on ads.

**Risks**
- OCR junk on stylized logos. A confidence filter is needed.
- Whether Firebase AI Logic passes several image parts to Nano. Chrome's Prompt API documents multiple images per message.
- Nano's per-image token budget, since an overflow throws `QuotaExceededError`.
- The extension grows by about 30 MB.

### 2. Option 1, plus a COCO detector and foreground k-means colors

**Components**
- MediaPipe Object Detector (EfficientDet-Lite0, about 4–7 MB) supplies product boxes and crops.
- k-means in CIELAB on foreground pixels inside each box gives product colors as text.

**Failure modes addressed:** colors (mode 3). Counts stay weak, because COCO classes cover bottles and handbags but not lipsticks or palettes.

**Cost:** about 35–40 MB total.

**Note:** our 3×3 grid palette scored 0/5 on color questions. This differs because it uses boxes and masks the background, but it is unverified.

### 3. Florence-2-base-ft via transformers.js (WebGPU)

**Components:** `<OCR_WITH_REGION>`, `<OD>` and dense captions, merged with Nano.

**Cost:** an estimated 150–350 MB, and slow without WebGPU. WebGPU is not guaranteed on Windows machines.

**Verdict:** not shippable for the deadline. Use it only as a research fallback.

**Rejected:**
- SmolVLM and Moondream: no better than Nano on our failure modes, and they add a second generative model.
- Self-consistency with extra Nano calls: breaks the one-call rule, and two merged calls did not help in QA.

## Next checks before building option 1 (about 1 hour)

1. Send a Nano prompt with two images (the full ad plus an enlarged crop) through Firebase AI Logic `generateContent` parts. Confirm it is accepted and check latency.
2. Run PP-OCRv5 mobile on the three hardest ads in the QA harness: Sephora "CYBER WEEK DEAL", Sunglass Hut "AI MODIFIED", and the MAC lipstick banner. Compare with Tesseract.
3. If check 2 recovers the display text, build option 1 in the harness. Screen it on the 15 frozen ads with averaged Haiku reads, then verify on Windows.

## Sources

- https://developer.chrome.com/docs/ai/prompt-api (multiple images per prompt)
- https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_det_onnx
- https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_rec_onnx
- https://github.com/PT-Perkasa-Pilar-Utama/ppu-paddle-ocr (onnxruntime-web build)
- https://huggingface.co/onnx-community/Florence-2-base-ft

## Feasibility checks · 2026-11-29 KST

**Check 1: multi-image Nano through Firebase. Passed.** `constrainedImageModel(roleEvidenceSchema).generateContent()` was called with the text prompt plus two `inlineData` JPEG parts: the full Sunglass Hut capture and a 2× crop of its lower-right quarter. Firebase AI Logic accepted it on-device and returned schema-valid output in 23.3 s. That time includes session creation; a single-image call takes about 9 s. The output had all seven lines, including "GIFT THE MOMENT" (overlay on photo) and "AI MODIFIED". This shows the call is accepted. It does not yet show the crop improves accuracy, which needs the 15-ad screen.

**Check 2: PaddleOCR in the browser. Passed, and markedly better than Tesseract on display text.** The test used `ppu-paddle-ocr` 6.7.1 (`/web` build) on `onnxruntime-web`, with the default PP-OCRv6 *tiny* models (about 6 MB, multilingual). It ran on the main thread with WASM. The first call took 2.9 s, including model load; later calls took 0.27–0.32 s per ad.

| Ad | Tesseract (PSM 11, plus inverted pass) | PaddleOCR v6 tiny |
| --- | --- | --- |
| Sephora | missed CYBER WEEK DEAL, UP TO, 50% and SEPHORA; junk "po ©", "510," | CYBER WEEK DEAL · 50% UP TO · SELECT BEAUTY · 11/23-11/30 · SHOP NOW · touchiand · Avallable on In-stock merchandise only. · SEPHORA |
| Sunglass Hut | missed AI MODIFIED | SunglassHut · sunglasshut.com · For the ones who have it all. · full body copy · GIFT THE / MOMENT · Shop now · AI MODIFIED |
| MAC lipstick | only "Shop M-A:C Cosmetics® Lipstick" | OURICONIC UPSTICK: NOW MAXED OUT TO GIVE LIPS MORE · SILKY MATTE LIPSTICK · Shop M·A·C Cosmetics® Lipstick · Shop Best-Sellers. Free Shipping, Returns, And Samples. · Open |

- Remaining errors are character-level: "touchiand", "Avallable", "UPSTICK", and the script logo read as "A V Evimal". This is where the Nano cross-check and role labels still matter.
- Size: the tiny models are about 6 MB. The `onnxruntime-web` SIMD WASM is about 14 MB (`ort-wasm-simd-threaded.wasm`), so about 20 MB added to the package.
- In this probe the models were fetched from the package's default model host (GitHub or Hugging Face) and cached. **For the extension, the model files and WASM must be bundled locally.** MV3 forbids remote code, and the extension should make no network calls for OCR.
- Not yet verified: running inside the packed extension (offscreen document or worker, plus `'wasm-unsafe-eval'` CSP), and Windows.
