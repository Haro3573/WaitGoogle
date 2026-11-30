import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adBriefingPrompt, adMessage, adWordsOf, checkAdBriefing, cleanPageUrl, focusPageText } from '../src/prompt.mjs';

const adText = [
  { text: 'Quiet commutes for $49', role: 'headline' },
  { text: 'Tide Buds with active noise cancellation. Shop the $49 offer', role: 'body copy' },
  { text: 'Shop now', role: 'call to action' }
];

test('Nano gets one plain question with the ad text', () => {
  const prompt = adBriefingPrompt(adText);
  assert.match(prompt, /^A shopper clicked this ad\. Read what it says and shows\./);
  assert.match(prompt, /Text in the ad:\n- Quiet commutes for \$49\n/);
  assert.match(adBriefingPrompt([]), /- \(none\)$/);
});

test('Nano\'s description is cleaned: junk tails, stray characters and placeholders go; prices and addresses stay', () => {
  const checked = checkAdBriefing({ description: 'This ad advertises Shopify at shopify.com for $9.99. It is offered by [Advertiser]. A person works at a bench.}$</JSON>\u200d\ufe0f\u200d' });
  assert.equal(checked.description, 'This ad advertises Shopify at shopify.com for $9.99. A person works at a bench.');
  assert.equal(checkAdBriefing({ description: 'The ad advertises a鞋 (shoe) called OVERBEACH.' }).description, 'The ad advertises a (shoe) called OVERBEACH.');
  assert.equal(checkAdBriefing({ description: 'Save 50% on Sennheiser headphones. The picture shows black headphones and a\u200d\u200d' }).description, 'Save 50% on Sennheiser headphones.');
  assert.equal(checkAdBriefing({ description: '[Advertiser]' }), null);
  // Cut off by Nano's length limit (live check 2026-12-01): the unfinished sentence goes, or is marked when alone.
  assert.equal(checkAdBriefing({ description: 'It shows a satisfaction guarantee. It includes the tagline "Own your Tomorrow." along,' }).description,
    'It shows a satisfaction guarantee. It includes the tagline "Own your Tomorrow."');
  assert.equal(checkAdBriefing({ description: 'A portrait of an older woman with gray hair, smiling at the camera, standing against' }).description,
    'A portrait of an older woman with gray hair, smiling at the camera, standing against\u2026');
  assert.equal(checkAdBriefing(null), null);
});

test('Gemini receives exactly the ad information shown in the panel, with nothing added', () => {
  const message = adMessage({ adText, landing: 'tideaudio.example', briefing: { description: 'Two dark green earbuds.' } });
  assert.equal(message, [
    'Quiet commutes for $49 · headline',
    'Tide Buds with active noise cancellation. Shop the $49 offer · body copy',
    'Shop now · call to action',
    'Gemini Nano · Picture: Two dark green earbuds.',
    'Leads to tideaudio.example'
  ].join('\n'));
});

test('the advertiser page goes to Gemini as a Page line, without click IDs or tracking tags', () => {
  assert.equal(cleanPageUrl('https://www.irobot.com/en_US/roomba.html?gad_source=5&gclid=abc&utm_source=google&color=black#top'),
    'https://www.irobot.com/en_US/roomba.html?color=black');
  assert.equal(cleanPageUrl('javascript:alert(1)'), '');
  assert.equal(adMessage({ landing: 'irobot.com', page: 'https://www.irobot.com/en_US/roomba.html' }),
    'Leads to irobot.com\nPage: https://www.irobot.com/en_US/roomba.html');
});

test('the page is read through the ad: the parts about the advertised product stay, the rest of the site goes', () => {
  const page = ['Title: Best Buy | Deals', 'Shop TVs, laptops and appliances', 'Sennheiser MOMENTUM 4 Wireless Headphones',
    'Was $379.99, now $229.99', 'Free shipping', 'Our story and careers', 'Gift cards for every occasion'].join('\n');
  const ad = adWordsOf({ adText: [{ text: 'Sennheiser - MOMENTUM...' }, { text: '-40%' }], landing: 'bestbuy.com' });
  assert.equal(focusPageText(page, ad), 'Title: Best Buy | Deals\nShop TVs, laptops and appliances\nSennheiser MOMENTUM 4 Wireless Headphones\nWas $379.99, now $229.99\nFree shipping');
  // The price stays even when it shares no word with the ad, right after the page title.
  assert.equal(focusPageText('Title: Sennheiser MOMENTUM 4 | Best Buy\nWas $379.99, now $229.99 (Save $150). Deal ends 12/1.\n60-hour battery\nAbout us', ad),
    'Title: Sennheiser MOMENTUM 4 | Best Buy\nWas $379.99, now $229.99 (Save $150). Deal ends 12/1.\n60-hour battery');
});
