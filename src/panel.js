import './panel.css';
import { localModel, sendApprovedText } from './inference';
import { describePicture } from './describe.js';
import { adMessage, adWordsOf, briefingLines, cleanPageUrl, focusPageText } from './prompt.mjs';
import { extractPageText, PAGE_TEXT_LIMIT } from './page-text.js';
import { adTextRecord, frameRoles } from './ad-text.mjs';
import { enableWatch, watchEnabled } from './watch.js';

const el = id => document.getElementById(id);
const status = text => { el('status').textContent = text; delete el('status').dataset.idle; };
const handoff = el('handoff');
const outgoing = el('outgoing');
const followUp = el('follow-up');

let offer;
let state;

// ---- What was captured: the ad ----

function list(target, items) {
  el(target).replaceChildren(...items.map(text => Object.assign(document.createElement('li'), { textContent: text })));
  el(target).hidden = !items.length;
}

function showAd() {
  const ad = offer?.ad;
  el('ad-image').hidden = !ad?.image;
  if (ad?.image) el('ad-image').src = ad.image;
  else el('ad-image').removeAttribute('src');
  el('ad').textContent = ad ? '' : 'Click a Google ad to begin.';
  // The welcome gives way to the thread once there is an ad.
  el('welcome').hidden = Boolean(ad);
  list('ad-text', (state?.adText || []).map(line => line.text + (line.role && line.role !== 'other' ? ' · ' + line.role : '')));
  el('ad-site').textContent = ad?.landing ? 'Leads to ' + ad.landing : '';
  list('ad-briefing', briefingLines(state?.briefing).map(line => 'Gemini Nano · ' + line));
}

function render() {
  showAd();
}

// ---- Reading on the device ----

// The ad's text: the exact text read from inside the ad frame, with roles from the ad's layout. Text that exists only
// inside the picture is read by Gemini Nano from the image itself. QA 2026-11-30 (qa/nano-ad/RESULTS.md): image-only
// Nano mentioned 96% of labelled facts against 100% with OCR (it misses some small-print brand names), but OCR noise
// leaked into the descriptions and OCR was the heaviest part of the extension, so it was removed.
async function readAd(current) {
  const ad = offer.ad;
  current.adText = adTextRecord(frameRoles(ad.frameText, ad.landing || ''));
  render();
}

// Gemini Nano says what the clicked ad's picture shows (src/describe.js). It normally runs in the background right
// after the click; the panel shows that result and its Diagnostics. The panel runs Nano itself only when no background
// run started for this ad, or Nano was not available there.
function nanoTrace(text) {
  el('nano-trace').textContent += text + '\n';
}

