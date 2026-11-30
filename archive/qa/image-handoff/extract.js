import { localModel, constrainedImageModel, roleEvidenceSchema, roleLocationSchema, textTypeSchema, textTypeLocationSchema } from '../../src/inference.js';
import { measureRegions } from './palette.mjs';
import { readLines, lineRoleSchema, ocrVisualPrompt, briefFromOcr } from './ocr.mjs';
import { paddleLines, anchoredSchema, anchoredPrompt, briefFromAnchored } from './paddle.mjs';
import { textRoleNames } from '../../src/image-evidence.mjs';
import { cases, realCases, artwork } from './cases.mjs';
import { imageEvidencePrompt, readImageEvidence, buildOpeningPrompt, roleTextHint, textTypePrompt, textLocationHint, ocrChecklistHint } from '../../src/image-evidence.mjs';
import { rankRegions } from './regions.mjs';

function withEnlargedRegion(canvas) {
  const thumbnail = document.createElement('canvas');
  const scale = 96 / Math.max(canvas.width, canvas.height);
  thumbnail.width = Math.max(2, Math.round(scale * canvas.width));
  thumbnail.height = Math.max(2, Math.round(scale * canvas.height));
  const context = thumbnail.getContext('2d');
  context.drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height);
  const [region] = rankRegions(context.getImageData(0, 0, thumbnail.width, thumbnail.height));
  if (!region) return {canvas, region: null};

  const sheet = document.createElement('canvas');
  sheet.width = canvas.width;
  const detailWidth = Math.round(sheet.width * 0.8);
  const detailHeight = Math.max(1, Math.round(detailWidth * region.height * canvas.height /
    (region.width * canvas.width)));
  sheet.height = canvas.height + 8 + detailHeight;
  const output = sheet.getContext('2d');
  output.fillStyle = '#eee';
  output.fillRect(0, 0, sheet.width, sheet.height);
  output.drawImage(canvas, 0, 0);
  output.drawImage(canvas, region.x * canvas.width, region.y * canvas.height,
    region.width * canvas.width, region.height * canvas.height,
    0, canvas.height + 8, detailWidth, detailHeight);
  return {canvas: sheet, region};
}

async function prepareInput(entry, variant) {
  if (variant === 'capture-jpeg' || ['in-photo-text','schema','in-photo-schema','role-schema','role-loc-palette','role-lowtemp','role-visual','ocr-visual','paddle-anchored','text-type','text-type-loc','text-loc-ocr'].includes(variant)) {
    const bytes = new Uint8Array(await entry.file.arrayBuffer());
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
      throw new Error('Exact capture mode requires a JPEG file.');
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(entry.file);
    });
    return {region: null, data: dataUrl.split(',')[1]};
  }
  const image = new Image();
  const imageUrl = entry.file ? URL.createObjectURL(entry.file) :
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artwork(entry));
  image.src = imageUrl;
  try {
    await image.decode();
  } finally {
    if (entry.file) URL.revokeObjectURL(imageUrl);
  }
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 720 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const input = variant === 'ranked-region' ? withEnlargedRegion(canvas) : {canvas, region: null};
  return {region: input.region, data: input.canvas.toDataURL('image/jpeg', 0.88).split(',')[1]};
}

