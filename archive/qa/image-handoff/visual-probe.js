// QA: the visuals-only Nano reading on saved capture JPEGs. Usage in the harness console:
// (await import('/qa/image-handoff/visual-probe.js')).run(ids, 'visual-probe.json')
import { visualModel, photoMetadataModel } from '../../src/inference.js';
import { visualPrompt, photoMetadataPrompt } from '../../src/image-evidence.mjs';
const variants = { visual: [visualModel, visualPrompt], metadata: [photoMetadataModel, photoMetadataPrompt] };

async function dataUrlOf(id) {
  const blob = await (await fetch('/qa/image-handoff/.local/' + id + '-captured.jpg')).blob();
  return new Promise(resolve => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(blob); });
}
export async function run(ids, name, runs = 2, variant = 'visual') {
  const [model, prompt] = variants[variant];
  const rows = [];
  for (const id of ids) {
    const image = await dataUrlOf(id);
    for (let n = 1; n <= runs; n++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('timeout')), 45000);
      const t = performance.now();
      try {
        const result = await model({ signal: controller.signal }).generateContent([
          { text: prompt }, { inlineData: { mimeType: 'image/jpeg', data: image.split(',')[1] } }]);
        rows.push({ id, run: n, raw: result.response.text(), ms: Math.round(performance.now() - t) });
      } catch (error) {
        rows.push({ id, run: n, error: String(error.message || error) });
      } finally { clearTimeout(timer); }
    }
  }
  await fetch('http://127.0.0.1:8766/' + name, { method: 'POST', body: JSON.stringify(rows, null, 1) });
  return rows.length;
}
