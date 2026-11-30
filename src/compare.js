// QA only (compare.html): what is the clicked ad worth as Gemini's first input when the shopper lands on a page?
// The goal is a personalized first answer at a low cloud cost. For each real ad (qa/compare/cases.json, served by the
// Vite dev server), the shopper opens the assistant on the advertiser's page and types "What's here for me?":
//   A, blank:          Gemini knows only the page.
//   B, Ad'I:           Gemini starts with Ad'I's reading of the ad as text (exact ad text, Gemini Nano's on-device
//                      picture line, site) plus the page parts about the ad. No image goes to the cloud.
//   C, image to cloud: the page plus the raw ad image; Gemini reads the picture itself.
// The page text is a made-up stand-in, the same in every session. A blind judge (shown the ad) compares B with A and
// B with C for personalization. Token counts come from Gemini's usage metadata. Results go to a local receiver on
// port 5188 (qa/compare/results.json).
import { askCloudForQA } from './inference';
import { describePicture } from './describe.js';
import { adMessage, adWordsOf, focusPageText, geminiSystemInstruction } from './prompt.mjs';
import { adTextRecord, frameRoles } from './ad-text.mjs';
import { extractPageText, PAGE_TEXT_LIMIT } from './page-text.js';

const DEV = 'http://localhost:5179';
const OPENING = 'What\'s here for me?';
const PLAIN = 'You are a helpful shopping assistant in a browser side panel. Answer the shopper\'s question. Be brief; format lightly.';
const JUDGE = 'You compare two first answers a browser assistant gave a shopper who just landed on a page by clicking the ad shown in the image. ' +
  'Judge which answer is more personalized: about the specific product and offer in the ad they clicked (what brought them here), useful for deciding, accurate, clear. ' +
  'Reply with JSON only: {"winner":"1"|"2"|"tie","specific":[s1,s2],"useful":[u1,u2],"accurate":[a1,a2],"why":"one sentence"} with scores 1-5.';

const log = text => { document.getElementById('log').textContent += text + '\n'; };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// The project is on Gemini's free tier (15 requests a minute): calls are spaced, and a 429 waits and retries once.
let last = 0;
async function ask(parts, instruction, options) {
  for (const attempt of [1, 2]) {
    await wait(Math.max(0, last + 4500 - Date.now()));
    last = Date.now();
    try {
      return await askCloudForQA(parts, instruction, options);
    } catch (error) {
      const retry = /429|quota/i.test(String(error?.message)) && attempt === 1;
      if (!retry) throw error;
      log('  rate limited, waiting 60 s');
      await wait(60000);
    }
  }
}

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
const imagePart = image => ({ inlineData: { mimeType: 'image/jpeg', data: image.split(',')[1] } });

// Which answer is more personalized: read the judge's choice from JSON or from its prose.
function pick(verdict) {
  let json = {};
  try { json = JSON.parse(verdict.slice(verdict.indexOf('{'), verdict.lastIndexOf('}') + 1)); } catch {}
  return String(json.winner ?? /winner\W{0,8}(?:answer\s*)?(1|2|tie)/i.exec(verdict)?.[1]
    ?? /\*\*Answer ([12])\*\*[^.]{0,40}\b(?:is|wins)|Answer ([12]) is [^.]{0,30}\b(?:better|stronger|more)/i.exec(verdict)?.slice(1).find(Boolean) ?? 'unread');
}
async function judge(image, x, y, labels) {
  const xFirst = Math.random() < 0.5;
  const [one, two] = xFirst ? [x, y] : [y, x];
  const raw = (await ask([{ text: 'The shopper opened the assistant on this page right after clicking the ad shown. Opening line they typed: "' + OPENING +
    '"\n\nAnswer 1:\n' + one + '\n\nAnswer 2:\n' + two }, imagePart(image)], JUDGE, { tools: false })).text();
  const n = pick(raw);
  const winner = n === 'tie' || n === 'unread' ? n : (n === '1') === xFirst ? labels[0] : labels[1];
  return { winner, raw };
}
const tokens = response => ({ prompt: response.usageMetadata?.promptTokenCount ?? null, output: response.usageMetadata?.candidatesTokenCount ?? null,
  total: response.usageMetadata?.totalTokenCount ?? null });

async function run() {
  const cases = await (await fetch(DEV + '/qa/compare/cases.json')).json();
  const rows = [];
  for (const c of cases) {
    const row = { id: c.id, page: c.page };
    try {
      const image = await jpeg(DEV + c.image);
      const nanoStart = performance.now();
      const nano = await describePicture({ image, frameText: c.frameText, landing: c.landing });
      row.nanoSeconds = +((performance.now() - nanoStart) / 1000).toFixed(1);
      row.nano = nano.briefing?.description || '';
      // The page: a made-up stand-in from cases.json, the same in every session.
      row.pageText = c.pageText || '';
      const pageBlock = 'Page: ' + c.page + (row.pageText ? '\nPage text:\n' + row.pageText : '');
      const adText = adTextRecord(frameRoles(c.frameText, c.landing));
      row.adiMessage = adMessage({ adText, briefing: nano.briefing, landing: c.landing, page: c.page,
        pageText: focusPageText(row.pageText, adWordsOf({ adText, briefing: nano.briefing, landing: c.landing })) });
      // A, blank: the shopper opens the assistant on the page; Gemini knows only the page.
      const blank = await ask([{ text: pageBlock + '\n\n' + OPENING }], PLAIN);
      // B, Ad'I: the session starts with Ad'I's reading of the ad, as text (the picture was read by Nano on the device).
      const adi = await ask([{ text: row.adiMessage + '\n\n' + OPENING }], geminiSystemInstruction);
      // C, image to the cloud: the same page plus the raw ad image; Gemini reads the picture itself.
      const image2cloud = await ask([{ text: pageBlock + '\nThe ad I clicked to get here is attached.\n\n' + OPENING }, imagePart(image)], PLAIN);
      row.answers = { blank: blank.text(), adi: adi.text(), imageToCloud: image2cloud.text() };
      row.tokens = { blank: tokens(blank), adi: tokens(adi), imageToCloud: tokens(image2cloud) };
      row.adiVsBlank = await judge(image, row.answers.adi, row.answers.blank, ['adi', 'blank']);
      row.adiVsImage = await judge(image, row.answers.adi, row.answers.imageToCloud, ['adi', 'imageToCloud']);
      log(c.id + ': vs blank ' + row.adiVsBlank.winner + ', vs image ' + row.adiVsImage.winner + ' | prompt tokens blank ' + row.tokens.blank.prompt +
        ', Ad\'I ' + row.tokens.adi.prompt + ', image ' + row.tokens.imageToCloud.prompt);
    } catch (error) {
      row.error = String(error?.message || error);
      log(c.id + ': ERROR ' + row.error);
    }
    rows.push(row);
  }
  await fetch('http://127.0.0.1:5188/', { method: 'POST', body: JSON.stringify(rows, null, 1) }).catch(() => log('(receiver not running)'));
  window.__compare = rows;
  log('done');
}

document.getElementById('run').onclick = () => { document.getElementById('run').disabled = true; run(); };
