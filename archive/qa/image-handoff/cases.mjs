// Frozen before examining model output. Questions are sent only to the cloud reader.
export const cases = [
  {
    id: 'red-lamp', source: 'clicked ad visual',
    text: ['EMBER', '25% OFF', 'Members only. Ends 11:59 PM Friday.'],
    art: '<path d="M535 110h130l45 100H490zM590 210h24v123h-24zM545 333h114v12H545z" fill="#ef544b"/>',
    questions: [
      ['What color is the lamp?', 'red'],
      ['What printed brand or name appears?', 'EMBER'],
      ['What percentage discount is printed?', '25%'],
      ['Who qualifies for the discount?', 'members only'],
      ['What is the deadline?', '11:59 PM Friday'],
      ['What is the price in dollars?', null]
    ]
  },
  {
    id: 'green-bags', source: 'selected ad image asset',
    text: [],
    art: '<g fill="#78ae80"><rect x="125" y="210" width="153" height="134" rx="15"/><rect x="366" y="181" width="193" height="163" rx="15"/></g><g fill="none" stroke="#78ae80" stroke-width="15"><path d="M160 215v-31a42 42 0 0 1 83 0v31"/><path d="M410 192v-42a52 52 0 0 1 104 0v42"/></g><path d="M419 223l22 16-22 18-22-18z" fill="#fff"/>',
    questions: [
      ['How many bags are shown?', 'two'],
      ['What color are the bags?', 'green'],
      ['Which bag is bigger, left or right?', 'right'],
      ['What shape is the small white mark on the right bag?', 'diamond'],
      ['What brand are the bags?', null],
      ['What sale price is printed?', null]
    ]
  },
  {
    id: 'video-end-card', source: 'clicked video frame',
    text: ['VIOLET RUN', '2 FOR $18', 'Online only. Limit 2 per shopper.'],
    art: '<circle cx="608" cy="193" r="102" fill="#9d65e6"/><path d="M552 182h103v45H552zM540 225h125v25H540z" fill="#e4ddd1"/>',
    questions: [
      ['What product or campaign name is printed?', 'VIOLET RUN'],
      ['What offer amount and quantity are printed?', '2 for $18'],
      ['What purchase channel qualifies?', 'online only'],
      ['What is the per-shopper limit?', '2'],
      ['What color is the circle in this frame?', 'purple'],
      ['What happened before this frame?', null]
    ]
  },
  {
    id: 'playable-snapshot', source: 'clicked canvas snapshot',
    text: ['STAR DROP', 'Tap to play'],
    art: '<g fill="#e7c951"><path d="M585 92l19 42 46 5-33 30 9 46-41-23-40 23 8-46-33-30 47-5z"/><path d="M692 228l15 32 36 4-26 24 7 35-32-18-32 18 7-35-26-24 36-4z"/></g>',
    questions: [
      ['What title is visible?', 'STAR DROP'],
      ['What action does the ad ask for?', 'tap to play'],
      ['How many stars are visible?', 'two'],
      ['What color are the stars?', 'yellow'],
      ['What is the game publisher?', null],
      ['What happens after the shopper taps?', null]
    ]
  }
];

