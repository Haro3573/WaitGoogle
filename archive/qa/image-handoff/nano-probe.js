// QA: does Gemini Nano read the image? Runs the production Nano call alone (no OCR merge) on saved capture
// JPEGs and on a blank gray control of the same size. Usage in the harness console:
// (await import('/qa/image-handoff/nano-probe.js')).run(ids, 'nano-probe.json')
import { imageEvidenceModel } from '../../src/inference.js';
import { textLocationHint, textTypePrompt } from '../../src/image-evidence.mjs';

export const state = { done: false, rows: [] };

async function dataUrlOf(id) {
  const blob = await (await fetch('/qa/image-handoff/.local/' + id + '-captured.jpg')).blob();
  return new Promise(resolve => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(blob); });
}

async function grayLike(dataUrl) {
  const img = new Image(); img.src = dataUrl; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.88);
}

async function nano(dataUrl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('timeout')), 45000);
  const t = performance.now();
  try {
    const result = await Promise.race([
      imageEvidenceModel({ signal: controller.signal }).generateContent([
        { text: textTypePrompt + textLocationHint },
        { inlineData: { mimeType: 'image/jpeg', data: dataUrl.split(',')[1] } }]),
      new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(controller.signal.reason)))
    ]);
    return { raw: result.response.text(), ms: Math.round(performance.now() - t) };
  } catch (error) {
    controller.abort();
    return { error: String(error.message || error), ms: Math.round(performance.now() - t) };
  } finally { clearTimeout(timer); }
}

export async function run(ids, name) {
  state.done = false; state.rows = [];
  for (const id of ids) {
    const image = await dataUrlOf(id);
    state.rows.push({ id, real: await nano(image), gray: await nano(await grayLike(image)) });
  }
  await fetch('http://127.0.0.1:8766/' + name, { method: 'POST', body: JSON.stringify(state.rows, null, 1) });
  state.done = true;
  return state.rows.map(r => r.id + ' ' + (r.real.error || r.real.ms) + ' / gray ' + (r.gray.error || r.gray.ms));
}

// Negative controls with OCR as well: gray, white, and a heavy blur of real ads (text present but unreadable).
import { readAdText } from '../../src/ocr.js';
async function variant(dataUrl, kind) {
  const img = new Image(); img.src = dataUrl; await img.decode();
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d');
  if (kind === 'blur') { g.filter = `blur(${Math.round(c.width / 60)}px)`; g.drawImage(img, 0, 0); }
  else { g.fillStyle = kind === 'white' ? '#fff' : '#808080'; g.fillRect(0, 0, c.width, c.height); }
  return c.toDataURL('image/jpeg', 0.88);
}
export async function negatives(specs, name) {
  state.done = false; state.rows = [];
  for (const [id, kind] of specs) {
    const image = await variant(await dataUrlOf(id), kind);
    let ocrLines = []; try { ocrLines = await readAdText(image); } catch (e) { ocrLines = [{ error: String(e) }]; }
    state.rows.push({ id, kind, ocrLines, nano: await nano(image) });
  }
  await fetch('http://127.0.0.1:8766/' + name, { method: 'POST', body: JSON.stringify(state.rows, null, 1) });
  state.done = true;
  return state.rows.length;
}