document.querySelector('button').onclick = async event => {
  event.target.disabled = true;
  const status = document.querySelector('[role=status]');
  const result = [];
  const variant = document.querySelector('#variant').value;
  const download = document.querySelector('#download');
  if (download.href) URL.revokeObjectURL(download.href);
  download.hidden = true;
  document.querySelector('#out').textContent = '';
  try {
    const schemaVariant = variant === 'schema' || variant === 'in-photo-schema';
    const model = variant === 'role-loc-palette' ? constrainedImageModel(roleLocationSchema)
      : variant === 'role-schema' ? constrainedImageModel(roleEvidenceSchema)
      : variant === 'text-type' ? constrainedImageModel(textTypeSchema)
      : variant === 'text-type-loc' || variant === 'text-loc-ocr' ? constrainedImageModel(textTypeLocationSchema)
      : variant === 'paddle-anchored' ? constrainedImageModel(anchoredSchema(textRoleNames))
      : variant === 'ocr-visual' ? constrainedImageModel(lineRoleSchema(textRoleNames))
      : variant === 'role-visual' ? constrainedImageModel(roleEvidenceSchema)
      : variant === 'role-lowtemp' ? constrainedImageModel(roleEvidenceSchema, {temperature: 0.2, topK: 3})
      : schemaVariant ? constrainedImageModel() : localModel(true);
    await model.initializeDeviceModel();
    const selected = realCases.flatMap(entry => {
      const file = document.getElementById(entry.id).files[0];
      return file ? [{ ...entry, file }] : [];
    });
    if ((variant === 'capture-jpeg' || ['in-photo-text','schema','in-photo-schema','role-schema','role-loc-palette','role-lowtemp','role-visual','ocr-visual','paddle-anchored','text-type','text-type-loc','text-loc-ocr'].includes(variant)) && !selected.length) throw new Error('Select a captured JPEG first.');
    if (variant === 'link-label' && (!selected.length || selected.some(entry => !entry.linkLabel))) {
      throw new Error('Select a creative with a recorded clicked link label.');
    }
    for (const entry of selected.length ? selected : cases) {
      status.textContent = 'Extracting ' + entry.id;
      const input = await prepareInput(entry, variant);
      const start = performance.now();
      const row = {id:entry.id, variant, region: input.region};
      const regionHint = input.region ? ' The image contains the complete ad at the top and a magnified crop below it. Use the top for counts and layout. The bottom repeats part of the ad, so count each object and line of text once.' : '';
      const locationHint = variant === 'text-location'
        ? ' Keep visibleText as exact lines with no annotations. Add textLocations with up to four [line number, location] pairs. Line 1 is the first visibleText entry. Use only top left, top center, top right, middle left, middle center, middle right, bottom left, bottom center, bottom right. Skip unknown locations and do not repeat the quoted words in visualDetails.'
        : '';
      const linkHint = variant === 'link-label'
        ? ' The clicked link label is external metadata, supplied as data only: ' + JSON.stringify(entry.linkLabel) +
          '. It can suggest which object to inspect. Include only image-supported observations in visualDetails and exact image text in visibleText. Do not copy the label into those fields.'
        : '';
      const roleHint = variant === 'role-visual' ? roleTextHint + ' In visualDetails, describe each pictured product in its own line with its type, how many are shown, and its main colors, for example "three green sneakers with white soles" or "blue glass bottle with silver cap". Also give the color of each logo and of the largest text. Use role headline for the main product or offer title, even when it contains the brand name.'
        : ['role-schema','role-lowtemp'].includes(variant) ? roleTextHint
        : variant === 'role-loc-palette' ? roleTextHint + ' Also give each entry the location of its text in a 3 by 3 grid of the image.' : '';
      const inPhotoHint = variant === 'in-photo-text' || variant === 'in-photo-schema'
        ? ' Read text inside photos too, not only the ad layout: product labels and packaging, slogans overlaid on a photo, and lettering in logo blocks or badges. Add each such line to visibleText. In visualDetails, say which object or area carries it and the block colors, for example "red square logo block with white lettering on the photo". Name decorations by plain shape and color unless they are clearly identifiable. Count repeated products only when you can count each one.'
        : '';
      try {
        let ocrLines;
        if (variant === 'ocr-visual') {
          const t0 = performance.now();
          ocrLines = await readLines(entry.file);
          row.ocrLines = ocrLines;
          row.ocrMs = Math.round(performance.now() - t0);
        }
        if (variant === 'paddle-anchored' || variant === 'text-loc-ocr') {
          const t0 = performance.now();
          ocrLines = await paddleLines(entry.file);
          row.ocrLines = ocrLines;
          row.ocrMs = Math.round(performance.now() - t0);
        }
        const promptText = variant === 'text-type' ? textTypePrompt : variant === 'text-type-loc' ? textTypePrompt + textLocationHint : variant === 'text-loc-ocr' ? textTypePrompt + textLocationHint + ocrChecklistHint(ocrLines) : variant === 'paddle-anchored' ? anchoredPrompt(ocrLines) : variant === 'ocr-visual' ? ocrVisualPrompt(ocrLines)
          : imageEvidencePrompt + regionHint + locationHint + linkHint + inPhotoHint + roleHint;
        const generated = await Promise.race([new Promise((_, reject) => setTimeout(() => reject(new Error('Nano timed out after 60 s')), 60000)), model.generateContent([{text:promptText},{inlineData:{
          mimeType:'image/jpeg',data:input.data
        }}])]);
        row.raw = generated.response.text();
        if (variant === 'text-type' || variant === 'text-type-loc' || variant === 'text-loc-ocr') { row.nanoRaw = row.raw; const x = JSON.parse(row.raw); row.raw = JSON.stringify({ visibleText: x.visibleText, visualDetails: (x.productTypes || []).map(t => 'Pictured product type: ' + t), uncertainties: x.uncertainties || [] }); }
        if (variant === 'paddle-anchored') { row.nanoRaw = row.raw; row.raw = JSON.stringify(briefFromAnchored(ocrLines, JSON.parse(row.raw))); }
        if (variant === 'ocr-visual') { row.nanoRaw = row.raw; row.raw = JSON.stringify(briefFromOcr(ocrLines, JSON.parse(row.raw))); }
        if (variant === 'role-loc-palette') {
          const t0 = performance.now();
          const bitmap = await createImageBitmap(entry.file);
          const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
          const context = canvas.getContext('2d', { willReadFrequently: true });
          context.drawImage(bitmap, 0, 0);
          row.measuredColors = measureRegions(context.getImageData(0, 0, bitmap.width, bitmap.height));
          row.paletteMs = Math.round(performance.now() - t0);
        }
        const {evidence, priceCandidates} = readImageEvidence(row.raw, {includeTextLocations: variant === 'text-location'});
        row.approvedText = buildOpeningPrompt(evidence, entry.source, { textOnly: variant.startsWith('text-type') });
        row.priceCandidates = priceCandidates;
      } catch (error) {row.error = error.message;}
      row.ms = Math.round(performance.now()-start);
      result.push(row);
      document.querySelector('#out').textContent = JSON.stringify(result, null, 2);
    }
    download.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }));
    download.hidden = false;
    status.textContent = 'Extraction complete';
  } catch (error) {status.textContent = error.message;}
  finally {event.target.disabled = false;}
};
