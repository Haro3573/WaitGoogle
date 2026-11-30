const watchScriptId = 'google-ad-watch';
// Ad'I background: captures the Google ad the shopper clicks, then reads the page the ad opened.
chrome.runtime.onInstalled.addListener(() => {
  // Chrome clears dynamically registered content scripts on an extension update or reload. If the shopper had
  // turned on click reading (the all-sites permission is still granted), register the watcher again.
  chrome.permissions.contains({ origins: ['<all_urls>'] }).then(async granted => {
    if (!granted) return;
    const [registered] = await chrome.scripting.getRegisteredContentScripts({ ids: [watchScriptId] });
    if (!registered) await chrome.scripting.registerContentScripts([{ id: watchScriptId, matches: ['http://*/*', 'https://*/*'],
      js: ['ad-watch.js'], runAt: 'document_idle', allFrames: false }]);
  }).catch(console.error);
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(console.error);
  // Re-register the WebMCP tool after an update or reload if the shopper had turned it on.
  // The WebMCP prototype is not part of this release (code review 2026-12-01: a page script could take the bridge's
  // port): it is switched off on every install or update, whatever was set before.
  setWebMCP(false).catch(console.error);
  // Earlier builds registered a click-to-capture content script on opted-in sites. That mode is removed.
  chrome.scripting.getRegisteredContentScripts().then(scripts => {
    const ids = scripts.filter(script => script.id.startsWith('ads-') && script.id !== watchScriptId).map(script => script.id);
    if (ids.length) return chrome.scripting.unregisterContentScripts({ ids });
  }).catch(console.error);
});

// The toolbar icon opens a compact popup of the last ad (popup.html), which opens the window-wide side panel; this
// listener only runs if the popup is removed. The panel stays open across tabs, so ads clicked later land in it.
chrome.action.onClicked.addListener(tab => {
  if (tab.windowId !== undefined) chrome.sidePanel.open({ windowId: tab.windowId }).catch(console.error);
});

let offerWrites = Promise.resolve();

// Hand the captured ad to the panel.
// clickAt: when the click was seen. Captures run in parallel and can finish out of order; a capture of an earlier
// click never replaces a later one (code review 2026-12-01). Returns the offer id, or null when it was stale.
async function saveAd(tab, source, visual, read, clickAt = Date.now()) {
  const offer = {
    id: crypto.randomUUID(), tabId: tab.id, at: Date.now(), clickAt, source: String(source || tab.url || ''),
    ad: { image: visual?.image || '', visualKind: visual?.kind || 'ad text only',
      frameText: read.lines, landing: read.landing }
  };
  const save = offerWrites.then(async () => {
    const { offer: latest } = await chrome.storage.session.get('offer');
    if ((latest?.clickAt || 0) > clickAt) return false;
    await chrome.storage.session.set({ offer });
    return true;
  });
  offerWrites = save.catch(console.error);
  if (!await save) { trace('an earlier click finished after a later one; kept the later ad'); return null; }
  // Shows that an ad is ready even if the panel is closed; the panel clears it.
  chrome.action.setBadgeText({ text: '1' }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ color: '#1f6f4a' }).catch(() => {});
  startNano(offer).catch(error => trace('background Nano could not start: ' + error.message));
  showPopup(tab.windowId);
  // The tabs Ad'I's WebMCP tool may answer in: where the ad was clicked, and any tab it opened.
  const opened = [...openedFrom].filter(([, o]) => o.source === tab.id && Date.now() - o.at < 30000).map(([id]) => id);
  chrome.storage.session.set({ adTabs: [tab.id, ...opened] }).catch(console.error);
  return offer.id;
}

// The toolbar popup opens by itself with the ad just clicked (its picture first), in the window where the click
// happened. Chrome opens it only in a focused window and not over another open popup; if it cannot, the badge stays.
function showPopup(windowId) {
  chrome.action.openPopup(windowId === undefined ? {} : { windowId })
    .then(() => trace('popup opened with the ad'), error => trace('popup not opened: ' + error.message));
}

// ---- WebMCP: Gemini in Chrome (or another browser agent) asks about the clicked ad ----

