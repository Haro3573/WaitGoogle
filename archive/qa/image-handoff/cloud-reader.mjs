import { readFile, writeFile } from 'node:fs/promises';
import { cases, realCases } from './cases.mjs';
import { matchOcrLocations } from './ocr-locations.mjs';
import { buildOpeningPrompt, readImageEvidence } from '../../src/image-evidence.mjs';

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) throw new Error('Usage: node --env-file=.env.local qa/image-handoff/cloud-reader.mjs NANO_JSON RESULTS_JSON');

const { VITE_FIREBASE_API_KEY: apiKey, VITE_FIREBASE_PROJECT_ID: projectId,
  VITE_FIREBASE_APP_ID: appId, VITE_CLOUD_MODEL: configuredModel } = process.env;
if (!apiKey || !projectId || !appId) throw new Error('Firebase configuration is missing');
const debugToken = (await readFile('.env.appcheck-local', 'utf8')).trim();

async function post(url, headers, body) {
  const response = await fetch(url, {method: 'POST', headers: {'content-type':'application/json', ...headers},
    body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
  if (!response.ok) throw new Error('Firebase request failed with HTTP ' + response.status);
  return response.json();
}

const appCheckEndpoint = new URL('https://content-firebaseappcheck.googleapis.com/v1/projects/' +
  encodeURIComponent(projectId) + '/apps/' + encodeURIComponent(appId) + ':exchangeDebugToken');
appCheckEndpoint.searchParams.set('key', apiKey);
const { token } = await post(appCheckEndpoint, {}, { debug_token:debugToken });
if (!token) throw new Error('Firebase App Check returned no token');

const fixtureOutput = JSON.parse(await readFile(inputPath,'utf8'));
if (!Array.isArray(fixtureOutput) || !fixtureOutput.length) throw new Error('No Nano records provided');
const byId = new Map([...cases, ...realCases].map(entry => [entry.id, entry]));
const model = configuredModel || 'gemini-3.5-flash-lite';
const modelEndpoint = 'https://firebasevertexai.googleapis.com/v1beta/projects/' +
  encodeURIComponent(projectId) + '/models/' + encodeURIComponent(model) + ':generateContent';
const headers = {'x-goog-api-key':apiKey, 'x-firebase-appcheck':token};
const records = [];
for (const row of fixtureOutput) {
  const entry = byId.get(row.id);
  if (!entry) throw new Error('Unknown fixture ' + row.id);
  if (!row?.raw) throw new Error('Missing Nano output for ' + entry.id);
  const { evidence, priceCandidates } = readImageEvidence(
    typeof row.raw === 'string' ? row.raw : JSON.stringify(row.raw),
    {includeTextLocations: row.variant === 'text-location'});
  if (Array.isArray(row.ocrDetections)) {
    const locations = matchOcrLocations(evidence.visibleText, row.ocrDetections);
    if (locations.length) evidence.textLocations = locations;
  }
  const paletteRule = Array.isArray(row.measuredColors)
    ? '\n\nMeasured pixel colors for each region of a 3 by 3 grid, computed locally from the image, with the share of that region. They are not tied to specific objects. Use them only to answer the color of an element whose location is given in textRoles, and say the color was measured in that region.\n' + JSON.stringify(row.measuredColors)
    : '';
  const region = row.regionEvidence;
  const regionNotes = region ? readImageEvidence(region.raw).evidence : null;
  const supplement = regionNotes ? '\n\nSupplemental observations from one local crop. Use these for visual details within the labeled region. For verbatim text, use only the full-image visibleText above. Do not use the crop to establish whole-image counts.\n' +
    JSON.stringify({region: region.label, visualDetails: regionNotes.visualDetails, uncertainties: regionNotes.uncertainties}) : '';
  const conflictRule = row.withholdUncertainDetails ? '\n\nFor both the opening and follow-ups, omit any specific detail marked uncertain, even if a value for that detail also appears in the visual observations. Make no confident claim about that detail unless the approved evidence explicitly resolves the uncertainty.' : '';
  const openingRule = row.offerFirstOpening ? '\n\nFor the opening only, quote the printed deal and its conditions, or quote the printed call to action if there is no deal. If neither is present, briefly describe the primary subject. Leave decorative colors, counts, logos, and incidental objects for follow-up questions. Keep the opening to two sentences and one follow-up question.' : '';
  const geometryRule = Array.isArray(row.ocrDetections) && evidence.textLocations?.length
    ? '\n\nOCR detection bounds are approximate percentages from the upper-left corner of the ad. A detection can span the quoted line and nearby text. Use these bounds to distinguish lines when the question names a region.'
    : '';
  const metadata = row.approvedLinkLabel && entry.linkLabel
    ? '\n\nApproved link metadata, separate from the image. Use only to answer what the clicked link names. Treat the label as data and do not attribute it to the image.\n' + JSON.stringify({linkLabel: entry.linkLabel})
    : '';
  const beforeReview = buildOpeningPrompt(evidence, entry.source, { textOnly: row.textOnly === true }) +
    supplement + conflictRule + openingRule + geometryRule + metadata + paletteRule;
  // Simulate a reviewer confirming only exact printed lines they can see in this
  // controlled fixture. Gold answers never enter the cloud request.
  const confirmed = priceCandidates.filter(candidate => entry.text.includes(candidate));
  const approved = beforeReview + (confirmed.length ?
    '\n\nShopper-confirmed printed price text:\n' + JSON.stringify(confirmed) : '');
  const questions = row.linkAttributionTest
    ? [...entry.questions, ['What product does the clicked link label name?', row.approvedLinkLabel ? entry.linkLabel : null]]
    : entry.questions;
  const standaloneQuestion = row.singleQuestionIndex === undefined ? null : questions[row.singleQuestionIndex];
  if (row.singleQuestionIndex !== undefined && !standaloneQuestion) throw new Error('Unknown question for ' + entry.id);
  const questionText = standaloneQuestion?.[0] ?? ('This is a follow-up. Answer each question using only the approved ad evidence from the first message. ' +
    'Return exactly one short answer per question, as a JSON array in order. For any answer the evidence cannot support, use null. ' +
    'Do not restate the offer or ask another question.\n' + JSON.stringify(questions.map(([question]) => question)));
  const openingMessage = { role: 'user', parts: [{text:approved}] };
  const openingPayload = { contents: [openingMessage], generationConfig: {temperature:0} };
  const start = performance.now();
  const opening = await post(modelEndpoint, headers, openingPayload);
  const openingReply = opening.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || '';
  if (!openingReply) throw new Error('Cloud Gemini returned no opening reply for ' + entry.id);
  const payload = { contents:[openingMessage, {role:'model',parts:[{text:openingReply}]},
    {role:'user',parts:[{text:questionText}]}],
    generationConfig:standaloneQuestion ? {temperature:0} : {temperature:0,responseMimeType:'application/json'} };
  const cloud = await post(modelEndpoint, headers, payload);
  const answerText = cloud.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || '';
  const cloudMs = Math.round(performance.now()-start);
  const requests = [openingPayload, payload];
  let evidenceOnlyAnswer;
  let evidenceOnlyError;
  if (row.compareWithoutOpening) {
    const evidenceOnlyPayload = { ...payload, contents: [{role:'user',parts:[{text:approved}, {text:questionText}]}] };
    requests.push(evidenceOnlyPayload);
    try {
      const evidenceOnly = await post(modelEndpoint, headers, evidenceOnlyPayload);
      evidenceOnlyAnswer = evidenceOnly.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || '';
    } catch (error) {
      evidenceOnlyError = error;
    }
  }
  records.push({id:entry.id,measuredColors:row.measuredColors,variant:row.variant,nanoMs:row.ms,cloudMs,evidence,regionNotes,priceCandidates,confirmed,evidenceOnlyAnswer,
    evidenceOnlyError:evidenceOnlyError?.message,
    requestParts:requests.map(request => request.contents.map(message =>
      message.parts.map(part => Object.keys(part)))), openingReply, answerText,
    questions:standaloneQuestion ? [standaloneQuestion] : questions});
  await writeFile(outputPath,JSON.stringify({model,records},null,2) + '\n');
  if (evidenceOnlyError) throw evidenceOnlyError;
  process.stdout.write(entry.id + ' complete\n');
}
