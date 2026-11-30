// Gemini Nano says what the clicked ad's picture shows. Shared by the background (offscreen) run that starts right
// after the click, and the panel, which runs it itself only when no background result comes.
// An ad without a picture needs no Nano call: its text is already exact. The answer is cleaned in code. A stalled
// call is cancelled and retried once. trace() receives the Diagnostics lines: the exact prompt, the raw answer with
// its time, failures, and what the check kept.
import { adBriefingModel } from './inference';
import { adBriefingPrompt, checkAdBriefing } from './prompt.mjs';
import { adTextRecord, frameRoles } from './ad-text.mjs';

export async function describePicture({ image, frameText = [], landing = '', signal, trace = () => {} }) {
  if (!image?.startsWith('data:image/jpeg;base64,')) {
    trace('Gemini Nano: skipped (the ad has no picture)');
    return { briefing: null, skipped: true };
  }
  const adText = adTextRecord(frameRoles(frameText, landing));
  const parts = [adBriefingPrompt(adText),
    { inlineData: { mimeType: 'image/jpeg', data: image.slice('data:image/jpeg;base64,'.length) } }];
  trace('Gemini Nano prompt (with the ad image, ' + Math.round(image.length * 0.75 / 1024) + ' KB JPEG; answer field what_the_picture_shows):\n' + parts[0]);
  let unavailable = false;
  for (const attempt of [1, 2]) {
    if (signal?.aborted) return { briefing: null, cancelled: true };
    const controller = new AbortController();
    const cancel = () => controller.abort(new Error('cancelled'));
    signal?.addEventListener('abort', cancel, { once: true });
    const started = performance.now();
    const timer = setTimeout(() => controller.abort(new Error('Gemini Nano took too long.')), 30000);
    try {
      const result = await Promise.race([
        adBriefingModel({ signal: controller.signal }).generateContent(parts),
        new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(controller.signal.reason)))
      ]);
      const raw = result.response.text();
      const checked = checkAdBriefing({ description: JSON.parse(raw).what_the_picture_shows });
      trace('Gemini Nano answer, attempt ' + attempt + ', ' + ((performance.now() - started) / 1000).toFixed(1) + ' s (raw):\n' + raw);
      trace('Kept after the check: ' + (checked?.description || '(nothing)'));
      return { briefing: checked };
    } catch (error) {
      controller.abort();
      if (signal?.aborted) return { briefing: null, cancelled: true };
      const message = String(error?.message || error);
      // Nano missing in this context (not downloaded, or not offered here): another context may still have it.
      unavailable = /unavailable|not available|not supported|LanguageModel|on-device model/i.test(message) && !/too long/.test(message);
      trace('Gemini Nano attempt ' + attempt + ' failed after ' + ((performance.now() - started) / 1000).toFixed(1) + ' s: ' + message);
      if (unavailable) break;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  }
  return { briefing: null, unavailable };
}
