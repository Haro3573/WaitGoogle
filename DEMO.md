# Ad'I demo video script (about 2:30)

**Concept in one line:** Ad'I turns the Google ad you just clicked into a conversation. Gemini Nano reads the ad's picture on your device, and Gemini starts already knowing what caught your eye, without the cost of sending every image to the cloud.

## Before you record (10 minutes)

**The whole video uses the bundled Tide Buds sample ad.** It is fictional; the contest rules forbid showing third-party ads, logos or trademarks, so no live ads, advertiser pages or real publisher sites on screen.

1. **Quit Chrome fully (⌘Q) and reopen it**, so Gemini Nano runs at normal speed (about 3 s per ad).
2. Reload **Ad'I** at `chrome://extensions`.
3. Warm up Nano: toolbar icon → **Open Ad'I** → **Open the sample ad** → click the Tide Buds ad once. Close the extra tabs.
4. Close any tabs showing real sites; use a blank new tab as the starting point.
5. Set macOS to dark mode (the panel looks closest to Gemini's in dark).
6. Close Diagnostics in the panel, and close the side panel.
7. Screen recorder at 1080p, Chrome window large, notifications off (Do Not Disturb), bookmarks bar hidden.

## Shot list and narration

| Time | On screen | Say |
|---|---|---|
| 0:00–0:15 | Title card: "We click ads all the time." | "We click ads all the time. Then the ad is gone, and we're on a page that tells its own story. What did that ad actually promise, and is it for me?" |
| 0:15–0:25 | Title card or the Ad'I toolbar icon. | "This is Ad'I: Ad's Image, and it sounds like AI. It turns the ad you click into a conversation with Gemini." |
| 0:25–0:45 | Toolbar → **Open Ad'I** → **Open the sample ad**; click the Tide Buds ad. The product page opens and **Ad'I's card pops up by itself** with the ad's picture. | "Here's a sample ad bundled with Ad'I, a fictional product, built like a Google display ad. I click it as usual. Ad'I catches the click and reads the ad right here in Chrome: its picture, its exact text, and the real advertiser site. In everyday use it only reacts to ads bought through Google's ad platforms." |
| 0:45–1:00 | The card shows "Gemini Nano is reading the picture…", then the **Gemini Nano · Picture:** line appears and the button turns blue. | "Gemini Nano, running on my device, describes the picture. That costs nothing in the cloud, and the image never has to be uploaded to be understood." |
| 1:00–1:20 | Click **Ask Gemini about this ad**. The side panel opens; Gemini's first reply appears. | "One click, and Gemini starts already knowing what caught my eye: the product, the offer, and what the advertiser's page says about it. It tells me which facts come from the ad and which from the page, and it doesn't invent prices." |
| 1:20–1:35 | Scroll the reply; point at the ad card at the top ("The ad you clicked", "Read from the page: …"). | "The ad stays pinned at the top as context, like an attached tab in Gemini." |
| 1:35–1:55 | Type a follow-up, e.g. "Is there a catch?" or "When does this deal end?", press Enter. | "I can keep asking about this ad. When the ad and the page don't answer something, Gemini says so." |
| 1:55–2:10 | Click the sample ad again, then open the panel from the toolbar (not the popup button); expand **Exactly what Gemini will receive** and untick **Include the advertiser page's text**. | "Nothing goes to Gemini until I approve. I can see exactly what will be sent, and leave out the page or the image." |
| 2:10–2:25 | Briefly show Diagnostics with Nano's prompt and timing, or a simple architecture card: Chrome → Gemini Nano (on device) → Firebase AI Logic → Gemini (cloud), with App Check. | "Under the hood: Firebase AI Logic in hybrid mode. Gemini Nano on the device reads the picture; Cloud Gemini, protected by App Check, does the conversation." |
| 2:25–2:35 | End card: Ad'I, "Ad engagement with AI". | "Ad'I: the ad you clicked, now something you can talk to." |

Upload to YouTube as **Public** (or Unlisted is not enough: the rules say publicly visible), in English, under 3 minutes, and paste the link in the Devpost form.

## Lines to avoid

- Don't claim numbers we have not measured (engagement rates, cost savings in %). Say "doesn't upload the image to be understood", not "saves X%".
- Don't say "nothing leaves your device": the ad image is fetched from its own host. Say "nothing goes to Gemini until you approve".
- Don't show the WebMCP switch or the comparison QA; both are off in this build.
- Don't show any real ad, advertiser page, brand logo or publisher site (contest rule on third-party advertising and trademarks).

## If something goes wrong while recording

- **Card doesn't pop up:** click the Ad'I toolbar icon; the card is there.
- **Nano is slow (over 10 s):** cut the wait in editing, or restart Chrome and warm up again.
- **Gemini says it's busy:** the free tier allows 15 requests a minute; wait a minute and click again.
- **Error about App Check:** the debug token must be set in Ad'I's Options page in that profile.