async function backgroundBriefing(current) {
  const started = Date.now();
  for (;;) {
    if (current !== state) return { done: true, briefing: null };
    const { nano } = await chrome.storage.session.get('nano');
    if (nano?.offerId === offer.id) {
      el('nano-trace').textContent = (nano.trace || '') + '\n';
      if (nano.state === 'done') return { done: true, briefing: nano.briefing };
      if (nano.state === 'failed') return { done: !nano.unavailable, briefing: null };
      if (Date.now() - started > 75000) return { done: true, briefing: null };
    } else if (Date.now() - started > 1500) {
      return { done: false };
    }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
}

async function describeAd(current) {
  const background = await backgroundBriefing(current);
  if (background.done) return background.briefing;
  if (current !== state) return null;
  el('nano-trace').textContent = '';
  const controller = new AbortController();
  current.nanoController = controller;
  try {
    const result = await describePicture({ image: offer.ad.image, frameText: offer.ad.frameText, landing: offer.ad.landing || '',
      signal: controller.signal, trace: nanoTrace });
    return result.briefing;
  } finally {
    current.nanoController = undefined;
  }
}

// The advertiser page the shopper is on now, when the background has not noted one: the current address of the tab
// the ad opened (or the ad's own tab after a same-tab click), if it is the advertiser's site and not the publisher's
// or a click tracker. Only its address is used; the page is not read on the device.
async function pageSource() {
  const { adTabs = [] } = await chrome.storage.session.get('adTabs');
  let publisher = '';
  try { publisher = new URL(offer.source).host; } catch {}
  for (const id of [...adTabs].reverse()) {
    const tab = await chrome.tabs.get(id).catch(() => null);
    try {
      const address = new URL(tab?.url || '');
      const host = address.hostname.replace(/^www\./i, '');
      // Only a page on the ad's own site counts: another tab from an earlier ad click must never stand in for it.
      const site = String(offer.ad?.landing || '').toLowerCase().replace(/^www\./, '');
      if (site && ![host, address.host.replace(/^www\./i, '')].some(h => h === site || h.endsWith('.' + site) || site.endsWith('.' + h))) continue;
      if (host && address.host !== publisher && !/(?:^|\.)(?:doubleclick\.net|googleadservices\.com|googlesyndication\.com|google\.com|pubmatic\.com)$|^(?:click|clk|track|trk|redirect)\d*\./i.test(host)) return { url: tab.url, tabId: id };
    } catch {}
  }
  return null;
}

// The advertiser page's own words, read in its tab (the live page the shopper sees) once it has loaded. Sent to
// Gemini only with the approved message.
async function readPage(source) {
  for (let i = 0; i < 20; i++) {
    const tab = await chrome.tabs.get(source.tabId).catch(() => null);
    if (!tab || tab.status === 'complete') break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  // The tab must still show the same page before and after reading; otherwise the text could be another page's.
  const same = async () => (await chrome.tabs.get(source.tabId).catch(() => null))?.url === source.url;
  if (!await same()) return '';
  const [result] = await chrome.scripting.executeScript({ target: { tabId: source.tabId }, func: extractPageText, args: [null, PAGE_TEXT_LIMIT] });
  return await same() ? result?.result || '' : '';
}

// The draft follows the readings as they arrive, but never overwrites the shopper's edits.
function draft(current) {
  if (current.sending || current.history.length) return;
  // The ad image goes with the opening message only if the shopper leaves this ticked; it is shown here first.
  el('attach-row').hidden = !offer.ad.image;
  if (offer.ad.image) el('send-image-preview').src = offer.ad.image;
  const page = cleanPageUrl(current.page?.url || offer.ad.page || '');
  el('page-row').hidden = !page;
  const withPage = el('send-page').checked;
  outgoing.value = adMessage({ adText: current.adText, briefing: current.briefing, landing: offer.ad.landing || '',
    page: withPage ? page : '',
    // Only the page parts about this ad, chosen with the ad's own words and Nano's picture line.
    pageText: withPage ? focusPageText(current.pageText, adWordsOf({ adText: current.adText, briefing: current.briefing, landing: offer.ad.landing || '' })) : '' });
  // The exact text that will be sent, shown before approval (code review 2026-12-01: it was hidden).
  el('sending-text').textContent = outgoing.value + (offer.ad.image && el('send-image').checked ? '\n[+ the ad image]' : '');
  // Approval only once everything is read, so a quick click never sends an incomplete draft.
  handoff.hidden = !current.ready;
}
el('send-page').onchange = () => state && draft(state);
el('send-image').addEventListener('change', () => state && draft(state));

async function prepare() {
  const current = state;
  if (!current || current.preparing || !offer?.ad) return;
  current.preparing = true;
  try {
    if (!current.adText) {
      status('Reading the ad you clicked on this device…');
      await readAd(current);
      if (current !== state) return;
      draft(current);
    }
    if (!current.page) {
      // The advertiser's tab may still be on its way (redirects, slow pages): look again for up to 4 seconds.
      for (let i = 0; i < 9 && !current.page && current === state; i++) {
        current.page = await pageSource().catch(() => null);
        if (!current.page) await new Promise(resolve => setTimeout(resolve, 500));
      }
      if (current.page) {
        status('Reading the advertiser page on this device…');
        current.pageText = await readPage(current.page).catch(() => '');
        const title = /^Title: (.*)$/m.exec(current.pageText)?.[1];
        el('ad-page').hidden = !current.pageText;
        el('ad-page').textContent = current.pageText ? 'Read from the page: ' + (title || cleanPageUrl(current.page.url)) : '';
      }
    }
    if (current !== state) return;
    if (!current.briefingTried) {
      current.briefingTried = true;
      if (offer.ad.image) status('Gemini Nano is reading the ad picture, on this device…');
      current.briefing = await describeAd(current);
      if (current !== state) return;
      render();
      draft(current);
    }
    current.ready = true;
    draft(current);
    status(current.briefing || !offer.ad.image ? 'Review what Gemini will receive, then approve.'
      : 'Gemini Nano could not read the ad picture; the ad text and image can still be sent. Review it, then approve.');
    autoAsk();
  } finally {
    current.preparing = false;
  }
}

function applyOffer(next) {
  chrome.action.setBadgeText({ text: '' }).catch(() => {});
  const isNew = next?.id !== offer?.id;
  offer = next;
  if (isNew) {
    state?.nanoController?.abort();
    state = next ? { history: [], preparing: false, sending: false } : undefined;
    handoff.hidden = true;
    followUp.hidden = true;
    el('ad-page').hidden = true;
    outgoing.value = '';
    el('question').value = '';
    el('conversation').replaceChildren();
  }
  render();
  if (next) prepare();
}

// ---- Controls ----

el('setup').onclick = async () => {
  try {
    el('setup').disabled = true;
    status('Checking Gemini Nano…');
    const progress = value => status('Downloading Gemini Nano… ' + Math.round(value * 100) + '%');
    await localModel().initializeDeviceModel(progress);
    status('Gemini Nano is ready.');
    if (state) prepare();
  } catch (error) {
    status(error.message);
  } finally {
    el('setup').disabled = false;
  }
};

async function refreshWatch() {
  const on = await watchEnabled().catch(() => false);
  el('watch').disabled = on;
  el('watch').textContent = on ? 'Reading Google ads you click' : 'Read Google ads when I click them';
  // The opening line follows the real setting; it never overwrites a status about an ad.
  if (!el('status').textContent || el('status').dataset.idle) {
    status(on ? 'Click any Google ad; it is read on this device.' : 'Turn on Ad\'I, then click a Google ad.');
    el('status').dataset.idle = '1';
  }
}
el('watch').onclick = async () => {
  try {
    status(await enableWatch() ? 'Ready. Click any Google ad; it is read on this device.' : 'Permission declined.');
  } catch (error) {
    status(error.message);
  }
  refreshWatch();
};
refreshWatch();

// WebMCP (experimental): offers the clicked ad to the browser's AI agent as a read-only tool, only in the tab the ad
// was clicked in or the tab it opened. Off by default. It needs click reading (the all-sites permission) first.
chrome.storage.local.get('webmcpEnabled').then(({ webmcpEnabled }) => { el('webmcp').checked = Boolean(webmcpEnabled); });
el('webmcp').onchange = async () => {
  const on = el('webmcp').checked;
  if (on && !await watchEnabled().catch(() => false)) {
    el('webmcp').checked = false;
    status('Turn on "Read Google ads when I click them" first.');
    return;
  }
  const result = await chrome.runtime.sendMessage({ setWebMCP: on }).catch(error => ({ error: error.message }));
  if (result?.error) { el('webmcp').checked = !on; status(result.error); return; }
  status(on ? 'Gemini in Chrome can now ask about the ad you clicked, in that ad\'s tabs, on pages opened or reloaded from now (WebMCP must be supported by Chrome).'
    : 'Browser agents can no longer ask Ad\'I about your ads.');
};

el('demo').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('demo/ad.html') });
el('cancel').onclick = () => {
  if (!state || state.sending) return;
  handoff.hidden = true;
  status('Opening request cancelled.');
};