// Opt-in (the panel switch). The page-world tool (webmcp-tool.js) and its bridge (webmcp-bridge.js) run on every site
// once turned on, but an answer is given only in the tab the latest ad was clicked in or the tab it opened; other
// sites learn nothing.
// Off in this release; the suite turns it on only when this is true.
const WEBMCP_IN_RELEASE = false;
const webmcpScripts = [
  { id: 'webmcp-bridge', matches: ['http://*/*', 'https://*/*'], js: ['webmcp-bridge.js'], runAt: 'document_start', allFrames: false },
  { id: 'webmcp-tool', matches: ['http://*/*', 'https://*/*'], js: ['webmcp-tool.js'], runAt: 'document_start', allFrames: false, world: 'MAIN' }
];
async function setWebMCP(on) {
  const registered = (await chrome.scripting.getRegisteredContentScripts({ ids: webmcpScripts.map(s => s.id) })).map(s => s.id);
  if (registered.length) await chrome.scripting.unregisterContentScripts({ ids: registered });
  if (on) await chrome.scripting.registerContentScripts(webmcpScripts);
  await chrome.storage.local.set({ webmcpEnabled: Boolean(on) });
}
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Only Ad'I's own pages (the panel) may switch it, never a content script.
  if (message?.setWebMCP !== undefined && sender.url?.startsWith(chrome.runtime.getURL(''))) {
    setWebMCP(message.setWebMCP && WEBMCP_IN_RELEASE).then(() => sendResponse({ ok: true }), error => sendResponse({ error: error.message }));
    return true;
  }
  if (!message?.webmcpClickedAd) return;
  answerWebMCP(sender.tab?.id).then(sendResponse, error => sendResponse({ error: 'Ad\'I failed: ' + error.message }));
  return true;
});
async function answerWebMCP(tabId) {
  const { webmcpEnabled } = await chrome.storage.local.get('webmcpEnabled');
  if (!webmcpEnabled) return { error: 'Sharing the clicked ad with browser agents is turned off in Ad\'I.' };
  const { offer, nano, adTabs = [] } = await chrome.storage.session.get(['offer', 'nano', 'adTabs']);
  if (!offer || !adTabs.includes(tabId)) return { error: 'No Google ad was clicked to reach this tab, so Ad\'I has nothing to share here.' };
  const ad = offer.ad;
  const lines = (ad.frameText || []).map(line => String(line.text || '').trim()).filter(Boolean);
  const picture = nano?.offerId === offer.id && nano.state === 'done' ? nano.briefing?.description : '';
  trace('WebMCP: shared the clicked ad with a browser agent in tab ' + tabId);
  return { text: [
    'The Google ad the user clicked (read on their device by Ad\'I' + (offer.at ? ', ' + new Date(offer.at).toISOString() : '') + '):',
    lines.length ? 'Text in the ad:\n' + lines.map(line => '- ' + line).join('\n') : 'Text in the ad: none (the ad is a picture).',
    picture ? 'What the ad picture shows (Gemini Nano on the device; may contain mistakes): ' + picture
      : ad.image ? 'The ad has a picture; its description is not ready.' : '',
    ad.landing ? 'Advertiser site: ' + ad.landing : ''
  ].filter(Boolean).join('\n') };
}

// Gemini Nano reads the ad's picture right after the click, in a hidden offscreen page, so its line is ready when
// the shopper opens the panel. The panel shows the result, or runs Nano itself if no background result comes (for
// example when Nano is not offered to offscreen pages).
let offscreenOpening;
async function ensureOffscreen() {
  const open = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (open.length) return;
  offscreenOpening ??= chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['WORKERS'],
    justification: 'Runs Gemini Nano on the clicked ad picture on this device.' }).finally(() => { offscreenOpening = undefined; });
  await offscreenOpening;
}
async function startNano(offer) {
  if (!offer.ad.image) return;
  await chrome.storage.session.set({ nano: { offerId: offer.id, state: 'reading', trace: 'Gemini Nano is reading the picture in the background…' } });
  try {
    await ensureOffscreen();
    await chrome.runtime.sendMessage({ nanoRequest: { offerId: offer.id, image: offer.ad.image, frameText: offer.ad.frameText, landing: offer.ad.landing } });
    trace('background Nano started');
  } catch (error) {
    await chrome.storage.session.set({ nano: { offerId: offer.id, state: 'failed', unavailable: true, trace: 'Background Nano could not start: ' + error.message } });
    throw error;
  }
}
chrome.runtime.onMessage.addListener(message => {
  if (!message?.nanoResult) return;
  // Only the latest ad's result is kept.
  // Writes are queued, and a late "reading" never replaces a finished result for the same ad.
  offerWrites = offerWrites.then(async () => {
    const { offer, nano } = await chrome.storage.session.get(['offer', 'nano']);
    if (offer?.id !== message.nanoResult.offerId) return;
    if (nano?.offerId === offer.id && nano.state !== 'reading' && message.nanoResult.state === 'reading') return;
    await chrome.storage.session.set({ nano: message.nanoResult });
  }).catch(console.error);
});

// Google's click hosts: never taken as the advertiser site.
const clickHosts = /(?:^|\.)(?:doubleclick\.net|googleadservices\.com|googlesyndication\.com|google\.com|g\.co)$/i;
// Other ad servers' click trackers a Google ad link can pass through before the advertiser (live check 2026-12-01:
// Sephora's ad showed "Leads to clicktrack.pubmatic.com"). Neither is ever the advertiser site.
const trackerHost = host => clickHosts.test(host) ||
  /(?:^|\.)(?:pubmatic\.com|adnxs\.com|criteo\.(?:com|net)|rubiconproject\.com|openx\.net|taboola\.com|outbrain\.com|adsrvr\.org|flashtalking\.com|serving-sys\.com|2mdn\.net|doubleverify\.com|adform\.net|smartadserver\.com|amazon-adsystem\.com|bidswitch\.net|appsflyer\.com|onelink\.me|bit\.ly)$/i.test(host) ||
  /^(?:click|clicks|clk|track|trk|tracking|redirect|redir|ad|ads)\d*\./i.test(host);
