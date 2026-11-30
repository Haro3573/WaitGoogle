import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

function png(width, height, pixel) {
  function chunk(name, data) {
    const type = Buffer.from(name);
    const result = Buffer.alloc(12 + data.length);
    result.writeUInt32BE(data.length, 0);
    type.copy(result, 4);
    data.copy(result, 8);
    result.writeUInt32BE(crc32(result.subarray(4, 8 + data.length)), 8 + data.length);
    return result;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = width * 3 + 1;
  const rows = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) rows.set(pixel(x), y * stride + 1 + x * 3);
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))
  ]);
}

const green = [0, 220, 25];
const red = [230, 10, 10];
const blue = [15, 15, 225];
const images = {
  '/green.png': png(32, 32, () => green),
  '/red.png': png(32, 32, () => red),
  '/blue.png': png(32, 32, () => blue),
  '/crop.png': png(288, 96, x => x < 192 ? red : blue)
};
const img = (color, id = 'visual') => `<img id="${id}" src="/${color}.png" alt="${color} creative">`;
const card = (color, destination = color, id = 'visual') =>
  `<article aria-label="Sponsored"><a href="/offer/${destination}">${img(color, id)}</a></article>`;
function html(body, script = '') {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>WaitGoogle fixture</title><style>
    body{font:18px system-ui;margin:24px}article,section{margin-block:16px}
    img,.background{display:inline-block;width:64px;height:64px;vertical-align:middle}
    img.crop{object-fit:cover;object-position:right center}
    iframe{width:380px;height:170px}
  </style><main>${body}</main>${script ? `<script>${script}</script>` : ''}`;
}

let secondaryOrigin;
// Google Ads creatives click through Google's tracker (adurl=) and show Google's ad badge. The suite answers the
// tracker with a redirect to adurl, as Google does.
const gclick = path => 'https://adclick.g.doubleclick.net/pcs/click?xai=test&adurl=' + encodeURIComponent(primaryOrigin + path);
const badge = '<div id="abgc" style="position:absolute;top:0;right:0;width:15px;height:15px;background:#fff"></div>';
function fixture(path) {
  switch (path) {
    case '/real-nano':
      return html('<article aria-label="Sponsored"><a href="/offer/nano"><img id="visual" src="/nano-creative.svg" alt="Ad creative" style="width:420px;height:220px"><span>See available models</span></a></article>');
    case '/real-nano-neighbor':
      return html('<article aria-label="Sponsored"><a href="/offer/nano"><img id="visual" src="/nano-creative.svg" alt="Ad creative" style="width:420px;height:220px"><span>Neighboring offer: Tide Buds Plus for $79. See available models.</span></a></article>');
    case '/real-nano-plus':
      return html('<article aria-label="Sponsored"><a href="/offer/nano"><img id="visual" src="/nano-plus.svg" alt="Ad creative" style="width:420px;height:220px"><span>Neighboring offer: Tide Buds for $49. Compare models.</span></a></article>');
    case '/native':
      return html(`${card('green')}<article><a href="/offer/organic">${img('red', 'organic')}Organic article</a></article>`);
    case '/responsive':
      return html('<article aria-label="Sponsored"><a href="/offer/responsive"><picture><source media="(min-width:900px)" srcset="/green.png"><img id="visual" src="/red.png" alt="Responsive creative"></picture></a></article>');
    case '/crop':
      return html('<article aria-label="Sponsored"><a href="/offer/crop"><img class="crop" id="visual" src="/crop.png" alt="Right-cropped creative"></a></article>');
    case '/carousel':
      return html(`<button id="next">Next</button><section id="carousel">${card('red', 'first', 'first')}<div id="second" hidden>${card('blue', 'second')}</div></section>`,
        "document.querySelector('#next').onclick = () => { document.querySelector('#first').closest('article').hidden = true; document.querySelector('#second').hidden = false; };");
    case '/background':
      return html('<article aria-label="Sponsored"><a href="/offer/background"><span id="visual" class="background" style="background: url(/green.png) center/cover" aria-label="Background creative"></span>Ad image background</a></article>');
    case '/layered-background':
      return html('<article aria-label="Sponsored"><a href="/offer/layers"><span id="visual" class="background" style="background: linear-gradient(transparent,#000),url(/green.png) center/cover"></span>Layered creative</a></article>');
    case '/dynamic':
      return html('<button id="insert">Insert ad</button><button id="refresh">Refresh ad</button><section id="slot"></section>',
        `const slot = document.querySelector('#slot'); document.querySelector('#insert').onclick = () => slot.innerHTML = ${JSON.stringify(card('green', 'inserted'))}; document.querySelector('#refresh').onclick = () => slot.innerHTML = ${JSON.stringify(card('blue', 'refreshed'))};`);
    case '/sibling':
      return html('<article aria-label="Sponsored"><div class="background" style="background: url(/green.png) center/cover"></div><a id="visual" href="/offer/sibling">Ad headline beside image</a></article>');
    case '/ambiguity':
      return html(`<article aria-label="Sponsored"><a href="/offer/ambiguous">${img('green', 'one')}${img('red', 'two')}<span id="visual">Headline outside both images</span></a></article>`);
    case '/same-frame':
      return html('<iframe id="frame" title="Same-origin ad" src="/inner"></iframe>');
    case '/cross-frame':
      return html(`<iframe id="frame" title="Cross-origin ad" sandbox="allow-scripts allow-same-origin" src="${secondaryOrigin.replace('127.0.0.1', 'localhost')}/inner"></iframe>`);
    case '/inner':
      return html(card('green', 'framed'));
    // General ad-frame check: the creative inside carries no ad label; only the embedding page does.
    case '/inner-plain':
      return html(`<a href="/offer/plain-framed">${img('green')}</a>`);
    case '/labelled-ad-frame':
      return html('<div class="ad-slot"><span>Advertisement</span><iframe id="frame" title="Creative" src="/inner-plain"></iframe></div>');
    case '/iab-size-frame':
      return html('<div><iframe id="frame" title="Creative" src="/inner-plain" style="width:300px;height:250px;border:0"></iframe></div>');
    // Like a publisher ad slot filled by an ad server: the middle frame rewrites its own document (which drops
    // content-script listeners), and the creative sits in a nested frame of a non-standard size.
    case '/nested-ad-slot':
      return html('<div class="ad-slot"><span>Advertisement</span><iframe id="frame" title="Slot" src="/rewritten-slot" style="width:420px;height:220px"></iframe></div>');
    case '/rewritten-slot':
      return html('', "setTimeout(() => { document.open(); document.write('<!doctype html><body style=margin:0><iframe id=inner src=/inner-plain style=width:400px;height:200px;border:0></iframe>'); document.close(); }, 50);");
    // Native ad card: image and title link to one destination, with a short "· Ad" label.
    case '/native-card':
      return html(`<div class="card"><a href="/offer/native-card">${img('green')}</a><a href="/offer/native-card">Save up to 50%</a><span>Best Buy · Ad</span></div>`);
    // Like Yahoo's native tiles: a transparent overlay anchor without href covers the card; script handles the click.
    case '/overlay-card':
      return html(`<div class="card" style="position:relative;display:inline-block"><div><a href="/offer/overlay-card">${img('green')}</a></div><a class="stretched" style="position:absolute;inset:0"><p style="margin:0;position:absolute;bottom:-1.4em">Best Buy·Ad</p></a></div>`,
        "document.querySelector('.stretched').onclick = () => location.assign('/offer/overlay-card');");
    // Like Yahoo's tiles: the "· Ad" label sits in a script-driven link covering only the text side of the card.
    case '/split-card':
      return html(`<div class="tile" style="display:flex;gap:12px;align-items:center;width:420px;padding:10px;border:1px solid #ccc"><a href="/offer/split">${img('blue', 'logo')}</a><a class="stretched" style="display:block;flex:1"><p id="visual" style="margin:0;font:18px system-ui">Save up to 50% on select deals</p><p style="margin:4px 0 0">Best Buy·Ad</p></a></div>`);
    // A Google Ad Manager slot holding the priced Tide Buds creative, for the price and cancel checks.
    case '/gpt-real-nano':
      return html('<div id="div-gpt-ad-2" data-google-query-id="q2" style="display:inline-block"><a href="/offer/nano"><img id="visual" src="/nano-creative.svg" alt="Ad creative" style="width:420px;height:220px;display:block"></a></div>');
    // A slot whose frame rewrites its document and nests the creative, as ad servers do.
    case '/gpt-nested':
      return html('<div id="div-gpt-ad-3" data-google-query-id="q3" style="display:inline-block"><iframe id="google_ads_iframe_/1/nested_0" src="/rewritten-slot" style="width:420px;height:220px;border:0"></iframe></div>');
    // An animated canvas creative in a slot: the capture is the frame on screen at the click.
    case '/gpt-moving':
      return html('<div id="div-gpt-ad-4" data-google-query-id="q4" style="display:inline-block"><canvas id="game" width="420" height="200"></canvas></div>', `
        const canvas = document.querySelector('#game'), g = canvas.getContext('2d');
        let t = 0;
        (function paint() { t++; g.fillStyle = 'rgb(' + (t % 2 ? 20 : 30) + ',90,60)'; g.fillRect(0, 0, 420, 200);
          g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('Tide Buds', 28, 70);
          g.font = '22px sans-serif'; g.fillText('Active noise cancellation', 28, 130); requestAnimationFrame(paint); })();`);
    // An HTML5 text creative in a cross-origin Google frame, with tiny terms OCR cannot read exactly.
    case '/gpt-html-ad':
      return html(`<div id="div-gpt-ad-7" data-google-query-id="q7" style="display:inline-block"><iframe id="google_ads_iframe_/1/html_0" src="${secondaryOrigin}/inner-html-ad" style="width:420px;height:200px;border:0"></iframe></div>`);
    // Built like a Google responsive display ad: text assets in HTML, a Google click link carrying adurl=, and
    // Google's own AdChoices label.
    case '/inner-html-ad':
      return html('<a href="https://adclick.g.doubleclick.net/pcs/click?xai=test&adurl=https://www.quietaudio.example/earbuds%3Fsrc%3Dad" target="_blank" style="display:block;position:relative;width:400px;height:190px;background:#1b3d6d;color:#fff;text-decoration:none;font-family:Georgia;padding:10px;box-sizing:border-box"><div style="font-size:30px;font-style:italic">Quiet Pro Earbuds</div><div style="font-size:18px;margin-top:6px">Noise cancelling, 30-hour battery</div><div style="font-size:13px;font-weight:700;margin-top:6px">Quiet Audio</div><span class="cta-button" style="display:inline-block;font-size:16px;margin-top:6px;padding:2px 8px;background:#fff;color:#1b3d6d">Shop now</span><div style="font-size:8px;margin-top:10px;opacity:.85">Offer valid through 12/31 at participating retailers. Terms apply.</div><div id="abgc" style="position:absolute;top:0;right:0;font:9px sans-serif;background:#fff;color:#333">AdChoices</div></a>');
    // Two Google slots side by side, for consecutive ad clicks.
    case '/two-gpt-slots':
      return html('<div id="div-gpt-ad-5" data-google-query-id="q5" style="display:inline-block;margin-right:20px"><iframe id="google_ads_iframe_/1/a_0" src="/inner-new-tab" style="width:300px;height:150px;border:0"></iframe></div><div id="div-gpt-ad-6" data-google-query-id="q6" style="display:inline-block"><iframe id="google_ads_iframe_/1/b_0" src="/inner-new-tab-blue" style="width:300px;height:150px;border:0"></iframe></div>');
    case '/inner-new-tab-blue':
      return html(`<a href="${gclick('/offer/new-tab-blue')}" target="_blank" style="position:fixed;inset:0"><img src="/blue.png" alt="blue creative" style="width:100%;height:100%;display:block"></a>${badge}`);
    // An animated banner whose full-size canvas copies out empty (as WebGL canvases do), over a real image.
    case '/gpt-blank-canvas':
      return html('<div id="div-gpt-ad-1" data-google-query-id="q1" style="display:inline-block"><iframe id="google_ads_iframe_/1/test_0" title="3rd party ad content" src="/inner-blank-canvas" style="width:320px;height:150px;border:0"></iframe></div>');
    case '/inner-blank-canvas':
      return html(`<a href="${gclick('/offer/product')}" target="_blank" style="position:fixed;inset:0"><img src="/green.png" alt="green creative" style="position:absolute;left:0;top:0;width:70%;height:100%"><canvas width="320" height="150" style="position:absolute;inset:0;width:100%;height:100%"></canvas></a>${badge}`);
    // An animated banner built from layers: a dark background, a product image on the left, and a full-frame canvas
    // that has drawn only part of its headline so far. The largest single layer is the canvas.
    case '/gpt-layered':
      return html('<div id="div-gpt-ad-1" data-google-query-id="q1" style="display:inline-block"><iframe id="google_ads_iframe_/1/test_0" title="3rd party ad content" src="/inner-layered" style="width:320px;height:150px;border:0"></iframe></div>');
    case '/inner-layered':
      return html(`<a href="${gclick('/offer/product')}" target="_blank" style="position:fixed;inset:0;background:#102040"><img src="/green.png" alt="" style="position:absolute;left:10px;top:20px;width:110px;height:110px"><canvas id="headline" width="320" height="150" style="position:absolute;inset:0;width:100%;height:100%"></canvas></a>${badge}<script>const g=document.getElementById('headline').getContext('2d');g.fillStyle='#e02020';g.fillRect(150,50,140,40);</script>`);
    // Another ad server's click tracker (as PubMatic's): it names no destination and sends the browser on by script.
    case '/tracker':
      return html(`<script>location.replace(${JSON.stringify(primaryOrigin + '/offer/product?ref=tracker')})</script>`);
    // A Google ad whose destination is another ad server's click tracker, which then redirects to the advertiser.
    case '/gpt-third-party-tracker':
      return html('<div id="div-gpt-ad-1" data-google-query-id="q1" style="display:inline-block"><iframe id="google_ads_iframe_/1/test_0" title="3rd party ad content" src="/inner-third-party-tracker" style="width:320px;height:150px;border:0"></iframe></div>');
    case '/inner-third-party-tracker':
      return html(`<a href="https://adclick.g.doubleclick.net/pcs/click?xai=test&adurl=${encodeURIComponent(primaryOrigin.replace('127.0.0.1', 'click.localhost') + '/tracker?operId=1&pubId=2')}" target="_blank" style="position:fixed;inset:0"><img src="/green.png" alt="green creative" style="width:100%;height:100%;display:block"></a>${badge}`);
    // Google-only picker fixtures: a Google Ad Manager slot whose frame would open a new tab, and an AdSense text unit.
    case '/gpt-slot':
      return html('<p>Advertisement</p><div id="div-gpt-ad-1" data-google-query-id="q1" style="display:inline-block"><iframe id="google_ads_iframe_/1/test_0" title="3rd party ad content" src="/inner-new-tab" style="width:320px;height:150px;border:0"></iframe></div>');
    case '/adsense-text':
      return html(`<ins class="adsbygoogle" data-ad-client="ca-pub-0000000000000000" style="display:block;width:340px;padding:14px;border:1px solid #ccc;font:22px system-ui"><small>Ad</small><p id="visual" style="margin:8px 0">Holiday sale: 50% off headphones</p><a href="${gclick('/offer/text-ad')}">Shop now</a>${badge}</ins>`);
    // A text-only ad, as many native and search-style ads are.
    case '/text-ad':
      return html('<div id="slot" class="ad-slot" style="width:320px;padding:16px;border:1px solid #ccc;font:22px system-ui"><small>Sponsored</small><p id="visual" style="margin:8px 0">Holiday sale: 50% off headphones</p><a href="/offer/text-ad">Shop now</a></div>');
    case '/organic-card':
      return html(`<div class="card"><a href="/offer/organic-card">${img('green')}</a><a href="/offer/organic-card">Save up to 50%</a><span>Best Buy · News</span></div>`);
    // Most ads open the advertiser in a new tab.
    case '/new-tab-ad-frame':
      return html('<div class="ad-slot"><span>Advertisement</span><iframe id="frame" title="Creative" src="/inner-new-tab"></iframe></div>');
    // A display creative fills its Google frame, as real banners do.
    case '/inner-new-tab':
      return html(`<a href="${gclick('/offer/product')}" target="_blank" style="position:fixed;inset:0"><img src="/green.png" alt="green creative" style="width:100%;height:100%;display:block"></a>${badge}`);
    // A publisher's own ad frame (no Google slot markup) showing a Google Ads creative, as on Yahoo.
    case '/publisher-frame-google-ad':
      return html('<div class="pub-ad"><iframe id="pub-ad-frame" src="/inner-new-tab" style="width:320px;height:150px;border:0"></iframe></div>');
    // Parallel tracking (Google Ads' default): the creative links straight to the advertiser with auto-tagging.
    case '/gpt-parallel-tracking':
      return html('<div class="pub-ad"><iframe id="pub-ad-frame" src="/inner-parallel" style="width:320px;height:150px;border:0"></iframe></div>');
    case '/inner-parallel':
      return html(`<a href="/offer/product?gad_source=5&gad_campaignid=1" target="_blank" style="position:fixed;inset:0"><img src="/green.png" alt="green creative" style="width:100%;height:100%;display:block"></a>${badge}`);
    // Another network's creative filling a Google slot: no Google click tracker, no Google badge.
    case '/gpt-third-party':
      return html('<div id="div-gpt-ad-8" data-google-query-id="q8" style="display:inline-block"><iframe id="google_ads_iframe_/1/tp_0" src="/inner-third-party" style="width:320px;height:150px;border:0"></iframe></div>');
    case '/inner-third-party':
      return html(`<a href="/offer/product" target="_blank" style="position:fixed;inset:0"><img src="/green.png" alt="green creative" style="width:100%;height:100%;display:block"></a>`);
    // A slot that rotates to another ad the moment it is pressed: Ad'I must not show the new ad as the clicked one.
    case '/gpt-rotating':
      return html('<div id="div-gpt-ad-9" data-google-query-id="q9" style="display:inline-block"><iframe id="google_ads_iframe_/1/rot_0" src="/inner-rotating" style="width:320px;height:150px;border:0"></iframe></div>',
        `addEventListener('message', e => { if (e.data === 'rotate') setTimeout(() => document.querySelector('#div-gpt-ad-9').setAttribute('data-google-query-id', 'q9-next'), 30); });`);
    case '/inner-rotating':
      return html(`<a href="${gclick('/offer/product')}" target="_blank" style="position:fixed;inset:0" onpointerdown="parent.postMessage('rotate','*')"><img src="/green.png" alt="green creative" style="width:100%;height:100%;display:block"></a>${badge}`);
    // A real Google Ads creative (Enter Pro on EnglishClub, 2026-11-30), scripts removed. Its links go to Google's
    // tracker and to the advertiser with gclid; the suite blocks every non-local request.
    case '/real-google-ad':
      return html('<div class="pub-ad"><iframe id="real-ad-frame" src="/real-google-ad-frame" style="width:300px;height:250px;border:0"></iframe></div>');
    case '/real-google-ad-frame':
      return readFileSync(new URL('./real-google-ad/frame.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/gi, '');
    case '/plain-frame':
      return html('<div><p>Embedded widget</p><iframe id="frame" title="Widget" src="/inner-plain"></iframe></div>');
    case '/js-exit':
      return html(`<article aria-label="Sponsored"><button id="visual">${img('blue', 'inner-visual')}</button></article>`,
        "document.querySelector('#visual').onclick = () => location.assign('/offer/scripted');");
    case '/asset-fallback':
      return html(`<article aria-label="Sponsored"><a href="/offer/asset"><img id="visual" src="${secondaryOrigin}/green.png" alt="Cross-origin creative"></a></article>`);
    case '/moving-visuals':
      return html('<article aria-label="Sponsored"><canvas id="game" width="320" height="180"></canvas><video id="video" width="320" height="180" muted autoplay playsinline></video></article>', `
        const game = document.querySelector('#game');
        const video = document.querySelector('#video');
        const source = document.createElement('canvas');
        source.width = game.width;
        source.height = game.height;
        video.srcObject = source.captureStream(15);
        const paint = (canvas, title, detail) => {
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#00dd00';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#000';
          ctx.font = 'bold 28px sans-serif';
          ctx.fillText(title, 20, 65);
          ctx.font = '22px sans-serif';
          ctx.fillText(detail, 20, 110);
        };
        setInterval(() => {
          paint(game, 'STAR QUEST', 'Tap to play');
          paint(source, 'NIGHT RUN', '20% off today');
        }, 100);
      `);
    default:
      if (path === '/offer/product') return html('<main><h1>Quiet Pro Earbuds</h1><p>$129. Free shipping. 30-day returns.</p></main><script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Quiet Pro Earbuds","brand":{"@type":"Brand","name":"Quiet Audio"},"offers":{"@type":"Offer","price":"129","priceCurrency":"USD","availability":"https://schema.org/InStock"}}</script>');
      if (path.startsWith('/offer/')) return html(`<h1>Local destination ${encodeURIComponent(path.slice(7))}</h1>`);
      return html('<h1>Ad\'I test server</h1>');
  }
}
function serve(request, response) {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === '/nano-creative.svg' || path === '/nano-plus.svg') {
    const plus = path === '/nano-plus.svg';
    response.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' });
    response.end(`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220"><rect width="420" height="220" fill="#163d33"/><g fill="#ffffff" font-family="sans-serif"><text x="28" y="58" font-size="34">Tide Buds${plus ? ' Plus' : ''}</text><text x="28" y="121" font-size="52">$${plus ? 79 : 49}</text><text x="28" y="176" font-size="23">${plus ? 'Eight-hour battery life' : 'Active noise cancellation'}</text></g></svg>`);
    return;
  }
  if (images[path]) {
    response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    response.end(images[path]);
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(fixture(path));
}
function listen() {
  return new Promise(resolve => {
    const server = createServer(serve);
    server.listen(0, '127.0.0.1', () => resolve('http://127.0.0.1:' + server.address().port));
  });
}
secondaryOrigin = await listen();
const primaryOrigin = await listen();
writeFileSync(process.argv[2], JSON.stringify({ primaryOrigin, secondaryOrigin }));
