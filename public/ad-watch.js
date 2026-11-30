// Ad'I Google-ad click watcher. Runs in the top frame of pages on which the shopper enabled Ad'I.
// Google display ads render inside Google's ad frame in a slot that carries Google ad-tag markup. Clicks inside
// those frames are seen by the background in the navigation they start; this watcher reports presses on Google
// ad units drawn in the page itself. The watcher
// never reads or changes the ad and never blocks the click.
(() => {
  if (globalThis.waitGoogleWatch) return;
  globalThis.waitGoogleWatch = true;

  const googleAdMarkup = [
    '[id^="google_ads_iframe_"]', '[id^="div-gpt-ad"]', '[data-google-query-id]',
    'ins.adsbygoogle', '[id^="aswift_"]', '[data-ad-client^="ca-pub-"]'
  ].join(',');
  const vw = () => document.documentElement.clientWidth || window.innerWidth;
  const vh = () => document.documentElement.clientHeight || window.innerHeight;

  // The outermost element carrying Google ad markup around `element`, or null when it is not in a Google ad slot.
  function googleSlot(element) {
    let slot = null;
    for (let e = element; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (e.matches(googleAdMarkup)) slot = e;
    }
    return slot;
  }
  function visibleRect(element) {
    const r = element.getBoundingClientRect();
    const x = Math.max(0, r.left), y = Math.max(0, r.top);
    return { x, y, width: Math.min(vw(), r.right) - x, height: Math.min(vh(), r.bottom) - y };
  }
  // Identifies the creative currently in a slot: GPT changes data-google-query-id when the slot refreshes.
  const creativeKey = slot => slot.getAttribute('data-google-query-id') ||
    slot.querySelector('[data-google-query-id]')?.getAttribute('data-google-query-id') || '';
  const slotKey = slot => slot.id || '';

  // `marked`: the clicked element carries Google ad-slot markup. Some publishers (Yahoo) show Google Ads creatives
  // in their own ad frames without it; those clicks are reported too, and the background checks the creative
  // itself for Google Ads (Google's click tracker and ad badge) and stays silent when it is not one.
  function report(slot, via, marked = true) {
    const rect = visibleRect(slot);
    if (rect.width < 40 || rect.height < 30) return;
    chrome.runtime.sendMessage({ googleAdClicked: true, via, rect, viewport: { width: vw(), height: vh() },
      slot: slotKey(slot), creative: creativeKey(slot), marked, source: location.href }).catch(() => {});
  }
  // Clicks inside ad frames are seen by the background in the navigation they start (Google's click tracker or a
  // Google Ads-tagged landing URL), which names the frame. Focus-based detection in the page was unreliable with
  // real ads and fired on right-clicks, so it was removed.

  // AdSense units and slots without a frame are clicked in this document.
  document.addEventListener('pointerdown', event => {
    if (!event.isTrusted || event.button !== 0) return;
    const slot = event.target instanceof Element && googleSlot(event.target);
    if (slot) report(slot, 'page');
  }, true);

  // Diagnostics: say the watcher runs here and how many Google ad slots the page has once ads had time to load.
  setTimeout(() => chrome.runtime.sendMessage({ googleAdWatchReady: true,
    slots: document.querySelectorAll(googleAdMarkup).length }).catch(() => {}), 4000);
})();
