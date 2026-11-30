// QA: OCR at capture size (720 px cap) versus a higher-resolution copy of the same source asset.
import { readAdText } from '../../src/ocr.js';
async function encode(url, cap) {
  const blob = await (await fetch(url)).blob();
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, cap / Math.max(bitmap.width, bitmap.height));
  const c = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bitmap, 0, 0, c.width, c.height);
  const out = await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
  return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(out); });
}
export async function run(pairs, caps, name) {
  const rows = [];
  for (const [id, src] of pairs) {
    const row = { id };
    for (const cap of caps) { const t = performance.now(); row['ocr' + cap] = await readAdText(await encode('/qa/image-handoff/.local/' + src, cap)); row['ms' + cap] = Math.round(performance.now() - t); }
    rows.push(row);
  }
  await fetch('http://127.0.0.1:8766/' + name, { method: 'POST', body: JSON.stringify(rows) });
  return rows.map(r => r.id + ' ' + caps.map(c => r['ms' + c]).join('/'));
}