// Your messages as bubbles; Gemini's replies as text with light formatting (paragraphs, - and 1. lists, **bold**),
// built as DOM nodes, never as HTML, so nothing in a reply can run or inject markup.
function inline(target, text) {
  // Bold spans (**x**, ***x***, __x__); any marker left over (unpaired, or spanning a list number) is dropped, so no
  // raw ** reaches the reader (live test 2026-12-01).
  text.replace(/\*{3}([^*]+)\*{3}/g, '**$1**').replace(/__([^_]+)__/g, '**$1**').split(/(\*\*[^*]+?\*\*)/).forEach(part => {
    if (/^\*\*[^*]+?\*\*$/.test(part)) target.append(Object.assign(document.createElement('strong'), { textContent: part.slice(2, -2).trim() }));
    else if (part) target.append(document.createTextNode(part.replace(/\*\*/g, '').replace(/(^|\s)\*(\S[^*]*)\*/g, '$1$2')));
  });
}
function formatted(text) {
  const box = document.createElement('div');
  let list = null;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    // "**1. Price:**" style headings count as list items too.
    const bullet = /^(?:\*\*)?(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (bullet) {
      const number = /^(?:\*\*)?(\d+)[.)]/.exec(line)?.[1];
      const ordered = Boolean(number);
      if (!list || (list.tagName === 'OL') !== ordered) {
        box.append(list = document.createElement(ordered ? 'ol' : 'ul'));
        // Gemini's own numbering is kept: numbered headings split by paragraphs went 1., 1., 1. (recheck 2026-12-01).
        if (ordered) list.start = Number(number);
      }
      const item = document.createElement('li');
      inline(item, bullet[1]);
      list.append(item);
      continue;
    }
    list = null;
    if (!line) continue;
    const paragraph = document.createElement('p');
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) paragraph.append(Object.assign(document.createElement('strong'), { textContent: heading[1] }));
    else inline(paragraph, line);
    box.append(paragraph);
  }
  return box;
}
function addMessage(label, text) {
  const message = document.createElement('div');
  if (label === 'You') {
    message.className = 'msg-user';
    message.textContent = text;
  } else {
    message.className = 'msg-model';
    const mark = Object.assign(document.createElement('span'), { className: 'spark' });
    mark.setAttribute('aria-hidden', 'true');
    const body = formatted(text);
    body.setAttribute('aria-label', label);
    message.append(mark, body);
  }
  el('conversation').append(message);
  message.scrollIntoView({ block: 'end', behavior: 'smooth' });
}

