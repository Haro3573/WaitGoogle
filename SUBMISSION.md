# Ad'I Devpost draft

**Name:** Ad'I = *Ad's Image*, and it sounds like "AI". (Formerly WaitGoogle.)

## Elevator pitch

Ad engagement with AI. Click a Google ad and Ad'I turns it into a conversation: Gemini Nano reads the ad's picture on your device, and Gemini starts already knowing what caught your eye: the product, the offer and what the advertiser's page says about it. One click to ask, and nothing goes to Gemini until you approve.

## Inspiration

Display ads are built to be glanced at, not understood: "up to 40%", "No fees*", a deadline in small print, an animated banner that changes before you can read it. Once you click, the ad is gone and you are on the advertiser's page, which tells its own story. An assistant on that page starts from zero. We wanted the conversation to start from the ad that brought you there, and to do it without uploading every ad image to the cloud just to understand it.

## What it does

1. **Turn it on once:** "Read Google ads when I click them".
2. **Click a Google ad as usual.** Ad'I recognises the click from the navigation it starts (Google's click tracker or Google Ads auto-tagging such as `gclid` and `gad_source`) and reads the ad frame right after the click, even when the advertiser's tab is already in front:
   - the ad's **exact text**, each line labelled by its role (headline, body copy, offer or terms, brand, call to action);
   - the ad's **picture**: animated banners are rebuilt from all their visible layers as they looked at the click, and blank frames are rejected;
   - the **advertiser's site**: never a click tracker. When the link names only trackers (another ad server's), the site comes from the page the click lands on.

   Only ads bought through Google's ad platforms count; other networks' ads are left alone.
3. **A card pops up with the ad.** The toolbar popup opens by itself in that window with the ad's picture and text. **Gemini Nano reads the picture on the device** and adds one line, *what the picture shows*, in the background. Text-only ads skip this step.
4. **One click: Ask Gemini about this ad.** The button turns on once Nano is done. The side panel, styled like Gemini's own, opens and Cloud Gemini replies at once. Gemini starts with:
   - the ad's text and Nano's picture line (and, if you leave it ticked, the ad image);
   - **the advertiser page read through the ad:** Ad'I reads the page you landed on and keeps only its parts about the advertised product and offer (prices, discounts, dates, terms), leaving out the rest of the site.

   Gemini's instructions make the ad the focus: it says which facts come from the ad and which from the page, never invents prices or terms, and says when neither settles a question.
5. **Keep asking.** Follow-up questions stay about that ad, with the ad pinned at the top of the thread like an attached tab.
6. **You stay in control.** The approval card shows **exactly what Gemini will receive**, with switches to leave out the image or the page text. Opening the panel from the toolbar instead of the popup's button lets you review before anything is sent.

## How we built it

- **Chrome MV3 extension:** a service worker that follows ad clicks through `webNavigation` and reads the ad's cross-origin frames with `chrome.scripting`; an action popup; a side panel; and an offscreen document so Gemini Nano can read the picture right after the click, before any panel is open.
- **Firebase AI Logic, hybrid.**
  - **On the device:** Gemini Nano runs `ONLY_ON_DEVICE` with image input and a one-field JSON schema (`what_the_picture_shows`).
  - **In the cloud:** the conversation uses Cloud Gemini `ONLY_IN_CLOUD` with Ad'I's system instruction, protected by **App Check**.
- **Code around the models:**
  - Nano's answer is cleaned before it is shown or sent: junk tails, stray characters and placeholder sentences are removed, and a sentence cut off by the length limit is trimmed back to its last full stop.
  - The advertiser page is read in its own tab, checked to still be the same page, and filtered to the parts about the ad.
  - Click IDs and tracking tags are stripped from the page link.
  - Replies are rendered as text nodes, never HTML.
- **Low cloud cost by design:** the picture is understood on the device, so Gemini gets a sentence about it instead of needing the image to start; sending the image too is optional.

## Challenges

