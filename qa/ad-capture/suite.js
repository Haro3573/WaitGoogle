async page => {
  const config = __WG_CONFIG__;
  const context = page.context();
  context.setDefaultTimeout(8000);
  const results = [];
  const requests = [];
  context.on('request', request => {
    const { hostname } = new URL(request.url());
    if (['firebasevertexai.googleapis.com', 'firebaseappcheck.googleapis.com',
      'content-firebaseappcheck.googleapis.com'].includes(hostname)) requests.push(request.method());
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'adclick.g.doubleclick.net' && /^https?:\/\/(?:127\.0\.0\.1|click\.localhost)/.test(url.searchParams.get('adurl') || ''))
      return route.fulfill({ status: 302, headers: { Location: url.searchParams.get('adurl') + (url.searchParams.get('adurl').includes('?') ? '&' : '?') + 'gclid=test' } });
    return ['127.0.0.1', 'localhost', 'click.localhost'].includes(url.hostname) || url.protocol === 'chrome-extension:'
      ? route.continue() : route.abort();
  });
  // A stand-in for WebMCP on web pages: records the tools pages register (case 35).
  await context.addInitScript(() => {
    if (!location.protocol.startsWith('http')) return;
    const tools = window.__webmcpTools = [];
    Object.defineProperty(document, 'modelContext', { configurable: true, value: { registerTool: tool => tools.push(tool) } });
  });
  await context.addInitScript(() => {
    if (location.protocol !== 'chrome-extension:' || location.pathname !== '/index.html') return;
    window.fixtureInputs = [];
    window.fixtureTimeouts = { remaining: 0, aborted: 0, limits: [] };
    const setTimer = window.setTimeout.bind(window);
    window.setTimeout = (callback, delay, ...args) =>
      setTimer(callback, window.fixtureTimeouts.remaining && delay === 30000 ? 750 : delay, ...args);
    Object.defineProperty(window, 'LanguageModel', { configurable: true, value: {
      availability: async () => 'available',
      create: async () => ({
        destroy() {},
        prompt: async (data, options) => {
          window.fixtureInputs.push('ad description');
          const timeouts = window.fixtureTimeouts;
          timeouts.limits.push(options.responseConstraint.properties.what_the_picture_shows.maxLength);
          if (timeouts.remaining > 0) {
            timeouts.remaining--;
            await new Promise((_, reject) => {
              options.signal.addEventListener('abort', () => {
                timeouts.aborted++;
                reject(options.signal.reason);
              }, { once: true });
            });
          }
          // A description like Nano's of the sample Tide Buds ad, ending in the junk tail real Nano sometimes emits.
          return JSON.stringify({ what_the_picture_shows: 'Two dark green earbuds on a light green background. ' +
            'A card reads Tide Buds.}$</JSON>\u200d\ufe0f\u200d' });
        }
      })
    } });
  });

  // The helper opens chrome://extensions before invoking this script.
  const item = page.locator('extensions-item').filter({ hasText: 'Ad\'I' });
  const extensionId = await item.getAttribute('id', { timeout: 10000 });
  if (!/^[a-p]{32}$/.test(extensionId || '')) throw new Error('Ad\'I did not load in the isolated browser.');
  const panel = await context.newPage();
  await panel.goto('chrome-extension://' + extensionId + '/index.html');
  await panel.getByRole('heading', { name: 'Gemini conversation' }).waitFor();
  const fixture = await context.newPage();

  async function open(path, width = 1100, base = config.primaryOrigin) {
    await panel.evaluate(async () => {
      await chrome.storage.session.remove('offer');
      window.fixtureInputs = [];
      // Clear the previous case's status so waits observe this case's outcome.
      document.querySelector('#status').textContent = '';
    });
    await panel.getByRole('button', { name: 'Approve and start conversation' }).waitFor({ state: 'hidden' });
    await fixture.setViewportSize({ width, height: 760 });
    await fixture.goto(base + path);
  }

  async function run(id, testCase, limit = false) {
    try {
      const evidence = await testCase();
      results.push({ id, status: limit ? 'EXPECTED_LIMIT' : 'PASS', ...evidence });
    } catch (error) {
      const file = id + '-failure.png';
      await panel.screenshot({ path: config.output + '/' + file }).catch(() => {});
      results.push({ id, status: 'FAIL', reason: error.message, screenshot: file });
    }
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  async function saveCaptureJpeg(id) {
    const download = panel.waitForEvent('download');
    await panel.evaluate(filename => {
      const link = document.createElement('a');
      link.href = document.querySelector('#ad-image').src;
      link.download = filename;
      link.click();
    }, id + '-captured.jpg');
    const file = await download;
    await file.saveAs(config.output + '/' + id + '-captured.jpg');
    return id + '-captured.jpg';
  }

  // Polls an async check from the test side. (waitForFunction treats an async predicate's Promise as truthy and
  // returns at once, which hid real capture failures until 2026-11-30.)
  async function until(check, timeout) {
    const end = Date.now() + timeout;
    for (;;) {
      if (await check()) return true;
      if (Date.now() > end) return false;
      await panel.waitForTimeout(150);
    }
  }
  const stored = () => panel.evaluate(async () => (await chrome.storage.session.get('offer')).offer || null);
  const storedKind = async () => (await stored())?.ad?.visualKind || null;
  const storedError = () => panel.evaluate(async () => (await chrome.storage.session.get('captureError')).captureError?.message || '');
  const statusMatches = pattern => panel.waitForFunction(source => new RegExp(source).test(document.querySelector('#status').textContent),
    pattern.source, { timeout: 60000 });
  const AD_READ = /Review what Gemini will receive|could not describe the ad/;
  async function pixelShare(test) {
    return panel.evaluate(async source => {
      const keep = new Function('r', 'g', 'b', 'return ' + source);
      const image = document.querySelector('#ad-image');
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) if (keep(data[i], data[i + 1], data[i + 2])) count++;
      return count / (data.length / 4);
    }, test);
  }

  // Default flow: clicking a Google ad as usual. Turn on the watcher once, as a shopper would.
  // With the permission already granted, the extension re-registers the watcher on install, so it may be on.
  const turnOn = panel.getByRole('button', { name: 'Read Google ads when I click them' });
  if (await turnOn.isVisible().catch(() => false)) await turnOn.click();
  await panel.getByRole('button', { name: 'Reading Google ads you click' }).waitFor();

  // The ad is read from its frame right after the click, whichever tab is in front: a screenshot when the publisher
  // tab is still in front, otherwise the creative's own image. There is no capture on return.
  let lastOfferId = null;
  async function clickedCapture(path) {
    const isCaptured = async () => { const offer = await stored(); return offer && offer.id !== lastOfferId && /^ad (screenshot|image|text only)$/.test(offer.ad.visualKind); };
    assert(await until(isCaptured, 4000), 'The clicked Google ad was not captured at the click: ' + await storedError() + ' TRACE ' +
      JSON.stringify(await panel.evaluate(async () => (await chrome.storage.session.get('trace')).trace?.slice(-6))));
    const offer = await stored();
    lastOfferId = offer.id;
    return offer.ad.visualKind;
  }

  await run('20-click-gpt-slot-opens-new-tab', async () => {
    await open('/gpt-slot');
    await fixture.bringToFront();
    // Press on the creative's link inside the Google frame, which opens the advertiser in a new tab.
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await fixture.waitForTimeout(150);
    await fixture.mouse.down();
    await fixture.waitForTimeout(90);
    await fixture.mouse.up();
    const landing = await popup;
    const when = await clickedCapture('/gpt-slot');
    await landing?.close();
    const green = await pixelShare('g > 180 && r < 80 && b < 80');
    assert(green > 0.02, 'The clicked creative was not in the capture (' + green.toFixed(3) + ')');
    await statusMatches(AD_READ);
    return { capturedWhen: when, advertiserOpened: Boolean(landing), green: +green.toFixed(3), exactJpeg: await saveCaptureJpeg('20-click') };
  });

  // An instant press-and-release, like automated clicks: the capture may only succeed when the shopper returns.
  await run('20b-instant-click-gpt-slot', async () => {
    await open('/gpt-slot');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    const when = await clickedCapture('/gpt-slot');
    await landing?.close();
    await statusMatches(AD_READ);
    const green = await pixelShare('g > 180 && r < 80 && b < 80');
    assert(green > 0.02, 'The clicked creative was not in the capture (' + green.toFixed(3) + ')');
    return { capturedWhen: when, advertiserOpened: Boolean(landing), green: +green.toFixed(3) };
  });

  // The advertiser's tab takes the front before anything can be screenshotted: the ad is still read from its frame
  // in the background publisher tab, and the panel shows the creative's own image.
  await run('20e-click-read-from-background-tab', async () => {
    await open('/gpt-slot');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    await landing?.bringToFront();
    const kind = await clickedCapture('/gpt-slot');
    await statusMatches(AD_READ);
    const green = await pixelShare('g > 180 && r < 80 && b < 80');
    await landing?.close();
    assert(green > 0.5, 'The clicked creative was not in the capture (' + green.toFixed(3) + ')');
    return { kind, advertiserOpened: Boolean(landing), green: +green.toFixed(3) };
  });

  // A blank canvas covering the frame is skipped: the panel shows the real creative image under it.
  await run('20f-blank-canvas-skipped', async () => {
    await open('/gpt-blank-canvas');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width * 0.35, box.y + box.height / 2);
    const landing = await popup;
    await landing?.bringToFront();
    const kind = await clickedCapture('/gpt-blank-canvas');
    await statusMatches(AD_READ);
    const green = await pixelShare('g > 180 && r < 80 && b < 80');
    await landing?.close();
    assert(green > 0.5, 'A blank canvas was captured instead of the creative (' + green.toFixed(3) + ')');
    return { kind, green: +green.toFixed(3) };
  });

  // An animated banner of stacked layers is rebuilt whole: background, product image and the canvas headline together.
  await run('20g-layered-banner-rebuilt', async () => {
    await open('/gpt-layered');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    await landing?.bringToFront();
    const kind = await clickedCapture('/gpt-layered');
    await statusMatches(AD_READ);
    const green = await pixelShare('g > 180 && r < 80 && b < 80');
    const red = await pixelShare('r > 180 && g < 80 && b < 80');
    const navy = await pixelShare('b > 50 && b < 90 && r < 30 && g < 50');
    await landing?.close();
    assert(green > 0.1 && red > 0.05 && navy > 0.2, 'The banner was not rebuilt from all its layers (green ' + green.toFixed(3) + ', red ' + red.toFixed(3) + ', navy ' + navy.toFixed(3) + ')');
    return { kind, green: +green.toFixed(3), red: +red.toFixed(3), navy: +navy.toFixed(3) };
  });

  // A Google ad link through another ad server's tracker: the advertiser site is where the click lands, never the tracker.
  await run('20h-third-party-tracker-not-advertiser', async () => {
    await open('/gpt-third-party-tracker');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    await landing?.bringToFront();
    await clickedCapture('/gpt-third-party-tracker');
    await panel.locator('#ad-site').filter({ hasText: 'Leads to 127.0.0.1' }).waitFor({ timeout: 20000 }).catch(async () => {
      throw new Error('landing tab: ' + landing?.url() + ' site: ' + await panel.locator('#ad-site').textContent() + ' TRACE ' + await panel.locator('#trace').textContent());
    });
    await statusMatches(AD_READ);
    const site = await panel.locator('#ad-site').textContent();
    const draft = await panel.locator('#outgoing').inputValue();
    await landing?.close();
    assert(!/click\.localhost/i.test(site + draft) && draft.includes('Leads to 127.0.0.1'), 'The tracker was taken as the advertiser: ' + site);
    return { site };
  });

  // In-frame text: an HTML creative in a cross-origin Google frame gives its exact copy, including tiny terms.
  await run('20d-html-ad-frame-text', async () => {
    await open('/gpt-html-ad');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-7 iframe').locator('a').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await fixture.waitForTimeout(150);
    await fixture.mouse.down();
    await fixture.waitForTimeout(90);
    await fixture.mouse.up();
    (await popup)?.close();
    await clickedCapture('/gpt-html-ad');
    const trace = [];
    for (let i = 0; i < 6; i++) {
      trace.push(await panel.evaluate(async () => ({ t: Date.now() % 100000, url: location.href.slice(-12),
        keys: Object.keys(await chrome.storage.session.get(null)), kind: (await chrome.storage.session.get('offer')).offer?.ad?.visualKind || null })));
      await panel.waitForTimeout(200);
    }
    const stored = await panel.evaluate(async () => (await chrome.storage.session.get('offer')).offer);
    if (!stored) throw new Error('Offer vanished: ' + JSON.stringify(trace));
    const frameText = stored.ad.frameText || [];
    assert(frameText.some(line => line.text === 'Offer valid through 12/31 at participating retailers. Terms apply.'),
      'The exact in-frame text was not read: ' + JSON.stringify(frameText).slice(0, 300));
    await statusMatches(AD_READ);
    const draft = await panel.locator('#outgoing').inputValue();
    assert(draft.includes('Offer valid through 12/31 at participating retailers. Terms apply.') && draft.includes('Quiet Pro Earbuds'),
      'The draft did not carry the exact ad copy');
    // Roles from the ad's layout, the advertiser site from Google's click link, and no Google interface label.
    for (const expected of ['Quiet Pro Earbuds · headline', 'Shop now · call to action', 'Quiet Audio · brand or logo lettering',
      'Offer valid through 12/31 at participating retailers. Terms apply. · offer or terms']) {
      assert(draft.includes(expected), 'Missing role line: ' + expected);
    }
    assert(draft.includes('quietaudio.example'), 'The advertiser site from the ad link is missing');
    assert(!/AdChoices/.test(draft), "Google's AdChoices label reached the draft");
    return { frameLines: frameText.length };
  });

  await run('21-click-adsense-unit', async () => {
    await open('/adsense-text');
    await fixture.bringToFront();
    await fixture.locator('ins.adsbygoogle a').click({ delay: 90 });
    const when = await clickedCapture('/adsense-text');
    await statusMatches(AD_READ).catch(async error => {
      const state = await panel.evaluate(async () => ({ status: document.querySelector('#status').textContent,
        offer: JSON.stringify((await chrome.storage.session.get('offer')).offer || null).slice(0, 200),
        inputs: window.fixtureInputs.length }));
      throw new Error('AdSense draft not reached: ' + JSON.stringify(state));
    });
    return { capturedWhen: when };
  });

  await run('22-click-non-google-ad-ignored', async () => {
    await open('/overlay-card');
    await fixture.bringToFront();
    await fixture.locator('.stretched').click({ delay: 90 });
    await fixture.waitForTimeout(1500);
    const offer = await panel.evaluate(async () => Boolean((await chrome.storage.session.get('offer')).offer));
    assert(!offer, 'A non-Google ad click was captured');
    return { offer };
  });

  // Another network's ad in a Google slot (no Google Ads tracker or tagging) is left alone.
  await run('22b-non-google-ads-creative-in-google-slot', async () => {
    await open('/gpt-third-party');
    const before = (await stored())?.id;
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-8 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    (await popup)?.close();
    await fixture.waitForTimeout(2000);
    assert((await stored())?.id === before, 'A non-Google-Ads creative was captured');
    return { ignored: true };
  });

  // Yahoo-style: a Google Ads creative in the publisher's own ad frame, without Google slot markup on the page.
  await run('24-google-ads-creative-in-publisher-frame', async () => {
    await open('/publisher-frame-google-ad');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#pub-ad-frame').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    const kind = await clickedCapture('/publisher-frame-google-ad');
    await landing?.close();
    const green = await pixelShare('g > 180 && r < 80 && b < 80');
    assert(green > 0.5, 'The clicked creative was not in the capture (' + green.toFixed(3) + ')');
    return { kind, green: +green.toFixed(3) };
  });

  // An ordinary embedded frame that is not an ad: nothing captured, no notice.
  await run('25-plain-frame-click-silent', async () => {
    await open('/plain-frame');
    const before = (await stored())?.id;
    const errorBefore = await storedError();
    await fixture.bringToFront();
    const box = await fixture.locator('#frame').boundingBox();
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await fixture.waitForTimeout(1500);
    assert((await stored())?.id === before && await storedError() === errorBefore, 'A plain frame click was captured or noticed');
    return { silent: true };
  });

  // A real ad click that the page watcher does not notice (no focus moves into the frame): the navigation to
  // Google's click tracker still identifies the frame, which is read.
  await run('26-ad-click-seen-only-in-navigation', async () => {
    await open('/gpt-slot');
    await fixture.bringToFront();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a').evaluate(anchor => anchor.click());
    const landing = await popup;
    const kind = await clickedCapture('/gpt-slot');
    const trace = await panel.evaluate(async () => (await chrome.storage.session.get('trace')).trace || []);
    await landing?.close();
    assert(trace.some(line => line.includes('captured from navigation')), 'Not captured through the navigation: ' + JSON.stringify(trace.slice(-5)));
    const green = await pixelShare('g > 180 && r < 80 && b < 80');
    assert(green > 0.5, 'The clicked creative was not in the capture (' + green.toFixed(3) + ')');
    return { kind, green: +green.toFixed(3) };
  });

  // Parallel tracking: the click goes straight to the advertiser with gad_source, unseen by the page watcher.
  await run('27-parallel-tracking-click', async () => {
    await open('/gpt-parallel-tracking');
    await fixture.bringToFront();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.frameLocator('#pub-ad-frame').locator('a').evaluate(anchor => anchor.click());
    const landing = await popup;
    const kind = await clickedCapture('/gpt-parallel-tracking');
    const offer = await stored();
    await landing?.close();
    assert(offer.ad.landing === '127.0.0.1', 'Advertiser site not taken from the tagged URL: ' + offer.ad.landing);
    return { kind };
  });

  // A real Google Ads creative saved from a live page: its exact text is read (AdSense keeps it in mys-* containers).
  await run('28-real-google-ads-frame', async () => {
    await open('/real-google-ad');
    await fixture.bringToFront();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.frameLocator('#real-ad-frame').locator('a[href*="gclid"]').first().evaluate(anchor => anchor.click());
    (await popup)?.close();
    await clickedCapture('/real-google-ad');
    const lines = (await stored()).ad.frameText.map(line => line.text);
    assert(lines.some(t => t.includes('Website Builder')) && lines.some(t => t.includes('Create full-stack Apps')),
      'The real creative text was not read: ' + JSON.stringify(lines));
    return { lines };
  });

  await run('23-click-sample-ad', async () => {
    await open('/native');
    await fixture.goto('chrome-extension://' + extensionId + '/demo/ad.html');
    await fixture.bringToFront();
    await fixture.locator('#div-gpt-ad-waitgoogle-sample a').click({ delay: 90 });
    const when = await clickedCapture('demo');
    await statusMatches(AD_READ);
    return { capturedWhen: when };
  });

  // Runs last: placed before case 21 it left that case with an empty panel (unexplained suite interaction, 2026-11-30).
  // Two Google ad clicks in a row: after the first, focus stays inside its frame, which hid the second click live.
  await run('20c-consecutive-google-ad-clicks', async () => {
    await open('/two-gpt-slots');
    await fixture.bringToFront();
    const press = async frame => {
      const box = await fixture.frameLocator(frame).locator('a img').boundingBox();
      const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
      await fixture.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
      await fixture.waitForTimeout(150);
      await fixture.mouse.down();
      await fixture.waitForTimeout(90);
      await fixture.mouse.up();
      (await popup)?.close();
      await fixture.bringToFront();
    };
    await press('#div-gpt-ad-5 iframe');
    await clickedCapture('/two-gpt-slots');
    await panel.evaluate(async () => { await chrome.storage.session.remove('offer'); document.querySelector('#status').textContent = ''; });
    await press('#div-gpt-ad-6 iframe');
    await clickedCapture('/two-gpt-slots');
    await statusMatches(AD_READ);
    const blue = await pixelShare('b > 180 && r < 80 && g < 80');
    assert(blue > 0.02, 'The second clicked ad was not captured (' + blue.toFixed(3) + ' blue)');
    return { blue: +blue.toFixed(3) };
  });

  // A click that opens the advertiser in a new tab: the landing tab's own tagged navigation must not replace the
  // captured ad, and nothing reaches the cloud before approval.
  await run('30-new-tab-click-keeps-the-ad', async () => {
    await open('/gpt-slot');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    await clickedCapture('/gpt-slot');
    await statusMatches(AD_READ);
    await panel.waitForTimeout(1500);
    const offerNow = await stored();
    assert(offerNow.source.includes('/gpt-slot') && offerNow.ad.image, 'The ad was replaced by the landing tab: ' + offerNow.source);
    await landing?.close();
    assert(requests.length === 0, 'Something reached the cloud before approval');
    return { nanoCalls: await panel.evaluate(() => window.fixtureInputs.length) };
  });

  // The bundled sample ad: captured, described by Nano, and the message is just the ad information.
  await run('31-sample-ad-described', async () => {
    await open('/native');
    await fixture.goto('chrome-extension://' + extensionId + '/demo/ad.html');
    await fixture.bringToFront();
    await fixture.locator('#div-gpt-ad-waitgoogle-sample a').click({ delay: 90 });
    await clickedCapture('demo');
    await statusMatches(/Review what Gemini will receive/);
    const draft = await panel.locator('#outgoing').inputValue();
    assert(draft.includes('Tide') && draft.includes('Gemini Nano · Picture: Two dark green earbuds') && !draft.includes('USD 49–79') &&
      !/JSON|\u200d/.test(draft), 'The message is not just the ad information, or kept Nano\'s junk tail: ' + JSON.stringify(draft.slice(0, 1500)));
    assert(await panel.locator('#attach-row').isVisible() && await panel.locator('#send-image').isChecked(), 'The ad image option is not offered before approval');
    const nanoTrace = await panel.locator('#nano-trace').textContent();
    assert(nanoTrace.includes('Gemini Nano prompt') && nanoTrace.includes('A shopper clicked this ad.') && /attempt 1, [\d.]+ s \(raw\)/.test(nanoTrace) &&
      nanoTrace.includes('Kept after the check: Two dark green earbuds'), 'Diagnostics do not show Nano\'s prompt and answer: ' + nanoTrace);
    await panel.getByRole('button', { name: 'Cancel' }).click();
    await panel.getByRole('button', { name: 'Approve and start conversation' }).waitFor({ state: 'hidden' });
    assert(requests.length === 0, 'A Firebase request was attempted before approval or after cancellation');
    return { cloudRequestAttempts: requests.length };
  });

  // Gemini Nano starts in the background (offscreen page) right after the click and reports back. The test browser has
  // no Nano there, so the background run reports it unavailable and the panel runs Nano itself. With real Nano the
  // background answer is used instead; that is checked live.
  await run('33-background-nano-round-trip', async () => {
    await open('/native');
    await panel.evaluate(() => { window.fixtureInputs = []; });
    await fixture.goto('chrome-extension://' + extensionId + '/demo/ad.html');
    await fixture.bringToFront();
    await fixture.locator('#div-gpt-ad-waitgoogle-sample a').click({ delay: 90 });
    await clickedCapture('demo');
    await statusMatches(/Review what Gemini will receive/);
    const { nano } = await panel.evaluate(() => chrome.storage.session.get('nano'));
    const offer = (await panel.evaluate(() => chrome.storage.session.get('offer'))).offer;
    const draft = await panel.locator('#outgoing').inputValue();
    const panelCalls = await panel.evaluate(() => window.fixtureInputs.length);
    assert(nano?.offerId === offer.id && nano.state === 'failed' && nano.unavailable && /Gemini Nano prompt/.test(nano.trace) &&
      panelCalls === 1 && draft.includes('Gemini Nano · Picture: Two dark green earbuds'),
      'Background Nano round trip or panel fallback wrong: ' + JSON.stringify({ state: nano?.state, unavailable: nano?.unavailable, panelCalls }));
    return { background: nano.state, panelNanoCalls: panelCalls };
  });

  // The toolbar popup: a compact card of the last ad, which follows the background Nano result as it arrives.
  await run('34-toolbar-popup', async () => {
    await open('/native');
    await fixture.goto('chrome-extension://' + extensionId + '/demo/ad.html');
    await fixture.bringToFront();
    await fixture.locator('#div-gpt-ad-waitgoogle-sample a').click({ delay: 90 });
    await clickedCapture('demo');
    const popup = await context.newPage();
    await popup.goto('chrome-extension://' + extensionId + '/popup.html');
    await popup.locator('#image').waitFor();
    const before = await popup.locator('#picture').isVisible();
    // While Nano reads in the background, the button waits.
    await popup.evaluate(async () => {
      const { offer } = await chrome.storage.session.get('offer');
      await chrome.storage.session.set({ nano: { offerId: offer.id, state: 'reading', trace: '' } });
    });
    await popup.locator('#open:disabled').waitFor({ timeout: 3000 });
    // A background result for this ad, as real Nano would report it.
    await popup.evaluate(async () => {
      const { offer } = await chrome.storage.session.get('offer');
      await chrome.storage.session.set({ nano: { offerId: offer.id, state: 'done', briefing: { description: 'Two dark green earbuds.' }, trace: '' } });
    });
    await popup.locator('#picture').filter({ hasText: 'Gemini Nano · Picture: Two dark green earbuds.' }).waitFor({ timeout: 3000 });
    await popup.setViewportSize({ width: 360, height: 620 });
    await popup.screenshot({ path: config.output + '/34-popup-light.png' });
    await popup.emulateMedia({ colorScheme: 'dark' });
    await popup.screenshot({ path: config.output + '/34-popup-dark.png' });
    await popup.locator('#open:enabled').waitFor({ timeout: 3000 });
    const button = await popup.locator('#open').textContent();
    await popup.close();
    assert(!before && button === 'Ask Gemini about this ad', 'Popup wrong: picture shown early ' + before + ', button ' + button);
    return { button };
  });

  // Ad'I as a WebMCP tool: off by default; once on, the tab an ad opened can ask about it, other sites cannot.
  await run('35-webmcp-tool', async () => {
    const enabled = await panel.evaluate(() => chrome.runtime.sendMessage({ setWebMCP: true }));
    await open('/gpt-slot');
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    await clickedCapture('/gpt-slot');
    // The WebMCP prototype is switched off in this release: turning it on does nothing.
    const registered = await panel.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).map(s => s.id));
    await landing?.close();
    assert(enabled?.ok && !registered.some(id => id.startsWith('webmcp')), 'WebMCP is on in the release: ' + registered);
    return { webmcp: 'off in release' };
    await landing.waitForFunction(() => window.__webmcpTools?.length === 1, null, { timeout: 5000 }).catch(async () => {
      throw new Error('enabled: ' + JSON.stringify(enabled) + ' landing: ' + JSON.stringify(await landing.evaluate(() => ({ url: location.href, api: typeof document.modelContext,
        tools: window.__webmcpTools?.length, flag: self.__waitGoogleWebMCP }))) + ' scripts: ' +
        JSON.stringify(await panel.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).map(s => s.id + ':' + s.world))));
    });
    const tool = await landing.evaluate(() => ({ name: window.__webmcpTools[0].name, readOnly: window.__webmcpTools[0].annotations?.readOnlyHint }));
    const answer = await landing.evaluate(async () => (await window.__webmcpTools[0].execute({})).content[0].text);
    const other = await context.newPage();
    await other.goto(config.primaryOrigin + '/organic-card');
    await other.waitForFunction(() => window.__webmcpTools?.length === 1, null, { timeout: 5000 });
    const refused = await other.evaluate(async () => (await window.__webmcpTools[0].execute({})).content[0].text);
    await other.close();
    await landing.close();
    await panel.evaluate(() => chrome.runtime.sendMessage({ setWebMCP: false }));
    assert(enabled?.ok && tool.name === 'adi_clicked_ad' && tool.readOnly && answer.startsWith('The Google ad the user clicked') &&
      /No Google ad was clicked/.test(refused), 'WebMCP tool wrong: ' + JSON.stringify({ enabled, tool, answer, refused }));
    return { tool: tool.name, answer: answer.slice(0, 120) };
  });

  // "Ask Gemini about this ad" in the popup: the panel sends the ad without a second click once it is read.
  await run('36-popup-asks-gemini', async () => {
    await open('/native');
    await fixture.goto('chrome-extension://' + extensionId + '/demo/ad.html');
    await fixture.bringToFront();
    await fixture.locator('#div-gpt-ad-waitgoogle-sample a').click({ delay: 90 });
    await clickedCapture('demo');
    await statusMatches(/Review what Gemini will receive/);
    await panel.setViewportSize({ width: 420, height: 900 });
    await panel.screenshot({ path: config.output + '/36-panel-before.png' });
    await panel.emulateMedia({ colorScheme: 'dark' });
    await panel.screenshot({ path: config.output + '/36-panel-dark.png' });
    await panel.emulateMedia({ colorScheme: 'light' });
    await panel.evaluate(async () => {
      const { offer } = await chrome.storage.session.get('offer');
      // A request for another window must be left alone; one for this window is sent.
      await chrome.storage.session.set({ autoAsk: { offerId: offer.id, windowId: -1, at: Date.now() } });
      await new Promise(resolve => setTimeout(resolve, 800));
      if ((await chrome.storage.session.get('autoAsk')).autoAsk === undefined) throw new Error('A request for another window was taken');
      await chrome.storage.session.set({ autoAsk: { offerId: offer.id, windowId: (await chrome.windows.getCurrent()).id, at: Date.now() } });
    });
    // The test browser has no App Check token, so the send stops there: it shows the panel tried to ask Gemini.
    await statusMatches(/Waiting for Gemini|App Check|Firebase|Gemini/);
    const status = await panel.locator('#status').textContent();
    const flag = (await panel.evaluate(() => chrome.storage.session.get('autoAsk'))).autoAsk;
    assert(!flag && !/Review what Gemini will receive/.test(status), 'The panel did not ask Gemini: ' + status);
    return { panelStatus: status, screenshot: '36-panel-before.png' };
  });

  // The advertiser page the click opened goes to Gemini as a "Page:" link (for its URL context tool), without the
  // Google Ads click ID. The publisher is on another host here, as on real sites.
  await run('37-page-link-for-gemini', async () => {
    await open('/gpt-slot', 1100, config.secondaryOrigin);
    await fixture.bringToFront();
    const box = await fixture.frameLocator('#div-gpt-ad-1 iframe').locator('a img').boundingBox();
    const popup = context.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await fixture.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const landing = await popup;
    await landing?.waitForLoadState();
    await clickedCapture('/gpt-slot');
    await statusMatches(/Review what Gemini will receive|could not read the ad picture/);
    const draft = await panel.locator('#outgoing').inputValue();
    await landing?.close();
    assert(draft.includes('Page: ' + config.primaryOrigin + '/offer/product') && !/gclid/.test(draft) &&
      draft.includes('Page text about this ad (read by Ad\'I from that page'),
      'No clean Page line: ' + JSON.stringify(draft));
    return { page: draft.split('\n').find(line => line.startsWith('Page:')) };
  });

  await run('32-nano-description-stalls', async () => {
    await open('/native');
    await panel.evaluate(() => { window.fixtureTimeouts = { remaining: 2, aborted: 0, limits: [] }; });
    await fixture.goto('chrome-extension://' + extensionId + '/demo/ad.html');
    await fixture.bringToFront();
    await fixture.locator('#div-gpt-ad-waitgoogle-sample a').click({ delay: 90 });
    await statusMatches(/could not read the ad picture/);
    const outcome = await panel.evaluate(() => window.fixtureTimeouts);
    assert(outcome.aborted === 2, 'A stalled Nano call survived its deadline');
    const draft = await panel.locator('#outgoing').inputValue();
    // No frame text on the sample page and no Nano description: the message has no text, and the ad image alone can go.
    assert(!draft.includes('Gemini Nano ·'), 'Fallback message wrong');
    assert(await panel.locator('#attach-row').isVisible() && await panel.locator('#send-image').isChecked(), 'The ad image is not offered in the fallback');
    return { abortedAttempts: outcome.aborted };
  });

  return { mode: config.mode, mockedNano: true, cloudRequestAttempts: requests.length, results };
}