// The advertiser's site from a click address: the address itself, or the destination a tracker carries in a parameter
// (adurl=, url=, redirect=, …), unwrapped through several trackers. Empty when only trackers are named.
function advertiserHost(address) {
  let url;
  try { url = new URL(address); } catch { return ''; }
  for (let depth = 0; depth < 5; depth++) {
    const host = url.hostname.replace(/^www\./i, '');
    if (!trackerHost(host)) return host;
    const inner = [...url.searchParams.values()].find(value => /^https?:\/\//i.test(value));
    if (!inner) return '';
    try { url = new URL(inner); } catch { return ''; }
  }
  return '';
}

// When the click address names only trackers, the advertiser is the first real site the click lands on.
// The advertiser page the shopper is on: the latest page that commits in the ad's tabs (the tab the ad opened, or the
// ad's own tab after a same-tab click), outside the publisher's site and click trackers. The panel offers it to
// Gemini as a "Page:" link once the shopper approves; it is never read on the device.
function notePage(details) {
  if (details.frameId !== 0 || !/^https?:/.test(details.url)) return;
  chrome.storage.session.get(['offer', 'adTabs']).then(({ offer, adTabs = [] }) => {
    if (!offer || !adTabs.includes(details.tabId) || details.timeStamp < (offer.at || 0)) return;
    const host = advertiserHost(details.url);
    let same = false;
    try { same = new URL(offer.source).host === new URL(details.url).host; } catch {}
    if (!host || same || offer.ad.page === details.url) return;
    offerWrites = offerWrites.then(async () => {
      const { offer: latest } = await chrome.storage.session.get('offer');
      if (latest?.id !== offer.id) return;
      await chrome.storage.session.set({ offer: { ...latest, ad: { ...latest.ad, page: details.url } } });
    }).catch(console.error);
  }).catch(console.error);
}
chrome.webNavigation.onCommitted.addListener(notePage);
chrome.webNavigation.onHistoryStateUpdated.addListener(notePage);

// The landing page can commit before the ad is saved, so each tab's last real site is remembered briefly.
let pendingLanding = null;
const landedSites = new Map();
chrome.webNavigation.onCommitted.addListener(details => {
  if (details.frameId !== 0) return;
  const host = advertiserHost(details.url);
  if (host) landedSites.set(details.tabId, { host, at: Date.now() });
  for (const [id, site] of landedSites) if (Date.now() - site.at > 30000) landedSites.delete(id);
  if (host && pendingLanding?.tabId === details.tabId) fillLanding(host);
});
// tabId is the tab the click lands in; null when it is not known yet (a click reported from the page that opens a
// new tab), in which case the next tab opened from sourceTab is taken.
function awaitLanding(tabId, offerId, sourceTab) {
  if (tabId === null) tabId = [...openedFrom].reverse().find(([, o]) => o.source === sourceTab && Date.now() - o.at < 5000)?.[0] ?? null;
  pendingLanding = { tabId, offerId, sourceTab, at: Date.now() };
  const site = tabId !== null && landedSites.get(tabId);
  if (site && Date.now() - site.at < 30000) fillLanding(site.host);
}
const openedFrom = new Map();
function fillLanding(host) {
  const pending = pendingLanding;
  pendingLanding = null;
  if (!pending || Date.now() - pending.at > 30000) return;
  offerWrites = offerWrites.then(async () => {
    const { offer } = await chrome.storage.session.get('offer');
    if (offer?.id !== pending.offerId || offer.ad.landing) return;
    trace('advertiser site from the landing page: ' + host);
    await chrome.storage.session.set({ offer: { ...offer, ad: { ...offer.ad, landing: host } } });
  }).catch(console.error);
}

// A Google ad was pressed. Chrome can only screenshot the tab in front, and a click often opens the advertiser's
// tab before a screenshot is possible. Reading the ad frame has no such limit: scripts run in the publisher tab
// even while it is in the background. So the ad is read from its frame right after the click: its exact text, the
// advertiser site from Google's click link, and the creative's own image (fetched and re-encoded on the device).
// A screenshot is added only when the publisher tab is still in front. If Google's ad ID shows the slot already
// rotated to another ad, nothing is shown rather than the wrong ad. Only ads bought through Google Ads count.
async function captureClicked(message, tab) {
  trace('click reported via ' + message.via + ' in slot ' + (message.slot || '(no id)') + ' on ' + (tab.url || '').slice(0, 60));
  if (!claim(tab.id, 'page', tab.url)) { trace('already handled from the navigation'); return; }
  try {
    if (!await captureReported(message, tab)) release(tab.id);
  } catch (error) {
    release(tab.id);
    throw error;
  }
}

// One click can be seen twice: by the page watcher and by the navigation it starts, within moments of each other.
// The first to start handles it and blocks the other path for 1.5 s; a path that ends without capturing releases it.
const claims = new Map();
function claim(tabId, path, url) {
  const other = claims.get(tabId);
  if (other && other.path !== path && other.url === url && Date.now() - other.at < 1500) return false;
  claims.set(tabId, { path, url, at: Date.now() });
  return true;
}
const release = tabId => claims.delete(tabId);

// Returns true when the ad was captured.
async function captureReported(message, tab) {
  const clickAt = Date.now();
  const shot = screenshotIfFront(tab, message.rect, message.viewport);
  // A same-tab click can unload the page, and extension pages can't be scripted: then the screenshot alone is used.
  const sample = String(message.source || '').startsWith(chrome.runtime.getURL('demo/'));
  if (sample) {
    // The bundled sample ad is an extension page, which can't be scripted: its screenshot is the ad.
    const visual = await shot;
    if (visual) await saveAd(tab, message.source, visual, { lines: [], landing: '' }, clickAt);
    return Boolean(visual);
  }
  const read = await readSlot(tab.id, message).catch(error => { trace('frame read failed: ' + error.message); return null; });
  if (read) trace('frame read: ' + (read.changed ? 'slot changed' : read.lines.length + ' text lines, images ' + read.images.length +
    ', Google Ads tracker ' + read.tracker + ', badge ' + read.badge + ', slot found ' + read.found));
  if (read?.changed) throw new Error('The ad changed before Ad\'I could read it. Click the ad again.');
  // Only ads bought through Google Ads count, not other networks' ads that fill a Google slot.
  // A frame without Google markup that is not a Google Ads creative is some other embed: say nothing.
  if (!read?.googleAds && !message.marked) { trace('not a Google Ads creative in an unmarked frame; ignored'); return false; }
  if (!read?.googleAds) throw new Error(read ? 'That ad was not from Google Ads, so Ad\'I left it alone.'
    : 'The page changed before Ad\'I could check the ad. Try opening it in a new tab.');
  let visual = await shot;
  if (!visual && read.images.length) visual = await creativeImage(read.images);
  if (!visual && !read.lines.length) throw new Error('Ad\'I could not read this ad.');
  trace('captured as ' + (visual?.kind || 'text only'));
  const offerId = await saveAd(tab, message.source, visual, read, clickAt);
  if (!offerId) return true;
  if (!read.landing) awaitLanding(null, offerId, tab.id);
  return true;
}

// The click as Chrome sees it. Detecting a press inside Google's nested, cross-origin ad frames from the page is
// unreliable with real ads (live checks 2026-11-30: four Google Ads clicks, no report). The navigation the click
// starts is certain: it goes to Google's click tracker, and for a new tab Chrome names the frame that opened it.
// That frame is read like a reported click. For a same-tab click, the frame holding a link to that tracker is read
// before the page unloads.
// Google Ads clicks either go through Google's click tracker, or (parallel tracking, the default today) go
// straight to the advertiser with Google Ads auto-tagging on the URL: gad_source, gclid, gbraid or wbraid
// (live check 2026-11-30: all four real clicks landed on ...?gad_source=5&gad_campaignid=...).
const googleAdsTagged = u => ['gad_source', 'gclid', 'gbraid', 'wbraid'].some(key => u.searchParams.has(key));
const googleAdsClick = url => {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return false;
    return googleAdsTagged(u) || (/(?:^|\.)(?:doubleclick\.net|googleadservices\.com)$/i.test(u.hostname) &&
      (u.searchParams.has('adurl') || /\/(?:pagead\/aclk|aclk|pcs\/click)/.test(u.pathname)));
  } catch { return false; }
};
// Tabs a click just opened: their own first navigation is the landing page, not a same-tab ad click.
const openedTabs = new Map();
chrome.webNavigation.onCreatedNavigationTarget.addListener(details => {
  openedTabs.set(details.tabId, Date.now());
  // A tab opened by the ad's tab right after the click may ask about the ad too (WebMCP).
  chrome.storage.session.get(['offer', 'adTabs']).then(({ offer, adTabs = [] }) => {
    if (offer?.tabId === details.sourceTabId && Date.now() - (offer.at || 0) < 30000 && !adTabs.includes(details.tabId))
      return chrome.storage.session.set({ adTabs: [...adTabs, details.tabId] });
  }).catch(console.error);
  openedFrom.set(details.tabId, { source: details.sourceTabId, at: Date.now() });
  for (const [id, o] of openedFrom) if (Date.now() - o.at > 30000) openedFrom.delete(id);
  if (pendingLanding && pendingLanding.tabId === null && pendingLanding.sourceTab === details.sourceTabId) pendingLanding.tabId = details.tabId;
  for (const [id, at] of openedTabs) if (Date.now() - at > 30000) openedTabs.delete(id);
  if (!googleAdsClick(details.url)) return;
  captureNavigation(details.sourceTabId, details.sourceFrameId, details.url, details.tabId).catch(error =>
    trace('navigation capture failed: ' + error.message));
});
chrome.webNavigation.onBeforeNavigate.addListener(details => {
  if (details.frameId !== 0 || !googleAdsClick(details.url) || Date.now() - (openedTabs.get(details.tabId) || 0) < 30000) return;
  captureNavigation(details.tabId, null, details.url).catch(error =>
    trace('navigation capture failed: ' + error.message));
});

