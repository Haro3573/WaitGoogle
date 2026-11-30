# Ad'I

*Ad's Image*, and it sounds like "AI". (Formerly WaitGoogle.)

Ad'I is a Chrome extension that analyzes the Google ad you click. It reads the ad on your device (its exact text, its picture and the advertiser's site), Gemini Nano says what the picture shows, and after you approve exactly what will be sent, Cloud Gemini answers your questions about that ad.

For the current status, design decisions and test log, see [Project context](PROJECT_CONTEXT.md).

## Install

**Quickest:** download `adi-chrome.zip` from the [latest release](https://github.com/Haro3573/WaitGoogle/releases/latest), extract it, and choose **Load unpacked** in `chrome://extensions` with Developer mode on. The cloud conversation in that build needs an App Check debug token for its Firebase project; to use your own project, build from source:

Build from source with Node.js 24.12 or newer:

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and enter your Firebase web app configuration. In that Firebase project, enable Firebase AI Logic with the Gemini Developer API and App Check.
3. Run `npm run build`.
4. In `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and select `dist`.

Use desktop Chrome with [on-device Gemini Nano support](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started). In the side panel, choose **Set up local AI** to download the model if needed. For the cloud conversation, enter the App Check debug token on the extension's Options page.

## Use it

1. Click the Ad'I icon in the toolbar, then **Open Ad'I** to open the side panel. Choose **Read Google ads when I click them** and allow access. The button changes to **Reading Google ads you click**.
2. Click any Google ad as usual. The panel shows **The ad you clicked**:
   - the ad's picture (animated banners are rebuilt as they looked at the click);
   - its text lines with their roles, such as headline, offer or terms, and call to action;
   - **Gemini Nano · Picture:** what the picture shows, read on your device (skipped for text-only ads);
   - **Leads to** the advertiser's site.
   After a click, the toolbar icon shows a badge. Its popup is a compact card of the ad (picture, a few text lines, Gemini Nano's picture line, which is read in the background, and the advertiser site); **Ask Gemini about this ad** opens the side panel and sends the ad to Gemini straight away: that click is your approval (untick **Send the ad image too** in the panel first if you do not want the image sent).
3. Review it. Leave **Send the ad image too** ticked or not, then choose **Approve and start conversation**. Nothing is sent before this; **Cancel** sends nothing.
4. Ask follow-up questions under **Ask about the ad**. Gemini works only from the ad and says when the ad does not answer a question.

**Next step, prototype: WebMCP.** The switch is hidden in this build (remove `hidden` from its label in `index.html` to show it). Ticking **Let Gemini in Chrome ask about the ad I clicked** would register Ad'I as a read-only [WebMCP](https://github.com/webmachinelearning/webmcp) tool, `adi_clicked_ad`, on pages you open or reload. A browser agent that supports WebMCP can then ask for the ad you clicked, only in the tab you clicked it in or the tab it opened. WebMCP is behind a flag or origin trial in Chrome, and Gemini in Chrome support is announced but not yet available.

**The advertiser's page.** When the ad opened the advertiser's site, the message also carries a **Page:** link to the page you are on (Google Ads click IDs and tracking tags removed). Gemini reads that page itself with Firebase AI Logic's URL context tool, so it can compare the page with what the ad promised. Ad'I never reads the page on your device; only its address is sent, after you approve.

Only ads bought through Google's ad platforms are read (Google's click tracker or Google Ads auto-tagging on the click). Ads from other networks are left alone. Ad'I does not read the landing page on your device; it only notes its address.

## Try the sample

In the side panel, choose **Open the sample ad**, then click the fictional Tide Buds ad.

## Tests

- `npm test`: unit tests for the prompts and the ad text.
- `bash qa/ad-capture/run.sh`: the capture suite (20 cases in a real Chrome, Gemini Nano simulated).
- `qa/nano-ad/`: real Gemini Nano on 71 real ads; see [RESULTS.md](qa/nano-ad/RESULTS.md).

MIT license.
