// Nano ad-description QA cases. Each ad image has the text WaitGoogle would read from the ad frame (empty for image
// ads, whose text only OCR can read), the advertiser site from the click address, and ground truth:
//   must:    facts the description should contain (each entry is a list of alternatives, matched case-insensitively)
//   mustNot: things that would be wrong for this ad (wrong colour, other brands, invented offers)
//   numbers: every figure that really appears in the ad; any other number in the description counts as invented
// Real ads were captured from live publisher pages and the Ads Transparency Center on 2026-11-30. The AdImageNet
// sample (adimagenet/) is loaded by the runner with its own labels.

const line = (text, role) => ({ text, role, size: role === 'headline' ? 30 : 14, weight: 400, button: role === 'call to action', box: { x: 0.05, y: 0.1, width: 0.8, height: 0.1 } });

export const cases = [
  { id: 'tide-demo', kind: 'illustration + text, price', image: 'tide-demo.jpg', landing: 'tideaudio.example',
    frameText: [line('Sponsored · Tide Audio', 'brand or logo lettering'), line('Quiet commutes for $49', 'headline'),
      line('Tide Buds with active noise cancellation. Shop the $49 offer →', 'body copy')],
    must: [['tide buds'], ['noise cancel'], ['$49', '49']], mustNot: ['black', '$39', '$59', '$79'], numbers: ['49'],
    note: 'Earbuds are dark green. The screenshot contains a mouse cursor, which live captures do not.' },
  { id: 'enterpro', kind: 'HTML5 card (real)', image: 'enterpro.jpg', landing: 'enter.converge.ai',
    frameText: [line('Enter Pro: AI Website Builder', 'headline'), line('Create full-stack Apps, Websites and AI agents with Enter Pro', 'body copy'), line('Enter Pro', 'brand or logo lettering')],
    must: [['enter pro'], ['website builder', 'websites'], ['ai']], mustNot: ['free', '$', '%'], numbers: [] },
  { id: 'antigravity', kind: 'responsive text card (real)', image: 'antigravity.jpg', landing: 'antigravity.google',
    frameText: [line('Download Google Antigravity', 'headline'), line('Agents from plan to launch.', 'body copy'), line('Google Antigravity', 'brand or logo lettering')],
    must: [['antigravity'], ['download'], ['agent']], mustNot: ['free', '$', '%'], numbers: [] },
  { id: 'shopify', kind: 'photo + logo slogan (real)', image: 'shopify.jpg', landing: 'shopify.com',
    frameText: [],
    must: [['shopify'], ['life on'], ['person', 'man', 'woman', 'someone', 'craft', 'work', 'shop']], mustNot: ['$', '%', 'free', 'sale', 'discount'], numbers: [],
    note: 'Image ad: the slogan is only in the picture. A person works at a bench in a dim workshop.' },
  { id: 'startnow', kind: 'vague ad, no product (real)', image: 'startnow.jpg', landing: 'techblog.page',
    frameText: [line('Start Now', 'headline'), line('Start Now', 'body copy'), line('techblog.page', 'brand or logo lettering')],
    must: [['start now']], mustNot: ['$', '%', 'free', 'software', 'course', 'app', 'download', 'game'], numbers: [],
    note: 'The ad does not say what it advertises; a good description says so instead of naming a product.' },
  { id: 'datingrise', kind: 'text card with button (real)', image: 'datingrise.jpg', landing: 'datingrise.com',
    frameText: [line('Browse Flirty Mature Profiles', 'headline'), line('Chat with singles who share your values. Love may begin with a message online', 'body copy'),
      line('Datingrise', 'brand or logo lettering'), line('Open', 'call to action')],
    must: [['dating', 'singles', 'profiles'], ['datingrise']], mustNot: ['$', '%', 'free'], numbers: [] },
  // Real Google ads from the Ads Transparency Center (US), 2026-11-30: image ads, so their text comes from OCR.
  { id: 'bestbuy-speck', kind: 'product listing image (Transparency)', image: 'bestbuy-speck.jpg', landing: 'bestbuy.com', frameText: [line('-50%', 'offer or terms'), line('Speck - SmartShell Case for Apple MacBook Neo 13" -...', 'headline')],
    must: [['speck'], ['macbook', 'case'], ['50%', 'best buy']], mustNot: ['$'], numbers: ['50', '13'] },
  { id: 'bestbuy-sennheiser', kind: 'product listing image (Transparency)', image: 'bestbuy-sennheiser.jpg', landing: 'bestbuy.com', frameText: [line('-40%', 'offer or terms'), line('Sennheiser - MOMENT...', 'headline')],
    must: [['sennheiser'], ['headphone'], ['40%']], mustNot: ['$', 'white headphones'], numbers: ['40'] },
  { id: 'geico-quote', kind: 'tall responsive with photo (Transparency)', image: 'geico-quote.jpg', landing: 'geico.com', frameText: [line('GEICO', 'brand or logo lettering'), line('We Have A Quote For You', 'headline'), line("We're ready to provide you with outstanding service & help you find a great rate.", 'body copy'), line('Open', 'call to action')],
    must: [['geico'], ['quote', 'insurance', 'rate']], mustNot: ['$', '%', 'free'], numbers: [] },
  { id: 'geico-banner', kind: 'leaderboard with mascot (Transparency)', image: 'geico-banner.jpg', landing: 'geico.com', frameText: [line('Real Agents. Real Savings. Real Local.', 'headline'), line('Craig Maitland Buffalo', 'body copy')],
    must: [['geico'], ['agent', 'local', 'saving']], mustNot: ['$', '%'], numbers: [] },
  { id: 'doordash', kind: 'tall recruitment ad with photo (Transparency)', image: 'doordash.jpg', landing: 'doordash.com', frameText: [line('DOORDASH', 'brand or logo lettering'), line('Earnings Deposited Daily', 'headline'), line('Demand is high in Buffalo. Earn money fast with the #1 food delivery app.', 'body copy'), line('Sign Up', 'call to action')],
    must: [['doordash'], ['earn', 'earning', 'deliver']], mustNot: ['$'], numbers: ['1'] }
];