async function captureNavigation(tabId, frameId, clickUrl, landingTab) {
  const clickAt = Date.now();
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab || !/^https?:/.test(tab.url || '')) return;
  // A same-tab click leaves the publisher page in the tab until the new page commits. A tab already showing the
  // tagged address (a new tab, a reload, or back/forward to a landing page) is not an ad click.
  if (frameId === null && (tab.url === clickUrl || tab.pendingUrl === tab.url || !tab.url || openedTabs.has(tabId))) return;
  if (!await chrome.permissions.contains({ origins: ['<all_urls>'] })) return;
  trace('Google Ads click seen in navigation from ' + (frameId === null ? 'the page (same tab)' : 'frame ' + frameId) +
    ' on ' + (tab.url || '').slice(0, 60));
  if (!claim(tabId, 'navigation', tab.url)) { trace('already handled from the page'); return; }
  try {
    const all = await chrome.webNavigation.getAllFrames({ tabId }) || [];
    let ids;
    if (frameId !== null && frameId !== undefined) {
      // The frame that opened the tab, the frames inside it, and its parent (Google's badge can sit one level up).
      const inside = new Set([frameId]);
      for (let grew = true; grew;) {
        grew = false;
        for (const f of all) if (inside.has(f.parentFrameId) && !inside.has(f.frameId)) { inside.add(f.frameId); grew = true; }
      }
      const parent = all.find(f => f.frameId === frameId)?.parentFrameId;
      ids = [...inside, ...(parent > 0 ? [parent] : [])];
    } else {
      ids = all.map(f => f.frameId);
    }
    const settled = await Promise.allSettled(ids.map(id =>
      chrome.scripting.executeScript({ target: { tabId, frameIds: [id] }, func: collectMarkedText, args: [null, clickUrl] })));
    let results = settled.flatMap(r => r.status === 'fulfilled' ? r.value.map(v => v.result) : []).filter(Boolean);
    if (frameId === null || frameId === undefined) results = results.filter(r => r.clicked);
    const lines = [], seen = new Set();
    for (const line of results.flatMap(r => r.lines)) if (!seen.has(line.text) && seen.add(line.text)) lines.push(line);
    const images = results.flatMap(r => r.images || []).sort((a, b) => b.pixels - a.pixels).map(image => image.src);
    const badge = results.some(r => r.badge);
    // Never a click tracker (Google's or another ad server's): the advertiser named inside it, or found later.
    const landing = advertiserHost(clickUrl) || results.map(r => advertiserHost(r.landing)).find(Boolean) || '';
    trace('navigation frame read: ' + results.length + ' frames, ' + lines.length + ' text lines, images ' + images.length + ', badge ' + badge);
    if (!results.length) {
      if (frameId !== null && frameId !== undefined) throw new Error('The ad could not be read.');
      // A same-tab click unloads the page before its ad frame can be read. The click is still a Google Ads click
      // (its URL says so): keep the advertiser site and read the page it opened.
      trace('same-tab click: the ad unloaded before it could be read; following the page without the ad');
      await saveAd(tab, tab.url, null, { lines: [], landing }, clickAt);
      return;
    }
    // Google's own auto-tagging (gad_source, gclid, gbraid, wbraid) on the landing address is proof the ad was bought
    // through Google's ad platforms; other networks do not add it. Only a bare click-tracker link, which Google's ad
    // server also uses for other networks' ads, still needs Google's ad badge in the frame.
    let tagged = false;
    try { tagged = googleAdsTagged(new URL(clickUrl)); } catch {}
    if (!badge && !tagged) { trace('no Google ad badge and no Google Ads tagging with this click; ignored'); release(tabId); return; }
    const visual = await creativeImage(images);
    if (!visual && !lines.length) throw new Error('Ad\'I could not read this ad.');
    trace('captured from navigation as ' + (visual?.kind || 'text only'));
    const offerId = await saveAd(tab, tab.url, visual, { lines: lines.slice(0, 40), landing }, clickAt);
    if (!offerId) return;
    // A same-tab click's landing page is in the same tab; it is remembered only once the ad is saved.
    if (!landing) { if (landingTab === undefined) landedSites.delete(tabId); awaitLanding(landingTab ?? tabId, offerId); }
  } catch (error) {
    release(tabId);
    throw error;
  }
}

