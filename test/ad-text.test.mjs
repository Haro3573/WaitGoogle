import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adTextRecord, frameRoles, locationOf } from '../src/ad-text.mjs';

const box = { x: 0.1, y: 0.1, width: 0.5, height: 0.1 };

test('roles come from the ad layout: button, largest text, fine print, brand from the landing domain', () => {
  const lines = frameRoles([
    { text: 'Quiet Pro Earbuds', size: 30, weight: 400, button: false, box },
    { text: 'Noise cancelling, 30-hour battery', size: 18, weight: 400, button: false, box },
    { text: 'Shop now', size: 16, weight: 700, button: true, box },
    { text: 'Quiet Audio', size: 14, weight: 700, button: false, box },
    { text: 'Offer valid through 12/31. Terms apply.', size: 8, weight: 400, button: false, box }
  ], 'quietaudio.example');
  assert.deepEqual(lines.map(line => line.role), ['headline', 'body copy', 'call to action', 'brand or logo lettering', 'offer or terms']);
});

test('the ad record keeps the frame text with its role and a 3x3 location', () => {
  const lines = adTextRecord(frameRoles([{ text: ' Shop now ', size: 16, button: true, box }, { text: '   ', box }]));
  assert.deepEqual(lines, [{ text: 'Shop now', role: 'call to action', location: 'top center' }]);
  assert.equal(locationOf({ x: 0.7, y: 0.8, width: 0.2, height: 0.1 }), 'bottom right');
});
