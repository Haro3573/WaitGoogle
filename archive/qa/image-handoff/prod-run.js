// QA: runs the extension's production text pipeline (src/panel.js steps) on saved capture JPEGs.
// Usage in the harness page console: (await import('/qa/image-handoff/prod-run.js')).run(ids, 'out.json')
import { readAdText } from '../../src/ocr.js';
import { imageEvidenceModel } from '../../src/inference.js';
import { readImageEvidence, textLocationHint, textRetryHint, textTypePrompt } from '../../src/image-evidence.mjs';
import { briefFromOcrOnly, corroborateNano, dropUnsupported, locateFromOcr, mergeOcrSpans } from '../../src/ad-text.mjs';

export const state = { done: false, rows: [] };

async function dataUrlOf(id) {
  const blob = await (await fetch('/qa/image-handoff/.local/' + id + '-captured.jpg')).blob();
  return new Promise(resolve => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsDataURL(blob); });
}

export async function run(ids, name, { timeoutMs = 30000 } = {}) {
  state.done = false; state.rows = [];
  for (const id of ids) {
    const dataUrl = await dataUrlOf(id);
    const row = { id, attempts: [] };
    const start = performance.now();
    try { row.ocrLines = await readAdText(dataUrl); } catch (error) { row.ocrErr = String(error); row.ocrLines = []; }
    row.ocrMs = Math.round(performance.now() - start);
    let brief;
    for (const attempt of [1, 2]) {
      const retry = attempt === 2;
      const t = performance.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs);
      try {
        const result = await Promise.race([
          imageEvidenceModel({ signal: controller.signal, retry }).generateContent([
            { text: textTypePrompt + textLocationHint + (retry ? textRetryHint : '') },
            { inlineData: { mimeType: 'image/jpeg', data: dataUrl.split(',')[1] } }]),
          new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(controller.signal.reason)))
        ]);
        clearTimeout(timer);
        row.nanoRaw = result.response.text();
        const nano = JSON.parse(row.nanoRaw);
        brief = { visibleText: nano.visibleText || [], visualDetails: (nano.productTypes || []).map(type => 'Pictured product type: ' + type), uncertainties: nano.uncertainties || [] };
        row.attempts.push('ok ' + Math.round(performance.now() - t));
        break;
      } catch (error) {
        clearTimeout(timer); controller.abort();
        row.attempts.push(String(error.message || error) + ' ' + Math.round(performance.now() - t));
      }
    }
    const check = brief && corroborateNano(brief, row.ocrLines);
    row.ratio = check?.ratio;
    const merged = brief && check.trusted ? mergeOcrSpans(locateFromOcr(brief, dropUnsupported(check)), row.ocrLines) : briefFromOcrOnly(row.ocrLines);
    row.fallback = !brief || !check.trusted;
    row.raw = JSON.stringify(merged);
    row.final = readImageEvidence(row.raw).evidence.visibleText;
    row.ms = Math.round(performance.now() - start);
    state.rows.push(row);
  }
  await fetch('http://127.0.0.1:8766/' + name, { method: 'POST', body: JSON.stringify(state.rows, null, 1) });
  state.done = true;
  return state.rows.map(r => r.id + ' ' + r.ms + ' ' + r.attempts.join(' / '));
}