async function screenshotIfFront(tab, rect, viewport) {
  try {
    // Capture at once (a same-tab click navigates away within milliseconds) and check which tab was in front.
    const [dataUrl, [front]] = await Promise.all([chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }),
      chrome.tabs.query({ active: true, windowId: tab.windowId })]);
    if (front?.id !== tab.id) return null;
    // The advertiser's tab may have come to the front during the capture: then the shot shows the wrong page.
    const [after] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
    if (after?.id !== tab.id) return null;
    const crop = await cropScreenshot(dataUrl, rect, viewport);
    return crop && { ...crop, kind: 'ad screenshot' };
  } catch {
    return null;
  }
}

// The creative image read from the ad frame: an image URL (fetched with the extension's site access) or a canvas
// already turned into a data URL inside the frame. Candidates are tried largest first; a blank one (live check
// 2026-11-30: animated WebGL banners copy out as empty canvases that became white JPEGs) is skipped.
async function creativeImage(sources) {
  for (const src of [].concat(sources || [])) {
    try {
      const bitmap = await createImageBitmap(await (await fetch(src, { credentials: 'omit' })).blob());
      try {
        const image = await encodeJpeg(bitmap, 720);
        if (image) return { image, kind: 'ad image' };
        trace('skipped a blank ad image');
      } finally {
        bitmap.close();
      }
    } catch {}
  }
  return null;
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.frameId !== 0 || sender.tab?.id === undefined) return;
  if (message?.googleAdWatchReady) trace('watcher running on ' + (sender.url || '').slice(0, 60) + ', ' + message.slots + ' Google ad slot elements');
  if (message?.googleAdClicked) captureClicked(message, sender.tab).catch(error =>
    (trace('not captured: ' + error.message), chrome.storage.session.set({ captureError: { at: Date.now(), message: error.message } })));
});

// In-frame text. HTML5 and text ads print their copy as real text inside Google's ad frame, which is exact where
// a picture can only hint at. The ad frame is cross-origin, so the text is read by a script inside it (the technique archivers
// such as SingleFile use). Only frames inside the clicked slot answer: the top page marks them with a one-time
// token that each marked frame passes down to its own frames. Needs site access to the ad frames (the
// "Read Google ads when I click them" permission); without it the list is empty and Nano reads the picture alone.
// Run a function in every frame of the tab. On ad-heavy pages frames come and go and some fail to load; one such
// frame makes Chrome reject an all-frames call, so then each frame is tried on its own and failures are skipped.
async function inEveryFrame(tabId, func, args = []) {
  try {
    return await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, func, args });
  } catch (error) {
    trace('all-frames call failed, trying frames one by one: ' + error.message);
    const frames = await chrome.webNavigation.getAllFrames({ tabId }) || [];
    const results = await Promise.allSettled(frames.map(frame =>
      chrome.scripting.executeScript({ target: { tabId, frameIds: [frame.frameId] }, func, args })));
    return results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
  }
}

// A short diagnostics trace the panel shows, for live checks: what was reported and what was decided.
const traceLines = [];
function trace(text) {
  traceLines.push(new Date().toISOString().slice(11, 23) + ' ' + text);
  traceLines.splice(0, traceLines.length - 25);
  chrome.storage.session.set({ trace: traceLines }).catch(() => {});
}

