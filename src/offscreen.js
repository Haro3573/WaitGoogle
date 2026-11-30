// A hidden extension page the background opens so Gemini Nano can read the clicked ad's picture right after the
// click, before the shopper opens the side panel (a service worker cannot run it). Results go back to the background,
// which keeps them for the panel. A newer ad cancels the run for an older one.
import { describePicture } from './describe.js';

let running;

chrome.runtime.onMessage.addListener(message => {
  const request = message?.nanoRequest;
  if (!request) return;
  running?.abort();
  const controller = running = new AbortController();
  const lines = [];
  const report = (state, extra = {}) => chrome.runtime.sendMessage({ nanoResult: {
    offerId: request.offerId, state, trace: lines.join('\n'), ...extra } }).catch(() => {});
  describePicture({ ...request, signal: controller.signal, trace: line => { lines.push(line); report('reading'); } })
    .then(result => {
      if (result.cancelled) return;
      report(result.briefing ? 'done' : 'failed', { briefing: result.briefing, unavailable: Boolean(result.unavailable) });
    })
    .catch(error => { lines.push('Gemini Nano failed: ' + error.message); report('failed', { unavailable: true }); })
    .finally(() => { if (running === controller) running = undefined; });
});
