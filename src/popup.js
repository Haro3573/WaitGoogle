// The toolbar popup: a compact card of the last ad clicked (its picture, a few text lines, Gemini Nano's picture line
// from the background run, and the advertiser site). Approving and the conversation stay in the side panel, which the
// button opens (a click in the extension's own popup may open it).
const el = id => document.getElementById(id);

let current;
let refresh;
function show({ offer, nano }) {
  current = { offer };
  const ad = offer?.ad;
  el('empty').hidden = Boolean(ad);
  el('card').hidden = !ad;
  el('open').textContent = ad ? 'Ask Gemini about this ad' : 'Open Ad\'I';
  el('sends').hidden = !ad;
  el('open').disabled = false;
  if (!ad) return;
  // The button waits for Gemini Nano, so Gemini gets the picture line too. Nano starts right after the capture; for
  // the first few seconds there may be no record of it yet. If Nano fails or is not available, the button turns on.
  const ours = nano?.offerId === offer.id;
  const waiting = Boolean(ad.image) && (ours ? nano.state === 'reading' : Date.now() - (offer.at || 0) < 3000) &&
    Date.now() - (offer.at || 0) < 75000;
  el('open').disabled = waiting;
  // One refresh timer at a time while waiting.
  clearTimeout(refresh);
  if (waiting) refresh = setTimeout(async () => show(await chrome.storage.session.get(['offer', 'nano'])), 1000);
  el('image').hidden = !ad.image;
  if (ad.image) el('image').src = ad.image;
  const lines = (ad.frameText || []).map(line => String(line.text || '').trim()).filter(Boolean).slice(0, 3);
  el('text').replaceChildren(...lines.map(text => Object.assign(document.createElement('li'), { textContent: text })));
  el('text').hidden = !lines.length;
  const ready = nano?.offerId === offer.id && nano.state === 'done' && nano.briefing?.description;
  el('picture').hidden = !ready;
  el('picture').textContent = ready ? 'Gemini Nano · Picture: ' + nano.briefing.description : '';
  el('note').textContent = !ad.image || ready ? ''
    : waiting ? 'Gemini Nano is reading the picture on this device… The button turns on when it is done.'
    : 'Open Ad\'I to read the picture.';
  el('site').textContent = ad.landing ? 'Leads to ' + ad.landing : '';
}

chrome.action.setBadgeText({ text: '' }).catch(() => {});
const stored = await chrome.storage.session.get(['offer', 'nano']);
show(stored);
chrome.storage.session.onChanged.addListener(async changes => {
  if (changes.offer || changes.nano) show(await chrome.storage.session.get(['offer', 'nano']));
});

// Chrome lets the panel open only straight from the click, so the window is looked up before it.
const { id: windowId } = await chrome.windows.getCurrent();
// With an ad, the button is the shopper's go-ahead to send it: the panel asks Gemini as soon as it opens and the ad
// is read. Without one, it only opens the panel.
el('open').onclick = () => {
  chrome.sidePanel.open({ windowId }).then(() => self.close(), console.error);
  // Tagged with this window: with panels open in several windows, only this window's panel may send (live test
  // 2026-12-01: an already-open panel in another window took the request).
  if (current?.offer?.ad) chrome.storage.session.set({ autoAsk: { offerId: current.offer.id, windowId, at: Date.now() } }).catch(console.error);
};