async function readSlot(tabId, click) {
  const token = crypto.randomUUID();
  await inEveryFrame(tabId, installSlotMarker);
  const [top] = await chrome.scripting.executeScript({ target: { tabId, frameIds: [0] }, func: markSlotFrames,
    args: [{ slot: click.slot || '', creative: click.creative || '', rect: click.rect }, token] });
  const found = top?.result;
  if (!found) return { lines: [], landing: '', images: [], googleAds: false, found: false };
  if (found.changed) return { changed: true };
  await new Promise(resolve => setTimeout(resolve, 150));
  const frames = await inEveryFrame(tabId, collectMarkedText, [token]);
  const marked = frames.map(frame => frame.result).filter(Boolean);
  const lines = [...found.lines, ...marked.flatMap(result => result.lines)];
  const seen = new Set();
  // The creative is the largest image filling a good part of its frame; small logos and badges are not.
  const images = marked.flatMap(result => result.images || []).sort((a, b) => b.pixels - a.pixels).map(image => image.src);
  return {
    lines: lines.filter(line => !seen.has(line.text) && seen.add(line.text)).slice(0, 40),
    landing: marked.map(result => advertiserHost(result.landing)).find(Boolean) || '',
    images,
    tracker: [found, ...marked].some(r => r.tracker), badge: [found, ...marked].some(r => r.badge), found: true,
    frames: marked.length,
    googleAds: [found, ...marked].some(r => r.tracker) && [found, ...marked].some(r => r.badge)
  };
}

// Runs in every frame: accept a mark from the parent window and pass it to child frames.
function installSlotMarker() {
  if (self.__waitGoogleMarker) return;
  self.__waitGoogleMarker = true;
  addEventListener('message', event => {
    if (typeof event.data?.waitGoogleMark !== 'string' || event.source !== parent) return;
    self.__waitGoogleToken = event.data.waitGoogleMark;
    for (const frame of document.querySelectorAll('iframe, frame')) {
      try { frame.contentWindow.postMessage({ waitGoogleMark: event.data.waitGoogleMark }, '*'); } catch {}
    }
  });
}

// Runs in the top frame: find the Google slot at the ad's position, mark its frames, and return text printed in
// the slot itself (AdSense units without a frame).
function markSlotFrames(click, token) {
  const markup = '[id^="google_ads_iframe_"],[id^="div-gpt-ad"],[data-google-query-id],ins.adsbygoogle,[id^="aswift_"],[data-ad-client^="ca-pub-"]';
  let slot = click.slot ? document.getElementById(click.slot) : null;
  if (!slot && click.rect) {
    const rect = click.rect;
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    for (let e = hit; e && e !== document.body; e = e.parentElement) {
      if (e.matches(markup)) slot = e;
    }
    // A publisher's own ad frame without Google markup: the frame itself is the slot.
    if (!slot && !click.marked && hit?.matches('iframe, frame')) slot = hit;
  }
  if (!slot) return null;
  // Google changes data-google-query-id when the slot shows another ad.
  const creative = slot.getAttribute('data-google-query-id') || slot.querySelector('[data-google-query-id]')?.getAttribute('data-google-query-id') || '';
  if (click.creative && creative && creative !== click.creative) return { changed: true };
  const frames = slot.matches('iframe, frame') ? [slot] : [...slot.querySelectorAll('iframe, frame')];
  for (const frame of frames) {
    try { frame.contentWindow.postMessage({ waitGoogleMark: token }, '*'); } catch {}
  }
  const box = slot.getBoundingClientRect();
  const tracker = [...slot.querySelectorAll('a[href]')].some(anchor => {
    try {
      const url = new URL(anchor.href);
      return (/(?:^|\.)(?:doubleclick\.net|googleadservices\.com)$/i.test(url.hostname) && url.searchParams.has('adurl')) ||
        ['gad_source', 'gclid', 'gbraid', 'wbraid'].some(key => url.searchParams.has(key));
    } catch { return false; }
  });
  const badge = Boolean(slot.querySelector('#abgc, #abgcp, #abgb, [id^="abg"], .abgc, .abgcp, #cbb'));
  return { lines: readVisibleText(slot, box), tracker, badge };

  function readVisibleText(root, area) {
    const blocks = new Map();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent.replace(/\s+/g, ' ').trim();
      if (!text) continue;
      let block = node.parentElement;
      while (block && block !== root && getComputedStyle(block).display === 'inline') block = block.parentElement;
      if (!block) continue;
      const style = getComputedStyle(block);
      const r = block.getBoundingClientRect();
      if (style.visibility === 'hidden' || Number(style.opacity) === 0 || r.width < 1 || r.height < 1) continue;
      const parent = node.parentElement;
      const entry = blocks.get(block) || { parts: [], r, size: parseFloat(getComputedStyle(parent).fontSize) || 0,
        weight: Number(getComputedStyle(parent).fontWeight) || 400,
        button: Boolean(parent.closest('button, [role="button"]')) || /button|btn|cta/i.test(String(block.className || '')) };
      entry.parts.push(text);
      blocks.set(block, entry);
    }
    const googleLabel = /^(?:ad|ads|ad\s*choices|adchoices|ads by google|sponsored|advertisement|why this ad\??)$/i;
    return [...blocks.values()].map(({ parts, r, size, weight, button }) => ({
      text: parts.join(' ').slice(0, 200), size, weight, button,
      box: { x: (r.left - area.left) / area.width, y: (r.top - area.top) / area.height, width: r.width / area.width, height: r.height / area.height }
    })).filter(line => !googleLabel.test(line.text) &&
      line.box.x < 1 && line.box.y < 1 && line.box.x + line.box.width > 0 && line.box.y + line.box.height > 0);
  }
}

