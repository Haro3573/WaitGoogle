# How Google display ads are built, and what WaitGoogle can read · 2026-11-30 KST

WaitGoogle reads only ads served by Google. This note looks at those ads from the advertiser's and publisher's side (how they are built and served) to decide what the extension can read reliably. Sources are Google's help and developer documentation; links at the end.

## The four kinds of Google display ad a shopper clicks

| Kind | How the advertiser builds it | What reaches the page | Where the product information is |
| --- | --- | --- | --- |
| **Responsive display ad** (Google Ads) | Uploads *assets*: up to 5 short headlines (30 characters), 1 long headline (90), up to 5 descriptions (90), a business name (25), up to 15 images and 5 logos. Google combines them per slot, so a shopper sees one combination. | Google's template renders the chosen assets as **HTML text and images** inside Google's ad frame. | Headline, description and business name are real text in the frame: **exact via in-frame reading**. The product is in the marketing image (OCR and Nano). |
| **Native ad** (Ad Manager) | A *native format* defines variables (headline, body, image, call to action up to 15 characters, advertiser, price, store); a *native style* (HTML/CSS) lays them out. | HTML in Google's frame (or a SafeFrame). | Headline, body, call to action, advertiser and **price** as real text: **exact via in-frame reading**. |
| **HTML5 ad** (Google Web Designer or similar) | An animated HTML bundle; clicks go through *exit events*, not plain links. | HTML and canvas inside the frame. | Often live text (exact in-frame), sometimes drawn on canvas or baked into images (OCR). |
| **Image ad** | One uploaded image per size. | An `<img>` in the frame. | All text is inside the picture: **OCR and Nano only**. |

## How a Google ad reaches the page

- The publisher's page defines slots with the **Google Publisher Tag** (`div-gpt-ad…`, `data-google-query-id`) or **AdSense** (`ins.adsbygoogle`). These are the markers the picker and click watcher use.
- Google renders the creative in an iframe it creates (`google_ads_iframe_…`). **SafeFrame**, a cross-domain iframe that keeps the ad isolated from the page, is the default for many creative types. The page cannot read inside it; a script injected into the frame can, which is how in-frame text reading works.
- The page's GPT API exposes only slot paths, sizes and numeric advertiser, campaign, creative and line-item IDs (checked live on Weather Underground): no product text.

## How the click works, and the landing page

- Creatives route clicks through Google's click tracker. In a custom creative the macro `%%CLICK_URL_UNESC%%` goes directly before the advertiser's destination URL in the link, so the rendered link points to Google's click server with the destination carried in an **`adurl=`** parameter. Google records the click, then redirects to the landing page.
- HTML5 ads built in Google Web Designer use exit events (script), so their destination may not appear in any link.
- So for many Google ads, **the advertiser's landing address is readable inside the frame** from the link's `adurl` value, without following it.

## What this means for WaitGoogle

1. **In-frame text is the main source for responsive and native ads**, the most common Google formats. They are assembled from short, advertiser-written text assets, and those arrive as exact text. OCR matters mostly for image ads and text inside pictures.
2. **The asset structure suggests the roles.** Text assets have fixed jobs and limits: business name (≤25), short headline (≤30), long headline or description (≤90), call to action (≤15, usually a button). In-frame reading can record each block's font size, weight and whether it is a link or button, so roles can come from the ad's own structure instead of Nano's guess.
3. **The landing domain is product context.** The `adurl` destination's domain (for example `bestbuy.com`) identifies the advertiser exactly. It is not printed in the ad, so it would be labelled as "advertiser site (from the ad's link)" and shown to the shopper for approval like everything else. Reading it requires no request: the extension parses the link, it does not follow it.
4. **Filter Google's own labels.** The frame also contains Google's interface text ("Ad", "Why this ad?", AdChoices). These describe the ad network, not the product, and should be dropped from the draft.
5. **Combinations vary.** A responsive ad shows a different asset combination per slot and view, so the reading must always come from the clicked impression (which it does), never from a cached creative.

## Sources

- Responsive display ads: [Create a responsive display ad](https://support.google.com/google-ads/answer/7005917), [Advanced format options](https://support.google.com/google-ads/answer/9848687), [About responsive display ads](https://support.google.com/google-ads/answer/6363750), [ResponsiveDisplayAdInfo (API)](https://developers.google.com/google-ads/api/reference/rpc/v21/ResponsiveDisplayAdInfo)
- Native ads: [Native formats and styles](https://support.google.com/admanager/answer/6366911), [Programmatic native with native styles](https://support.google.com/admanager/answer/6075370), [Traffic native ads](https://support.google.com/admanager/answer/6381241)
- Click macros and landing pages: [Macros for custom creatives](https://support.google.com/admanager/answer/6081628), [Google click macro](https://support.google.com/authorizedbuyers/answer/3187721), [Creative doesn't track clicks](https://support.google.com/admanager/answer/177328)
- HTML5 and exits: [Limitations of GWD HTML5 creatives](https://support.google.com/admanager/answer/13600727), [HTML5 banner build guide](https://support.google.com/richmedia/answer/2672517)
- Rendering: [Get started with Google Publisher Tag](https://support.google.com/admanager/answer/6023110), [GPT and Content Security Policy](https://developers.google.com/publisher-tag/guides/content-security-policy)
