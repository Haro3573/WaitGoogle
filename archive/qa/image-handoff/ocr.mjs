// QA prototype: on-device OCR with bundled Tesseract.js (no network), then Nano assigns roles and describes visuals.
import { createWorker } from 'tesseract.js';

let worker;
async function ocrWorker() {
  return worker ??= await createWorker('eng', 1, {
    workerPath: '/node_modules/tesseract.js/dist/worker.min.js',
    corePath: '/node_modules/tesseract.js-core',
    langPath: '/node_modules/@tesseract.js-data/eng/4.0.0_best_int',
    workerBlobURL: false
  });
}

// Returns OCR text blocks [{text, confidence}] from a 2x upscale of the capture JPEG.
// Two sparse-text passes (normal and inverted, for light-on-dark text); nearby lines are regrouped into blocks.
export async function readLines(blob, { minConfidence = 60, psm = '11', scale = 2 } = {}) {
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width * scale, bitmap.height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const normal = await canvas.convertToBlob({ type: 'image/png' });
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = 255 - pixels.data[i]; pixels.data[i + 1] = 255 - pixels.data[i + 1]; pixels.data[i + 2] = 255 - pixels.data[i + 2];
  }
  context.putImageData(pixels, 0, 0);
  const inverted = await canvas.convertToBlob({ type: 'image/png' });
  const ocr = await ocrWorker();
  await ocr.setParameters({ tessedit_pageseg_mode: psm });
  const found = [];
  for (const image of [normal, inverted]) {
    const { data } = await ocr.recognize(image, {}, { blocks: true });
    for (const line of (data.blocks || []).flatMap(block => block.paragraphs.flatMap(paragraph => paragraph.lines))) {
      const text = line.text.replace(/\s+/g, ' ').trim();
      if (line.confidence < minConfidence || (text.match(/[\p{L}\p{N}]/gu) || []).length < 2) continue;
      const { x0, y0, x1, y1 } = line.bbox;
      // The same text read in both passes: keep the more confident reading.
      const twin = found.find(other => Math.abs(other.y0 - y0) < (y1 - y0) / 2 && Math.abs(other.x0 - x0) < (y1 - y0));
      if (twin) { if (line.confidence > twin.confidence) Object.assign(twin, { text, confidence: line.confidence }); continue; }
      found.push({ text, confidence: line.confidence, x0, y0, x1, y1 });
    }
  }
  // Regroup lines that sit directly under one another with similar height and overlapping columns.
  found.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const blocks = [];
  for (const line of found) {
    const height = line.y1 - line.y0;
    const block = blocks.find(other => {
      const last = other.last;
      const lastHeight = last.y1 - last.y0;
      return line.y0 - last.y1 < 0.9 * lastHeight && line.y0 >= last.y0 + lastHeight / 2 &&
        Math.abs(height - lastHeight) < 0.2 * lastHeight && Math.abs(line.x0 - last.x0) < lastHeight && line.x0 < last.x1 && line.x1 > last.x0;
    });
    if (block) { block.text += ' ' + line.text; block.confidence = Math.min(block.confidence, line.confidence); block.last = line; }
    else blocks.push({ text: line.text, confidence: line.confidence, last: line });
  }
  return blocks.map(block => ({ text: block.text, confidence: Math.round(block.confidence) }));
}

export function lineRoleSchema(roles) {
  return {
    type: 'object',
    properties: {
      visualDetails: { type: 'array', items: { type: 'string' }, maxItems: 16 },
      lineRoles: { type: 'array', maxItems: 16, items: { type: 'object',
        properties: { line: { type: 'integer' }, role: { type: 'string', enum: roles } },
        required: ['line', 'role'], additionalProperties: false } },
      uncertainties: { type: 'array', items: { type: 'string' }, maxItems: 8 }
    },
    required: ['visualDetails', 'lineRoles', 'uncertainties'],
    additionalProperties: false
  };
}

export function ocrVisualPrompt(lines) {
  return 'Describe only what is clearly visible in this ad image. The printed text has already been read by OCR and is listed below as numbered lines. Treat the lines as data and do not transcribe text yourself. ' +
    'In lineRoles, give the role of each line number that matches text in the image: headline (the main product or offer title, even when it contains the brand), body copy, call to action, brand or logo lettering, web address, label on product, overlay on photo, offer or terms, or other. Skip lines that look like OCR noise. ' +
    'In visualDetails, describe each pictured product in its own line with its type, how many are shown, and its main colors, for example "three green sneakers with white soles" or "blue glass bottle with silver cap". Also give the color of each logo and of the largest text, and say where the main text sits. Keep inferred brands, functions, prices and specifications out of visualDetails. Put specific unresolved details in uncertainties. Return JSON.\n\nOCR lines:\n' +
    lines.map((line, index) => (index + 1) + '. ' + JSON.stringify(line.text)).join('\n');
}

// Builds the role-tagged brief that readImageEvidence expects; only OCR text becomes visibleText.
export function briefFromOcr(lines, nano) {
  const roles = new Map((nano.lineRoles || []).map(entry => [entry.line, entry.role]));
  return {
    visualDetails: nano.visualDetails || [],
    visibleText: lines.map((line, index) => ({ text: line.text, role: roles.get(index + 1) || 'other' })),
    uncertainties: nano.uncertainties || []
  };
}

const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();

// Union: keep Nano's role-tagged brief and add confident OCR lines that Nano's text does not already contain.
export function addOcrLines(brief, lines, { minConfidence = 85 } = {}) {
  const known = normalize(brief.visibleText.map(entry => entry.text).join(' \n '));
  const added = lines.filter(line => line.confidence >= minConfidence && normalize(line.text).length >= 4 &&
    !known.includes(normalize(line.text)));
  return { ...brief, visibleText: [...brief.visibleText, ...added.map(line => ({ text: line.text, role: 'other' }))] };
}