// Runs in every frame: frames inside the marked slot return their visible text blocks (with position, font size,
// weight and whether the block is a button or link) and the advertiser's landing domain from Google's click link.
// Google's own interface text (the "Ad" badge, AdChoices, "Why this ad?") is left out: it describes the ad
// network, not the product.
function collectMarkedText(token, clickUrl = '') {
  if ((token && self.__waitGoogleToken !== token) || !document.body) return null;
  // For a click seen in navigation: does this document hold the link that was followed?
  let clicked = false;
  if (clickUrl) {
    try {
      const target = new URL(clickUrl);
      clicked = [...document.querySelectorAll('a[href]')].some(anchor => {
        const url = new URL(anchor.href);
        if (url.hostname.replace(/^www\./, '') !== target.hostname.replace(/^www\./, '') || url.pathname !== target.pathname) return false;
        const id = u => u.searchParams.get('ai') || u.searchParams.get('xai') || '';
        return !id(target) || id(url) === id(target);
      });
    } catch {}
  }
  const googleLabel = /^(?:ad|ads|ad\s*choices|adchoices|ads by google|sponsored|advertisement|why this ad\??|ad options|report this ad|stop seeing this ad|close ad|send feedback|seen this ad multiple times|ad was inappropriate|not interested in this ad|ad covered content)$/i;
  const googleChrome = element => {
    for (let e = element; e && e !== document.body; e = e.parentElement) {
      // (mys-wrapper / mys-content hold the creative itself in AdSense frames: not Google's interface.)
      if (/^(?:abg|cbb|adchoices|ad_choices|ad-choices)|^(?:ns-|whythisad)/i.test(e.id || '') ||
        /(?:^|\s)(?:abg|cbb|adchoices|ad-choices|whythisad)/i.test(typeof e.className === 'string' ? e.className : '')) return true;
    }
    return false;
  };
  const area = { width: innerWidth || 1, height: innerHeight || 1 };
  // A short link drawn as a button (its own background or border), like "Open" or "Shop now".
  function buttonLikeLink(element, text) {
    const anchor = element.closest('a');
    if (!anchor || text.length > 16) return false;
    for (let e = element; e && e !== anchor.parentElement; e = e.parentElement) {
      const r = e.getBoundingClientRect();
      if (r.width > area.width * 0.5 || r.height > area.height * 0.3) break;
      const style = getComputedStyle(e);
      if (!/rgba\(0, 0, 0, 0\)|transparent/.test(style.backgroundColor) || parseFloat(style.borderTopWidth) > 0) return true;
    }
    return false;
  }
  const blocks = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    const parent = node.parentElement;
    if (!text || !parent || /^(script|style|noscript)$/i.test(parent.tagName) || googleChrome(parent)) continue;
    let block = parent;
    while (block && block !== document.body && getComputedStyle(block).display === 'inline') block = block.parentElement;
    if (!block) continue;
    const style = getComputedStyle(block);
    const r = block.getBoundingClientRect();
    if (style.visibility === 'hidden' || Number(style.opacity) === 0 || r.width < 1 || r.height < 1) continue;
    const entry = blocks.get(block) || { parts: [], r, size: parseFloat(getComputedStyle(parent).fontSize) || 0,
      weight: Number(getComputedStyle(parent).fontWeight) || 400,
      button: Boolean(parent.closest('button, [role="button"], input[type="button"], input[type="submit"]')) ||
        /button|btn|cta/i.test(String(block.className || '') + ' ' + String(parent.className || '')) || buttonLikeLink(parent, text) };
    entry.parts.push(text);
    blocks.set(block, entry);
  }
  const lines = [...blocks.values()].map(({ parts, r, size, weight, button }) => ({
    text: parts.join(' ').slice(0, 200), size, weight, button,
    box: { x: r.left / area.width, y: r.top / area.height, width: r.width / area.width, height: r.height / area.height }
  })).filter(line => !googleLabel.test(line.text) &&
    line.box.x < 1 && line.box.y < 1 && line.box.x + line.box.width > 0 && line.box.y + line.box.height > 0);
  // Google's click tracker carries the advertiser's destination in adurl=; parse it, never follow it.
  let landing = '';
  for (const anchor of document.querySelectorAll('a[href]')) {
    try {
      const url = new URL(anchor.href);
      const target = url.searchParams.get('adurl') || url.searchParams.get('url');
      if (!target || !/(?:^|\.)(?:doubleclick\.net|googleadservices\.com|googlesyndication\.com|google\.com)$/i.test(url.hostname)) continue;
      // The whole destination address: the background unwraps other ad servers' trackers inside it.
      if (new URL(target).hostname) { landing = target; break; }
    } catch {}
  }
  // Creative images: <img>, CSS background images and canvases (HTML5 ads draw on a canvas). Only those covering at
  // least a quarter of the frame count, which leaves out logos, AdChoices icons and tracking pixels.
  const images = [];
  const frameArea = area.width * area.height;
  const consider = (element, src) => {
    if (!src || googleChrome(element)) return;
    const r = element.getBoundingClientRect();
    const width = Math.min(r.right, area.width) - Math.max(r.left, 0), height = Math.min(r.bottom, area.height) - Math.max(r.top, 0);
    if (width < 40 || height < 30 || width * height < frameArea * 0.25) return;
    images.push({ src, pixels: width * height });
  };
  for (const image of document.images) consider(image, image.currentSrc || image.src);
  for (const canvas of document.querySelectorAll('canvas')) {
    try { consider(canvas, canvas.toDataURL('image/png')); } catch {}
  }
  // Video ads: the current frame when the video may be read, otherwise its poster image.
  for (const video of document.querySelectorAll('video')) {
    let still = '';
    try {
      const canvas = Object.assign(document.createElement('canvas'), { width: video.videoWidth, height: video.videoHeight });
      if (canvas.width && canvas.height) { canvas.getContext('2d').drawImage(video, 0, 0); still = canvas.toDataURL('image/jpeg', 0.85); }
    } catch {}
    consider(video, still || (video.poster ? new URL(video.poster, location.href).href : ''));
  }
  for (const element of [...document.body.querySelectorAll('*')].slice(0, 3000)) {
    const url = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(element).backgroundImage || '')?.[1];
    if (url) consider(element, new URL(url, location.href).href);
  }
  // Animated banners stack several layers (background, text that fades in, logo); the largest single layer can be one
  // half-built piece (live check 2026-12-01: Schwab's banner came out as "There's a more" on white). The frame as it
  // looks now is rebuilt by drawing every visible layer at its place, in stacking order, with its opacity. A layer from
  // another site taints the canvas; then the single layers above are used instead.
  const composite = (() => {
    try {
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(area.width), height: Math.round(area.height) });
      if (canvas.width < 40 || canvas.height < 30) return '';
      const context = canvas.getContext('2d');
      const page = getComputedStyle(document.body).backgroundColor;
      context.fillStyle = /rgba\(0, 0, 0, 0\)|transparent/.test(page) ? '#fff' : page;
      context.fillRect(0, 0, canvas.width, canvas.height);
      const opacity = element => {
        let value = 1;
        for (let e = element; e && e.nodeType === 1 && value > 0.05; e = e.parentElement) {
          const style = getComputedStyle(e);
          if (style.display === 'none' || style.visibility === 'hidden') return 0;
          value *= parseFloat(style.opacity);
        }
        return value;
      };
      const layers = [...document.body.querySelectorAll('*')].slice(0, 3000).map((element, order) => ({ element, order,
        z: parseInt(getComputedStyle(element).zIndex, 10) || 0 })).sort((a, b) => a.z - b.z || a.order - b.order);
      let drawn = 0;
      for (const { element } of layers) {
        if (googleChrome(element)) continue;
        const r = element.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= area.width || r.top >= area.height) continue;
        const media = (element instanceof HTMLImageElement && element.complete && element.naturalWidth) || element instanceof HTMLCanvasElement ||
          (element instanceof HTMLVideoElement && element.readyState >= 2);
        const fill = getComputedStyle(element).backgroundColor;
        const filled = !/rgba\(0, 0, 0, 0\)|transparent/.test(fill);
        if (!media && !filled) continue;
        const alpha = opacity(element);
        if (alpha <= 0.05) continue;
        context.globalAlpha = alpha;
        if (filled) { context.fillStyle = fill; context.fillRect(r.left, r.top, r.width, r.height); }
        if (media) { context.drawImage(element, r.left, r.top, r.width, r.height); drawn++; }
      }
      context.globalAlpha = 1;
      return drawn ? canvas.toDataURL('image/png') : '';
    } catch {
      return '';
    }
  })();
  // The rebuilt frame comes first; the blank check in the background still rejects it if nothing showed.
  if (composite) images.push({ src: composite, pixels: area.width * area.height + 1 });
  return { lines, landing, clicked, images: images.sort((a, b) => b.pixels - a.pixels).slice(0, 4), ...googleAdsSignals(document) };

  // Ads bought through Google Ads carry Google's own ad badge (the AdChoices/"Why this ad" button, abg) and click
  // through Google's tracker with the advertiser in adurl=. Other networks filling a Google slot (Amazon, Criteo)
  // render their own creative without Google's badge.
  function googleAdsSignals(root) {
    const tracker = [...root.querySelectorAll('a[href]')].some(anchor => {
      try {
        const url = new URL(anchor.href);
        return (/(?:^|\.)(?:doubleclick\.net|googleadservices\.com)$/i.test(url.hostname) && url.searchParams.has('adurl')) ||
          ['gad_source', 'gclid', 'gbraid', 'wbraid'].some(key => url.searchParams.has(key));
      } catch { return false; }
    });
    const badge = Boolean(root.querySelector('#abgc, #abgcp, #abgb, [id^="abg"], .abgc, .abgcp, #cbb'));
    return { tracker, badge };
  }
}

