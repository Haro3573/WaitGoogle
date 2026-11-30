import { initializeApp } from '@firebase/app';
import { initializeAppCheck, CustomProvider, getToken } from '@firebase/app-check';
import { geminiSystemInstruction } from './prompt.mjs';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from '@firebase/ai';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

let app;
let localText;
let cloud;
let appCheck;

function firebaseApp() {
  if (Object.values(config).some(value => !value)) {
    throw new Error('Firebase web app configuration is missing. See the setup instructions.');
  }
  return app ??= initializeApp(config);
}

// On-device Gemini Nano says what the clicked ad's picture shows.
export const adBriefingSchema = {
  type: 'object',
  properties: { what_the_picture_shows: { type: 'string', maxLength: 450 } },
  required: ['what_the_picture_shows'],
  additionalProperties: false
};
export function adBriefingModel({ signal } = {}) {
  const ai = getAI(firebaseApp(), { backend: new GoogleAIBackend() });
  return getGenerativeModel(ai, { mode: InferenceMode.ONLY_ON_DEVICE, onDeviceParams: {
    createOptions: { expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }], ...(signal ? { signal } : {}) },
    promptOptions: { responseConstraint: adBriefingSchema, ...(signal ? { signal } : {}) }
  } });
}

// Used by "Set up local AI" to download and check the on-device model.
export function localModel() {
  const ai = getAI(firebaseApp(), { backend: new GoogleAIBackend() });
  return localText ??= getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: { createOptions: { expectedInputs: [{ type: 'text', languages: ['en'] }] } }
  });
}

// The cloud app, with App Check (debug token configured on this installation only).
let cloudApp;
async function ensureCloudApp() {
  if (cloudApp) return cloudApp;
  const stored = await chrome.storage.local.get('appCheckDebugToken');
  if (!stored.appCheckDebugToken) throw new Error('Register an App Check debug token and add it in the extension settings.');
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = stored.appCheckDebugToken;
  cloudApp = initializeApp(firebaseApp().options, 'approved-cloud');
  appCheck = initializeAppCheck(cloudApp, {
    provider: new CustomProvider({
      getToken: async () => { throw new Error('App Check debug mode is required for this extension build.'); }
    })
  });
  return cloudApp;
}
// In a hybrid mode the SDK ignores top-level model, systemInstruction and tools: they must go in inCloudParams
// (live test 2026-12-01: Chrome logged the warning, and replies came from the default model without Ad'I's rules).
const cloudModel = (app, systemInstruction) => getGenerativeModel(getAI(app, { backend: new GoogleAIBackend() }), {
  mode: InferenceMode.ONLY_IN_CLOUD,
  inCloudParams: {
  model: import.meta.env.VITE_CLOUD_MODEL || 'gemini-3.5-flash-lite',
  // No URL context tool: in the QA (2026-12-01) Gemini could not open the advertiser pages with it, so Ad'I sends
  // the page's text itself (src/page-text.js).
  systemInstruction
  }
});

// Cloud Gemini with other standing instructions, for QA only (qa/compare: the same model without Ad'I's evidence,
// and a judge).
const qaModels = new Map();
export async function askCloudForQA(parts, systemInstruction, { tools = false, json = false } = {}) {
  const app = await ensureCloudApp();
  const key = systemInstruction + tools + json;
  if (!qaModels.has(key)) {
    qaModels.set(key, getGenerativeModel(getAI(app, { backend: new GoogleAIBackend() }), {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: { model: import.meta.env.VITE_CLOUD_MODEL || 'gemini-3.5-flash-lite', systemInstruction,
        ...(tools ? { tools: [{ urlContext: {} }] } : {}),
        ...(json ? { generationConfig: { responseMimeType: 'application/json' } } : {}) }
    }));
  }
  await getToken(appCheck);
  // The whole response: the text, and whether URL context fetched any page (urlContextMetadata).
  return (await qaModels.get(key).generateContent({ contents: [{ role: 'user', parts }] })).response;
}

// `message`: the approved text, or the approved parts (text, and the ad image when the shopper chose to send it).
export async function sendApprovedText(message, history = []) {
  // Standing rules for the whole conversation; the evidence is in the approved opening message.
  cloud ??= cloudModel(await ensureCloudApp(), geminiSystemInstruction);
  await getToken(appCheck);
  const parts = typeof message === 'string' ? [{ text: message }] : message;
  const contents = [...history, { role: 'user', parts }];
  return (await cloud.generateContent({ contents })).response.text();
}