// Errors in plain words: offline and rate limits are common in live use; the raw message stays in the console.
function friendlyError(error) {
  const message = String(error?.message || error);
  console.warn('Gemini request failed:', message);
  if (!navigator.onLine || /failed to fetch|network|ERR_INTERNET|offline/i.test(message)) return 'You seem to be offline, or Gemini can\'t be reached. Check your connection, then try again.';
  if (/429|quota|rate/i.test(message)) return 'Gemini is busy right now (too many requests). Wait a minute, then try again.';
  if (/App Check/i.test(message)) return message;
  return 'Gemini could not answer: ' + message.replace(/^AI: /, '').slice(0, 160);
}

async function talkToGemini(text, opening) {
  const current = state;
  if (!current || current.sending) return;
  // The opening message may be the ad image alone (an image ad whose text Nano could not describe).
  const image = opening && el('send-image').checked && !el('attach-row').hidden ? offer?.ad?.image : '';
  const hasImage = image?.startsWith('data:image/jpeg;base64,');
  if (!text.trim() && !hasImage) return;
  current.sending = true;
  const form = opening ? handoff : followUp;
  form.querySelectorAll('button, textarea').forEach(control => { control.disabled = true; });
  status('Waiting for Gemini…');
  try {
    const parts = text.trim() ? [{ text }] : [];
    if (hasImage) {
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: image.slice('data:image/jpeg;base64,'.length) } });
    }
    const reply = await sendApprovedText(parts, current.history);
    if (current !== state) return;
    if (!reply.trim()) throw new Error('Gemini returned an empty answer. Try again.');
    current.history.push({ role: 'user', parts }, { role: 'model', parts: [{ text: reply }] });
    if (!opening) addMessage('You', text);
    addMessage('Gemini', reply);
    outgoing.value = '';
    el('question').value = '';
    handoff.hidden = true;
    followUp.hidden = false;
    status('Gemini replied. Ask about the ad.');
  } catch (error) {
    if (current === state) status(friendlyError(error));
  } finally {
    current.sending = false;
    form.querySelectorAll('button, textarea').forEach(control => { control.disabled = false; });
  }
}

// "Ask Gemini about this ad" in the toolbar popup is the shopper's approval for this ad: once the ad is read, the
// panel sends exactly what it shows (and the image, unless the shopper unticks it first) without a second click.
// The window this panel belongs to: the request is only for the panel in the window where the popup was clicked.
const panelWindow = chrome.windows.getCurrent().then(window => window.id).catch(() => undefined);
async function autoAsk() {
  const current = state;
  if (!current?.ready || current.sending || current.history.length || handoff.hidden) return;
  const { autoAsk: wanted } = await chrome.storage.session.get('autoAsk');
  // A request older than a minute (the panel failed to open, or opened much later) is not acted on.
  if (!wanted || wanted.offerId !== offer?.id || wanted.windowId !== await panelWindow || Date.now() - (wanted.at || 0) > 60000 || current !== state) return;
  await chrome.storage.session.remove('autoAsk');
  talkToGemini(outgoing.value, true);
}

handoff.onsubmit = event => {
  event.preventDefault();
  talkToGemini(outgoing.value, true);
};
el('question').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); followUp.requestSubmit(); }
});
el('question').addEventListener('input', () => {
  el('question').style.height = 'auto';
  el('question').style.height = el('question').scrollHeight + 'px';
});
followUp.onsubmit = event => {
  event.preventDefault();
  talkToGemini(el('question').value, false);
};

const initial = await chrome.storage.session.get('offer');
chrome.storage.session.onChanged.addListener(changes => {
  if (changes.offer) applyOffer(changes.offer.newValue);
  if (changes.autoAsk?.newValue) autoAsk();
  if (changes.captureError?.newValue) status(changes.captureError.newValue.message);
  if (changes.trace) el('trace').textContent = (changes.trace.newValue || []).join('\n');
});
el('trace').textContent = ((await chrome.storage.session.get('trace')).trace || []).join('\n');
applyOffer(initial.offer);