// Crop the tab screenshot to the ad's rectangle: a 720 px image for the panel, Nano and Gemini.
async function cropScreenshot(dataUrl, rect, viewport) {
  if (!dataUrl || !rect || !viewport?.width) return null;
  const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  try {
    const scale = bitmap.width / viewport.width;
    const x = Math.max(0, rect.x), y = Math.max(0, rect.y);
    const right = Math.min(viewport.width, rect.x + rect.width), bottom = Math.min(viewport.height, rect.y + rect.height);
    const width = right - x, height = bottom - y;
    if (width < 40 || height < 30) return null;
    const crop = await createImageBitmap(bitmap, Math.round(x * scale), Math.round(y * scale),
      Math.round(width * scale), Math.round(height * scale));
    try {
      const image = await encodeJpeg(crop, 720);
      return image ? { image } : null;
    } finally {
      crop.close();
    }
  } finally {
    bitmap.close();
  }
}

// An image that is almost entirely white or black shows nothing: an empty or transparent canvas (laid on white
// here), an unloaded frame. A flat coloured creative still counts.
function blank(pixels) {
  const step = Math.max(4, Math.floor(pixels.length / 4 / 4000) * 4);
  let n = 0, sum = 0, squares = 0;
  for (let i = 0; i < pixels.length; i += step) {
    const value = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    n++; sum += value; squares += value * value;
  }
  const mean = sum / n;
  return n > 0 && squares / n - mean ** 2 < 16 && (mean > 245 || mean < 10);
}

// A JPEG data URL of at most cap pixels on its longer side, or null when the image is blank.
async function encodeJpeg(bitmap, cap) {
  const scale = Math.min(1, cap / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (blank(context.getImageData(0, 0, canvas.width, canvas.height).data)) return null;
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 })).arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return 'data:image/jpeg;base64,' + btoa(binary);
}
