// Nano ad-description QA runner. Open the Vite dev server at /qa/nano-ad/ in Chrome with Gemini Nano and run:
//   await (await import('/qa/nano-ad/run.js')).run()
// Each ad goes through the extension's own path: the ad frame's text (when the ad has any), then adBriefingPrompt with
// the image to real Gemini Nano, then checkAdBriefing. "Plain" sends the image with no text at all.
import { adBriefingModel } from '../../src/inference.js';
import { adBriefingPrompt, checkAdBriefing } from '../../src/prompt.mjs';
import { adTextRecord, frameRoles } from '../../src/ad-text.mjs';
import { cases as captured } from './cases.mjs';

async function dataUrl(url) {
  const blob = await (await fetch(url)).blob();
  // Re-encode as JPEG, as the extension does, so Nano sees the same kind of input.
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0);
  const jpeg = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
  return new Promise(resolve => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(jpeg); });
}

async function allCases() {
  const meta = await (await fetch('/qa/nano-ad/adimagenet/meta.json')).json();
  const labels = await (await fetch('/qa/nano-ad/adimagenet/labels.json')).json();
  return [
    ...captured.map(c => ({ ...c, source: 'captured', url: '/qa/nano-ad/images/' + c.image })),
    ...meta.map(m => ({ id: m.id, kind: 'AdImageNet ' + m.dimensions, source: 'AdImageNet', url: '/qa/nano-ad/adimagenet/' + m.file,
      // The dataset's own text (Google Vision) stands in for the ad's frame text, noise and all.
      landing: '', frameText: m.text.split('\n').map(text => ({ text: text.trim(), box: { x: 0.1, y: 0.1, width: 0.8, height: 0.1 } })).filter(l => l.text),
      must: labels[m.id], mustNot: [], numbers: null, truthText: m.text }))
  ];
}

async function describe(adText, image, landing) {
  const t = performance.now();
  const result = await adBriefingModel().generateContent([adBriefingPrompt(adText, true, landing),
    { inlineData: { mimeType: 'image/jpeg', data: image.split(',')[1] } }]);
  return { raw: JSON.parse(result.response.text()).description || '', ms: Math.round(performance.now() - t) };
}

// Two modes, both with the ad image: frame text (the extension since OCR was removed) and plain Nano. The four-mode
// results with OCR are kept in RESULTS.md (2026-11-30).
export async function run({ only = null } = {}) {
  const out = [];
  window.__qa = out;
  for (const c of await allCases()) {
    if (only && !only.includes(c.id)) continue;
    const row = { id: c.id, kind: c.kind, source: c.source };
    try {
      const image = await dataUrl(c.url);
      const frame = frameRoles(c.frameText, c.landing);
      const frameOnly = adTextRecord(frame);
      row.frameText = frameOnly.map(line => line.text);
      for (const [mode, text, landing] of [['frame', frameOnly, c.landing], ['plain', [], '']]) {
        const r = await describe(text, image, landing);
        row[mode] = { raw: r.raw, ms: r.ms, checked: checkAdBriefing({ description: r.raw })?.description || '' };
      }
    } catch (error) {
      row.error = String(error.message || error);
    }
    row.case = { must: c.must, mustNot: c.mustNot, numbers: c.numbers, truthText: c.truthText || '' };
    out.push(row);
  }
  return out.length;
}
