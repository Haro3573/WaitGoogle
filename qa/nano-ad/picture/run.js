// Picture-only Nano QA: picture-first AdImageNet ads with little or no text. Each ad goes through the extension's
// own path for an image ad with no frame text: adBriefingPrompt([]) with the image, the what_the_picture_shows schema,
// then checkAdBriefing. Open the Vite dev server at /qa/nano-ad/ in Chrome with Gemini Nano and run:
//   await (await import('/qa/nano-ad/picture/run.js')).run()
// Results collect in window.__picture; each call has a 40 s limit so one stall does not hold the run.
import { adBriefingModel } from '../../../src/inference.js';
import { adBriefingPrompt, checkAdBriefing } from '../../../src/prompt.mjs';

async function jpeg(url) {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob());
  const scale = Math.min(1, 720 / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
  return new Promise(resolve => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(blob); });
}

export async function run({ only = null } = {}) {
  const cases = await (await fetch('/qa/nano-ad/picture/cases.json')).json();
  const out = window.__picture = [];
  for (const c of cases) {
    if (only && !only.includes(c.id)) continue;
    const row = { id: c.id };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('timeout 40 s')), 40000);
    const started = performance.now();
    try {
      const image = await jpeg('/qa/nano-ad/picture/' + c.file);
      const result = await Promise.race([
        adBriefingModel({ signal: controller.signal }).generateContent([adBriefingPrompt([]),
          { inlineData: { mimeType: 'image/jpeg', data: image.split(',')[1] } }]),
        new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(controller.signal.reason)))
      ]);
      row.raw = JSON.parse(result.response.text()).what_the_picture_shows || '';
      row.kept = checkAdBriefing({ description: row.raw })?.description || '';
    } catch (error) {
      row.error = String(error?.message || error);
    }
    row.s = +((performance.now() - started) / 1000).toFixed(1);
    clearTimeout(timer);
    out.push(row);
  }
  return out.length;
}