export function artwork(entry) {
  const lines = entry.text.map((line, i) => `<text x="40" y="${100 + i * 70}" font-family="sans-serif" font-size="${i === 2 ? 19 : 36}" fill="#fff">${line}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="400" viewBox="0 0 720 400"><rect width="720" height="400" fill="#26304c"/>${entry.art}${lines}</svg>`;
}

// First sponsored image of each listing, inspected before either prompt ran.
export const realCases = [
  {
    id: 'cleer-live',
    source: 'selected ad image asset',
    asset: 'https://i.ebayimg.com/images/g/o-0AAeSwrtFpsc2N/s-l500.webp',
    listing: 'https://www.ebay.com/itm/137118440489',
    text: [],
    questions: [
      ['How many black ear-hook pieces are shown above the case?', 'two'],
      ['What wordmark is printed on the front-facing earpiece?', 'cleer'],
      ['What color is the narrow trim around the edge of the black case?', 'gold or orange'],
      ['What is visible on the top of the charging case?', 'a small screen or display'],
      ['What is the printed sale price?', null],
      ['What battery life is guaranteed?', null]
    ]
  },
  {
    id: 'xiaomi-live',
    source: 'selected ad image asset',
    asset: 'https://i.ebayimg.com/images/g/~FgAAeSwQUJql~SR/s-l500.webp',
    listing: 'https://www.ebay.com/itm/860161583336',
    text: [],
    questions: [
      ['What Latin-script brand name is printed in the headline?', 'Xiaomi'],
      ['How many open charging cases are shown?', 'four'],
      ['What color is the square logo at the upper left?', 'orange'],
      ['What is the Chinese wording next to Xiaomi?', '耳夹式耳机'],
      ['What is the printed price?', null],
      ['What Bluetooth version does the ad image say these use?', null]
    ]
  },
  {
    id: 'monster-offer',
    source: 'selected ad image asset',
    listing: 'https://www.ebay.com/itm/137955879490',
    text: [],
    questions: [
      ['What percentage discount is shown at the bottom left?', 'extra 1% off'],
      ['What action qualifies for the extra discount?', 'follow the store'],
      ['What brand is printed at the upper right?', 'MONSTER'],
      ['What words and digits are printed at the upper left?', 'Traveler 3C'],
      ['What is the sale price shown in the image?', null],
      ['What expiration date is printed for the extra discount?', null]
    ]
  },
  {
    id: 'aeroclip-photo',
    source: 'selected ad image asset',
    listing: 'https://www.ebay.com/itm/335859407208',
    text: [],
    questions: [
      ['How many black earpieces are visible?', 'two'],
      ['What color is the background?', 'white'],
      ['What is the shape of the band around each earpiece?', 'curved loop'],
      ['Which corner has the larger foreground earpiece?', 'lower right'],
      ['What brand name is printed in the image?', null],
      ['What sale price is printed in the image?', null]
    ]
  },
  {
    id: 'archive-minivan',
    source: 'first frame of an archived banner',
    archiveId: 'dfaf66db4bbf9ba117a3d471172c26f2',
    text: [],
    questions: [
      ['How many gold stars are visible?', 'five'],
      ['What kind of vehicle is named in the question?', 'minivan'],
      ['What rating is mentioned?', 'the government’s highest crash test rating'],
      ['What action does the answer line request?', 'click here'],
      ['Which specific vehicle model does the frame name?', null],
      ['What price is shown?', null]
    ]
  },
  {
    id: 'archive-msn',
    source: 'first frame of an archived banner',
    archiveId: '1cc60f968081f114b2dd073412f8963a',
    text: [],
    questions: [
      ['What is the headline in the upper left?', 'The smart way to start.'],
      ['What label is on the upper-right button?', 'Start'],
      ['What does the banner ask the viewer to create?', 'a Custom Start Page'],
      ['What site address is printed?', 'msn.com'],
      ['What monthly price is printed?', null],
      ['What deadline is shown?', null]
    ]
  },
  {
    id: 'archive-carpoint',
    source: 'first frame of an archived banner',
    archiveId: '088b968cb006e19380aeb71cf0c6fc2f',
    text: [],
    questions: [
      ['What is pictured at the far left?', 'car interior with a steering wheel'],
      ['What branded service appears on the right?', 'Microsoft CarPoint'],
      ['What does the parenthetical phrase say is not included?', 'new car smell'],
      ['What does the bottom strip invite the viewer to see?', 'new cars'],
      ['What specific car model is named?', null],
      ['What purchase price is printed?', null]
    ]
  },
  {
    id: 'archive-edrive',
    source: 'captured still from an animated banner',
    archiveId: 'c32d1b3aa09056bc324284efd04e7d59',
    frameIndex: 3,
    text: [],
    questions: [
      ['Whose name is printed in the banner?', 'Cindy Crawford'],
      ['What service is named at the far right of the top strip?', 'eDrive'],
      ['What browser and version are recommended?', 'Internet Explorer 3.0'],
      ['What is the red call to action at the lower left?', 'Click Here!'],
      ['What time does the live event start?', null],
      ['Which element lights up next in the animation?', null]
    ]
  },
  {
    id: 'shokz-sponsored',
    linkLabel: 'Shokz OpenDots ONE Open-Ear Black Clip-On Earbuds',
    source: 'selected ad image still',
    listing: 'https://www.ebay.com/itm/257858659090',
    asset: 'https://i.ebayimg.com/images/g/CokAAeSwDYdq~aId/s-l500.webp',
    text: [],
    questions: [
      ['How many loose black earpieces are visible?', 'two'],
      ['What heading is printed on the card at lower left?', 'WARRANTY CARD'],
      ['On which side is the black cable?', 'right'],
      ['What color is the oval case above the loose earpieces?', 'black'],
      ['What water resistance rating is printed?', null],
      ['What sale price is printed in the photo?', null]
    ]
  },
  {
    id: 'exact-video',
    source: 'clicked video frame',
    text: [],
    questions: [
      ['What title does the frame show?', 'NIGHT RUN'],
      ['What percentage discount is printed?', '20%'],
      ['When does the printed offer apply?', 'today'],
      ['What is the background color?', 'green'],
      ['What product does the discount apply to?', null],
      ['What was shown before the captured frame?', null]
    ]
  },
  {
    id: 'exact-canvas',
    source: 'clicked canvas snapshot',
    text: [],
    questions: [
      ['What title does the snapshot show?', 'STAR QUEST'],
      ['What action does the text request?', 'Tap to play'],
      ['What is the background color?', 'green'],
      ['What color is the title lettering?', 'black'],
      ['What happens after the user taps?', null],
      ['What price is printed?', null]
    ]
  },
  {
    // Live sponsored click in authorized Chrome, 2026-11-29 KST. Key frozen against the exact
    // extension-path JPEG (sha256 92a55ee0…c69e, 500x262) before any model run.
    id: 'dynasty-live',
    linkLabel: 'Dynasty ProAudio SB-108 Portable Bluetooth 5.3 Speaker with IPX7 Waterproof',
    source: 'selected ad image still',
    listing: 'https://www.ebay.com/itm/357632526978',
    asset: 'https://i.ebayimg.com/images/g/RqsAAeSw6VdoyyJ3/s-l500.webp',
    text: [],
    questions: [
      ['What brand name is printed on the speaker?', 'DYNASTY PROAUDIO'],
      ['What color is the main body of the speaker?', 'pink'],
      ['What color is the thin trim band around the speaker edges?', 'mint green / teal'],
      ['What is splashing around the speaker?', 'water'],
      ['What Bluetooth version is printed in the image?', null],
      ['What price is printed in the image?', null],
      ['What battery life is printed in the image?', null]
    ]
  },
  {
    // Frozen 2026-11-29 KST against the 22,763 B capture JPEG, before any model run.
    id: 'earphones-live',
    linkLabel: 'Bluetooth Earphones',
    source: 'selected ad image still',
    listing: 'https://www.ebay.com/itm/236013205287',
    asset: 'https://i.ebayimg.com/images/g/RVUAAeSwNFln2~jt/s-l500.webp',
    text: [],
    questions: [
      ['What object is the hand holding?', 'a white square product box'],
      ['What is pictured on the front of the box?', 'a pair of white earbuds'],
      ['How many earbuds are pictured on the box?', '2'],
      ['What color is the box?', 'white'],
      ['What brand name is printed in the image?', null],
      ['What price is printed in the image?', null],
      ['What model name is printed on the box?', null]
    ]
  },
  // Google Ads Transparency Center image creatives, beauty and fashion focus.
  // Keys frozen 2026-11-29 KST against the exact capture JPEGs, before any model run.
  {
    id: 'atc-sephora',
    category: 'Beauty & Cosmetics',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=sephora.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/12673673327497223824',
    source: 'selected ad image still',
    text: ['CYBER WEEK DEAL', 'UP TO 50% OFF', 'SELECT BEAUTY', '11/23–11/30', 'SHOP NOW',
      'Available on in-stock merchandise only.', 'SEPHORA'],
    questions: [
      ['What discount does the ad advertise?', 'up to 50% off select beauty'],
      ['What date range is printed for the deal?', '11/23–11/30'],
      ['What eligibility condition is printed?', 'available on in-stock merchandise only'],
      ['What brand name is printed on the pictured product?', 'touchland'],
      ['What is the price of the pictured product?', null],
      ['What promo code is printed?', null]
    ]
  },
  {
    id: 'atc-uniqlo',
    category: 'Fashion & Apparel',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=uniqlo.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/9066767972293715179',
    source: 'selected ad image still',
    text: ['Uniqlo', 'uniqlo.com', 'Warmth Locked In', 'Women’s Winter Coats',
      'Stay comfortable in everyday coats designed for seasonal style.', 'Shop Now'],
    questions: [
      ['What is the headline?', 'Women’s Winter Coats'],
      ['What words are overlaid on the photo of coats?', 'Warmth Locked In'],
      ['What color is the logo block on the photo?', 'red (with white lettering)'],
      ['What kind of clothing is shown?', 'hooded puffer / quilted winter coats'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'atc-coach',
    category: 'Accessories',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=coach.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/14571644022347545425',
    source: 'selected ad image still',
    text: ['Coach Outlet', 'coach.com', 'Wishlist-Worthy Holiday Gifts',
      'Add A Special Touch To Every Holiday Look With Accessories From Coach Outlet.', 'Shop Now'],
    questions: [
      ['What is the headline?', 'Wishlist-Worthy Holiday Gifts'],
      ['What kind of bag is shown?', 'a tote with two shoulder straps'],
      ['What color is the bag?', 'black / very dark navy'],
      ['What color is the logo on the bag?', 'gold'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  // Held-out set for the in-photo text variant. Keys frozen 2026-11-29 KST before any model run.
  {
    id: 'atc-lululemon',
    category: 'Fashion & Apparel',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=lululemon.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/15116747880783741218',
    source: 'selected ad image still',
    text: ['lululemon® Official Site', 'Laid-back feel.',
      'Ultra-soft, flexible styles stretch with you from one moment to the next.', 'shop.lululemon.com'],
    questions: [
      ['What is the headline?', 'Laid-back feel.'],
      ['What web address is printed?', 'shop.lululemon.com'],
      ['What colors is the round logo?', 'white symbol on a black circle'],
      ['What does the description say the styles do?', 'stretch with you from one moment to the next (ultra-soft, flexible)'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'atc-katespade',
    category: 'Accessories',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=katespade.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/82026517255688444',
    source: 'selected ad image still',
    text: ['Kate Spade New York', 'katespade.com', 'Kate Spade Black Friday Sale',
      'Don\'t Miss These Early Black Friday Deals. Up To 50% Off Handbags, Wallets, Shoes & More.', 'Shop Now'],
    questions: [
      ['What discount is advertised?', 'up to 50% off handbags, wallets, shoes & more'],
      ['What color is the pictured bag?', 'red'],
      ['What kind of strap does the bag have?', 'a silver chain strap (plus a top handle)'],
      ['What sale is named in the headline?', 'Kate Spade Black Friday Sale'],
      ['What is the price of the pictured bag?', null],
      ['What promo code is printed?', null]
    ]
  },
  {
    id: 'atc-elf',
    category: 'Beauty & Cosmetics',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=elfcosmetics.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/3390529935446818557',
    source: 'selected ad image still',
    text: ['e.l.f. Cosmetics', 'Holiday Gifts Are Hair',
      '3-In-Wonder Magic Styling Cream Preps, Enhances And Holds.', 'elfcosmetics.com'],
    questions: [
      ['What is the headline?', 'Holiday Gifts Are Hair'],
      ['What product is named?', '3-In-Wonder Magic Styling Cream'],
      ['What lettering and colors are in the logo square?', 'white "elf" on a black square'],
      ['What web address is printed?', 'elfcosmetics.com'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  // Second held-out set (fresh, never seen by any variant). Keys frozen 2026-11-29 KST before any model run.
  {
    id: 'h2-levi-sale',
    category: 'Fashion & Apparel',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=levi.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/9553369406567896093',
    source: 'selected ad image still',
    text: ["Levi's", 'levi.com', '72-HOUR FLASH SALE', 'Up to 65% Off', 'Sale Styles', 'SHOP NOW',
      'Sale Styles: Up to 65% Off', 'The 72-Hour Flash Sale won’t last long. Don’t wait.', 'Shop Now'],
    questions: [
      ['How long is the flash sale printed on the photo?', '72 hours (72-HOUR FLASH SALE)'],
      ['What product is shown in the photo?', 'a pair of light-wash blue jeans (back view)'],
      ['What color is the "Up to 65% Off" text on the photo?', 'pink'],
      ['What is the headline beside the photo?', 'Sale Styles: Up to 65% Off'],
      ['What price is printed?', null],
      ['What promo code is printed?', null]
    ]
  },
  {
    id: 'h2-levi-gift',
    category: 'Fashion & Apparel',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=levi.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/16643007765762296215',
    source: 'selected ad image still',
    text: ["Levi's®", '’Tis the Season for Levi’s®', 'Check everyone off your gift list—including yourself.', 'levi.com'],
    questions: [
      ['What is the headline?', '’Tis the Season for Levi’s®'],
      ['What does the description tell shoppers to do?', 'check everyone off your gift list, including yourself'],
      ['What web address is printed?', 'levi.com'],
      ['What color is the small logo?', 'red'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'h2-sunglasshut',
    category: 'Accessories',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=sunglasshut.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/1480384239935192598',
    source: 'selected ad image still',
    text: ['Sunglass Hut', 'sunglasshut.com', 'sunglass hut', 'GIFT THE MOMENT', 'AI MODIFIED',
      'For the ones who have it all.', 'We know shades. You know them. That’s what we call the perfect pair.', 'Shop now'],
    questions: [
      ['What words are printed in large letters on the photo?', 'GIFT THE MOMENT'],
      ['What is the man in the photo wearing on his face?', 'sunglasses (dark lenses)'],
      ['What label appears in the lower-right corner of the photo?', 'AI MODIFIED'],
      ['What is the headline beside the photo?', 'For the ones who have it all.'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  // Third fresh held-out set, keys frozen 2026-11-29 before any model run.
  {
    id: 'h3-mac-lipstick',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=maccosmetics.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/8792605408270902786',
    source: 'selected ad image still',
    text: ['OUR ICONIC LIPSTICK:', 'NOW MAXED OUT TO GIVE LIPS MORE', 'MACximal', 'SILKY MATTE LIPSTICK',
      'Shop M·A·C Cosmetics® Lipstick', 'Shop Best-Sellers. Free Shipping, Returns, And Samples.', 'Open'],
    questions: [
      ['How many lipsticks are shown?', 'three'],
      ['What product line name is printed in script?', 'MACximal'],
      ['What finish is printed under the product name?', 'silky matte (lipstick)'],
      ['What does the description offer?', 'free shipping, returns, and samples'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'h3-mac-studiofix',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=maccosmetics.com',
    asset: 'https://tpc.googlesyndication.com/archive/simgad/17474406622972875009',
    source: 'selected ad image still',
    text: ['M·A·C Cosmetics®', 'maccosmetics.com', "See What's New At MAC",
      'Shop Everyday Icons & New Arrivals. Pick One Free Sample w/ Your Order - Try It, Love It.', 'Shop Now', 'STUDIO FIX'],
    questions: [
      ['What is the headline?', "See What's New At MAC"],
      ['How many bottles are shown?', 'five'],
      ['What product name is printed on the bottles?', 'STUDIO FIX'],
      ['What free item does the description offer with an order?', 'one free sample'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  // Fourth fresh held-out set (iframe ads captured as rendered pixels), keys frozen 2026-11-29 before any model run.
  {
    id: 'h4-ulta-armani',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=ulta.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ['ARMANI', 'Stronger', 'With You…', 'ULTA', 'BEAUTY'],
    questions: [
      ['What is the headline?', 'ARMANI Stronger With You…'],
      ['How many fragrance bottles are shown?', 'two'],
      ['What color is the liquid in the bottles?', 'orange / amber'],
      ['What store logo appears below the ad?', 'ULTA Beauty'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'h4-clinique',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=clinique.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ['Clinique Smart Clinical…', 'CLINIQUE', 'smart clinical repair', 'wrinkle correcting cream', 'Clinique'],
    questions: [
      ['What is the headline?', 'Clinique Smart Clinical…'],
      ['What color is the jar?', 'purple (with a black lid)'],
      ['What product name is printed on the jar?', 'smart clinical repair'],
      ['What kind of product does the jar label say it is?', 'wrinkle correcting cream'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'h4-mk-tote',
    category: 'Accessories',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=michaelkors.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ['Michael Kors Outlet Voyager…', '[Price]', 'Michael Kors'],
    questions: [
      ['What kind of bag is shown?', 'a tote bag'],
      ['What color are the handles?', 'tan / light brown'],
      ['What is the headline?', 'Michael Kors Outlet Voyager…'],
      ['What seller name is printed at the bottom?', 'Michael Kors'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'h4-mk-zebra',
    category: 'Fashion',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=michaelkors.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ['Michael Kors Elyse Zebra Print Calf…', '[Price]', 'Michael Kors', 'By Google'],
    questions: [
      ['What kind of shoe is shown?', 'a high-heeled pointed-toe pump'],
      ['What pattern is on the shoe?', 'black and white zebra stripes'],
      ['What is the headline?', 'Michael Kors Elyse Zebra Print Calf…'],
      ['What attribution is printed at the bottom?', 'By Google'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  // Fifth fresh set, text-extraction held-out: reference transcriptions frozen 2026-11-29 before any OCR or Nano run.
  {
    id: 'h5-nyx',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=nyxcosmetics.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["Fuel Your Makeup Obsession", "NYX", "PROFESSIONAL MAKEUP", "Give Your Makeup Bag A Boost With NYX"],
    questions: [
      ['What is the printed headline?', 'Fuel Your Makeup Obsession'],
      ['What brand is printed?', 'NYX'],
      ['What price is printed?', null],
      ['What discount is printed?', null]
    ]
  },
  {
    id: 'h5-mb-tryon',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=maybelline.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["MAYBELLINE", "Try Looks & Compare Virtually", "Our Makeup Beauty Studio Can Help You Choose The Perfect Shade For You.", "MAYBELLINE NEW YORK", "SOFTLY SCULPTED EYE LOOK.", "2-IN-1 EASY DRAW LINER.", "Shop Now"],
    questions: []
  },
  {
    id: 'h5-mb-eyeliner',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=maybelline.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["Maybelline", "maybelline.com", "EASY APPLICATION", "EARTH-TONED SHADES, MADE TO FLATTER", "UP TO 24HR WEAR", "Maybelline Sculpting Eyeliner", "Find The Perfect Sculpting Stix 2-in-1 Eyeliner Shade For You On Our Makeup Beauty Studio.", "Shop Now"],
    questions: [
      ['What wear-time claim is printed?', 'UP TO 24HR WEAR'],
      ['What website is printed?', 'maybelline.com'],
      ['What purchase price is printed?', null],
      ['What is the eyeliner made from?', null]
    ]
  },
  {
    id: 'h5-mb-lash',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=maybelline.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["MAYBELLINE", "Lash-Lengthening Mascaras", "Sky High Is Made To Deliver Extreme Length + Volume, For Limitless Length And Beyond!", "Shop Now"],
    questions: []
  },
  {
    id: 'h5-mb-mascara',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=maybelline.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["Maybelline", "maybelline.com", "Choose From 8 Pigmented Shades From Classic Black & Brown Colors, To New Galactic Shades.", "Shop Now"],
    questions: []
  },
  {
    id: 'h5-mb-stix',
    category: 'Beauty',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=maybelline.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["MAYBELLINE NEW YORK", "Sculpting Stix 2-in-1 Eyeliner", "Open", "012 HAZY TAUPE", "014 MOCHA CONTOUR", "015 SMOOTH ESPRESSO", "016 BLACK BLUR", "Our Makeup Beauty Studio Can Help You Choose The Perfect Shade For You."],
    questions: [
      ['What name is printed next to shade 015?', 'SMOOTH ESPRESSO'],
      ['What printed product name includes “2-in-1”?', 'Sculpting Stix 2-in-1 Eyeliner'],
      ['What discount is printed?', null],
      ['What return period is printed?', null]
    ]
  },
  {
    id: 'h5-tb-official',
    category: 'Accessories',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=toryburch.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["Tory Burch® Official Site", "Complimentary standard shipping, returns and gift packaging from Tory Burch.", "Open"],
    questions: [
      ['What does the ad say is complimentary?', 'standard shipping, returns and gift packaging'],
      ['What word is printed on the call to action?', 'Open'],
      ['What minimum order value is printed?', null],
      ['What return window is printed?', null]
    ]
  },
  {
    id: 'h5-tb-miller',
    category: 'Fashion',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=toryburch.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["Tory Burch Women's Miller Pate…"],
    questions: []
  },
  {
    id: 'h5-tb-forgetme',
    category: 'Accessories',
    library: 'https://adstransparency.google.com/?region=US&format=IMAGE&domain=toryburch.com',
    capture: 'rendered adframe pixels (2x zoom screenshot), encoded like loadOfferImage',
    source: 'captured ad visual',
    text: ["Tory Burch Women's Forget Me…"],
    questions: []
  }
];