- **Reading the ad after the click.** Google's ad frames are nested and cross-origin, and the click usually opens a new tab, so screenshots are often impossible. Reading the frame from the click's navigation solved it.
- **Animated banners.** The largest single layer was often half-built ("There's a more" on white). Rebuilding the frame from every visible layer fixed it.
- **Trackers.** Some Google ads pass through other ad servers' click trackers; the advertiser now comes from where the click lands.
- **Prompting a small model.** Long prompts, labels and multi-field extraction made Nano worse. A one-line prompt with one descriptive field name worked best: naming the field `picture` made Nano invent image links, while `what_the_picture_shows` did not.
- **Hybrid configuration.** In a hybrid mode, Firebase AI Logic ignores cloud settings given at the top level; Gemini's instructions only took effect once they moved into `inCloudParams`. We found it from Chrome's extension error log during the final live test.
- **Pages Gemini cannot open.** Gemini's URL context tool could not read advertiser pages in our tests, so Ad'I reads the page itself and sends only the parts about the ad.

## Evaluation

- **Capture suite:** 25 scripted cases in a real Chromium with the extension loaded: Google ad slots, AdSense, parallel tracking, a saved real Google Ads frame, non-Google ads in Google slots, blank canvases, layered banners, third-party trackers, background Nano, the popup, the one-click send per window, and the page link. All pass, and no cloud request happens before approval.
- **Nano picture QA:** 26 picture-first ads from the AdImageNet dataset, run through the extension's own path with real Gemini Nano. It answered 25, named the main subject in all 25, and had at least one wrong detail in 8 (for example "holding" sunglasses that are worn, a misread brand). Once warm it took 2.5–4.7 s per ad (median 3.7 s). Results: [qa/nano-ad/picture/RESULTS.md](https://github.com/Haro3573/WaitGoogle/blob/public-release/qa/nano-ad/picture/RESULTS.md).
- **Live tests in Chrome** on real news and reference sites:
  - text ads captured exactly in about 1 s;
  - animated finance and home-electronics banners captured whole;
  - a click routed through a third-party ad server resolved to the advertiser's own site;
  - the popup opened by itself, and one-click Ask Gemini sent in the right window;
  - Gemini's first reply separated ad facts from page facts and invented no prices.
- **Final quality pass:** a live stress test and a separate code review found issues that were fixed before submission, including Gemini's ignored instructions, a two-window race, out-of-order captures and incomplete disclosure. Not yet tested live: three ads within ten seconds and offline behaviour after the last fixes.

[Project status and full log](https://github.com/Haro3573/WaitGoogle/blob/public-release/PROJECT_CONTEXT.md)

## What's next

- **Measure engagement:** how often people keep talking, and click through to the offer, with and without Ad'I's start.
- **Ad memory:** keep the ads you click, so Gemini can compare them later ("the headphone deal you clicked ends tonight").
- **Ad'I as a WebMCP tool for Gemini in Chrome:** a prototype tool, `adi_clicked_ad`, is in the code but switched off in this build. Google has announced WebMCP support in Gemini in Chrome (origin trial from Chrome 149); the tool's isolation needs redesigning first.
- **A hosted MCP connector** for the Gemini app's "Connect to an MCP server" setting.
- **Other ad networks:** the analysis works on any ad; detection currently covers Google's ad platforms.

## Demo

See [DEMO.md](https://github.com/Haro3573/WaitGoogle/blob/public-release/DEMO.md) for the 2:30 script: click an ad, the card pops up with Nano's picture line, one-click Ask Gemini, a follow-up, and "exactly what Gemini will receive".

## Built with

Chrome Extensions (Manifest V3: webNavigation, scripting, side panel, offscreen documents), Gemini Nano (Chrome's built-in AI), Firebase AI Logic (hybrid inference), Gemini API, Firebase App Check, JavaScript, Vite, Playwright.

## Try it

- **Code:** https://github.com/Haro3573/WaitGoogle
- **Extension ZIP:** https://github.com/Haro3573/WaitGoogle/releases/latest (unzip, then `chrome://extensions` → Developer mode → Load unpacked).
- **Gemini Nano** needs desktop Chrome with the on-device model available (Chrome's hardware and disk requirements apply). Without it, Ad'I still captures the ad and Gemini still answers; only the picture line is skipped.
- **Cloud Gemini** is protected by Firebase App Check. To use the prebuilt ZIP, judges can ask us for a debug token (enter it on Ad'I's Options page), or build from source with their own Firebase project (see the README).
- **No live Google ad handy?** Open Ad'I → **Open the sample ad** and click it; the whole flow works the same.
