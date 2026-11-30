# Nano ad-description QA results

38 real ads: 9 captured from live pages and the Ads Transparency Center, 29 from AdImageNet (labels in adimagenet/labels.json). Real Gemini Nano with the production prompt; scores are on Nano's raw output. For AdImageNet ads, the dataset's own text stands in for the frame text.

**All ads** (38 ads)

| Mode | Mean recall | All facts | Invented numbers | Wrong statements | Junk characters | Median time |
|---|---|---|---|---|---|---|
| Frame text + OCR | 96% | 35/38 | 1 | 1 | 0 | 3.0 s |
| OCR + Nano | 100% | 38/38 | 1 | 1 | 0 | 2.8 s |
| Frame text only | 99% | 37/38 | 1 | 1 | 0 | 2.8 s |
| Plain Nano (image only) | 96% | 35/38 | 1 | 0 | 0 | 2.7 s |

**Ads whose frame text is noisy** (8 ads)

| Mode | Mean recall | All facts | Invented numbers | Wrong statements | Junk characters | Median time |
|---|---|---|---|---|---|---|
| Frame text + OCR | 94% | 7/8 | 1 | 0 | 0 | 3.2 s |
| OCR + Nano | 100% | 8/8 | 0 | 0 | 0 | 2.8 s |
| Frame text only | 94% | 7/8 | 1 | 0 | 0 | 3.1 s |
| Plain Nano (image only) | 94% | 7/8 | 1 | 0 | 0 | 3.4 s |

**Ads with clean frame text** (30 ads)

| Mode | Mean recall | All facts | Invented numbers | Wrong statements | Junk characters | Median time |
|---|---|---|---|---|---|---|
| Frame text + OCR | 97% | 28/30 | 0 | 1 | 0 | 2.9 s |
| OCR + Nano | 100% | 30/30 | 1 | 1 | 0 | 2.8 s |
| Frame text only | 100% | 30/30 | 0 | 1 | 0 | 2.8 s |
| Plain Nano (image only) | 97% | 28/30 | 0 | 0 | 0 | 2.6 s |

## Per ad

### tide-demo (illustration + text, price)

- Frame text: Sponsored · Tide Audio / Quiet commutes for $49 / Tide Buds with active noise cancellation. Shop the $49 offer →
- OCR: Active noise cancellation / Sponsored.Tide Audio / Quiet co mmutes for $49 / Tide Buds with active noise cancellation. Shop the $49 offer →
- Frame text + OCR: "This ad advertises Tide Buds with active noise cancellation. The offer is for Tide Buds at $49. The picture shows two black earbuds, labeled 'Tide Buds' and featuring 'Active noise cancellation'." (4.3 s; wrong ['black'])
- OCR + Nano: "The ad advertises Tide Buds with active noise cancellation. It states that you can get them for $49, offering "Quiet commutes." The picture shows two black earbuds, with "Active noise cancellation" displayed beneath one of them, alongside the text "Tide Buds."" (2.8 s; wrong ['black'])
- Frame text only: "The ad advertises Tide Buds with active noise cancellation. The offer is $49 for the earbuds, advertised as a way to achieve quiet commutes. The picture shows two black earbuds, labeled "Tide Buds" and featuring text indicating "Active noise cancellation."" (2.9 s; wrong ['black'])
- Plain Nano (image only): "The ad advertises 'Tide Buds', which include active noise cancellation. The ad states that they offer 'Quiet commutes for $49' and provides an opportunity to 'Shop the $49 offer'. The picture shows two dark teal-colored earbuds, labeled as 'Tide Buds', with text indicating 'Active noise cancellation'." (4.0 s; ok)

### enterpro (HTML5 card (real))

- Frame text: Enter Pro: AI Website Builder / Create full-stack Apps, Websites and AI agents with Enter Pro / Enter Pro
- OCR: Enter Pro: Al / Website Builder / Create full-stack Apps, Websites and / Al agents with Enter Pro / 0 Enter Pro
- Frame text + OCR: "The ad advertises 'Enter Pro', an AI Website Builder. It states that Enter Pro allows users to create full-stack apps, websites, and AI agents. The picture shows a dark background with the text 'Enter Pro: AI Website Builder' and a blue right-pointing arrow, prompting users to click. The website for Enter Pro is enter.converge.ai." (5.5 s; ok)
- OCR + Nano: "The ad advertises "Enter Pro: AI Website Builder." It states that with Enter Pro, users can create full-stack apps, websites, and AI agents. The ad shows a dark background with the text "Enter Pro: AI Website Builder" prominently displayed, accompanied by a button with an arrow pointing right." (3.3 s; ok)
- Frame text only: "The ad advertises Enter Pro, an AI Website Builder.
The offer is to create full-stack apps, websites, and AI agents using Enter Pro.
The picture shows the text "Enter Pro: AI Website Builder" prominently displayed on a dark background, with a light blue arrow pointing to the right, inviting clicks." (3.0 s; ok)
- Plain Nano (image only): "The ad advertises 'Enter Pro: AI Website Builder,' a tool for creating full-stack apps, websites, and AI agents. It shows a blue arrow pointing to the right on a dark background, along with the text 'Enter Pro'." (2.5 s; ok)

### antigravity (responsive text card (real))

- Frame text: Download Google Antigravity / Agents from plan to launch. / Google Antigravity
- OCR: Download Google / Antigravity / Agents from plan to launch. > / : D Google Antigravity
- Frame text + OCR: "This ad advertises a downloadable app called 'Google Antigravity'. The ad states that 'Agents from plan to launch' and includes the website antigravity.google. The picture prominently displays the text 'Download Google Antigravity' with a blue button indicating a call to action, accompanied by a left playback icon and the app's name at the bottom." (3.3 s; ok)
- OCR + Nano: "The ad advertises a product called 'Google Antigravity' which states that agents are from plan to launch. The ad invites users to download it, promising an offer of 'Google Antigravity'. The picture shows a dark background with the text 'Download Google Antigravity' and 'Agents from plan to launch' along with a blue arrow pointing to the right." (3.3 s; ok)
- Frame text only: "This ad advertises 'Google Antigravity' for downloading. It states 'Agents from plan to launch' and directs users to the website antigravity.google. A blue circle with an arrow is depicted, which appears to be a call to action button to download the app." (2.8 s; ok)
- Plain Nano (image only): "The ad advertises a downloadable application called 'Google Antigravity'. It states 'Agents from plan to launch' within the description. The picture shows a dark blue rectangular ad with teal text reading 'Download Google Antigravity' and teal text reading 'Agents from plan to launch.' on a dark blue background. A rounded teal button pointing to the right is also present." (3.3 s; ok)

### startnow (vague ad, no product (real))

- Frame text: Start Now / Start Now / techblog.page
- OCR: Start Now / Start Now / D techblog.page
- Frame text + OCR: "This ad encourages users to "Start Now" on techblog.page. The ad features blue text "Start Now" with a right-pointing blue arrow button. The ad simply presents a button prompt without specifying any particular offer or product." (3.5 s; ok)
- OCR + Nano: "The ad advertises a website. It offers the option to "Start Now" with multiple opportunities to do so. The picture shows a rectangular button with the text "Start Now" in large blue letters, a smaller "Start Now" text below it, and a blue arrow pointing right within a blue square. The website URL is visible at the bottom: techblog.page." (3.4 s; ok)
- Frame text only: "The ad advertises something to begin immediately, with multiple "Start Now" calls to action.  The webpage where this ad is from is techblog.page. The picture shows a blue rectangular box with the text "Start Now" repeated, followed by a blue button with a right-pointing arrow. The top left of the image has playback controls (play/pause, volume)." (3.4 s; ok)
- Plain Nano (image only): "The ad advertises getting started with something. It asks the user to "Start Now". The ad contains a blue square button with a right-pointing arrow, suggesting the user should click it to proceed." (2.3 s; ok)

### bestbuy-speck (product listing image (Transparency))

- Frame text: -50% / Speck - SmartShell Case for Apple MacBook Neo 13" -...
- OCR: 50% / Speck - SmartShell Case for / Apple MacBook Neo 13" -...
- Frame text + OCR: "The ad advertises a Speck SmartShell Case for an Apple MacBook Neo 13". The case is in a pink color. The ad shows the front of the pink case featuring the Apple logo. The ad states the case is 50% off and is available at bestbuy.com." (4.0 s; ok)
- OCR + Nano: "The ad advertises a Speck SmartShell Case for an Apple MacBook Neo 13". The ad states that the case is 50% off. The picture shows a light pink MacBook Neo case with the Apple logo in the center." (2.5 s; ok)
- Frame text only: "The ad advertises the Speck SmartShell Case for an Apple MacBook Neo 13". It states a 50% discount on the product. The picture shows a pink MacBook Neo encased in a pink protective case with the Apple logo visible." (2.5 s; ok)
- Plain Nano (image only): "The ad advertises a Speck SmartShell Case for an Apple MacBook Neo 13 inch. The ad states that the case is on sale for 50% off. The picture shows a pink laptop case featuring the Apple logo in white on a pink surface." (2.6 s; ok)

### bestbuy-sennheiser (product listing image (Transparency))

- Frame text: -40% / Sennheiser - MOMENT...
- OCR: -40% / Sennheiser / MOMENT...
- Frame text + OCR: "The ad advertises Sennheiser MOMENTUM headphones, offering a 40% discount. The image shows a pair of black Sennheiser MOMENTUM headphones with a logo on the ear cup." (2.3 s; ok)
- OCR + Nano: "The ad advertises Sennheiser MOMENT... headphones from Best Buy. There is a 40% discount being offered. The picture shows a pair of black Sennheiser headphones with a fabric ear cuff style." (2.3 s; ok)
- Frame text only: "The ad advertises Sennheiser Momentum headphones. The ad states a 40% discount is being offered on the headphones. The picture shows a pair of Sennheiser Momentum headphones in black color." (2.2 s; ok)
- Plain Nano (image only): "The ad advertises Sennheiser Momentum headphones. The ad states that they are currently 40% off. The picture shows a pair of Sennheiser Momentum headphones in black." (2.1 s; ok)

### geico-quote (tall responsive with photo (Transparency))

- Frame text: GEICO / We Have A Quote For You / We're ready to provide you with outstanding service & help you find a great rate. / Open
- OCR: eco GEICO / We Have A / Quote For / You / We're ready to provide / you with outstanding / service & help you find a / great rate. / Brian Cory, Insuence Agem / Open
- Frame text + OCR: "This ad advertises GEICO with the message 'We Have A Quote For You'. The ad states that GEICO is ready to provide outstanding service and help find a great rate. The picture shows a woman driving a car with a smiling gecko beside her and a man in a blue shirt sitting on the other side of the screen, indicating a phone quote service." (3.2 s; ok)
- OCR + Nano: "The ad advertises GEICO and states they have a quote for the viewer. The picture shows a pleasant woman inside a car, seemingly being assisted remotely (indicated by the smaller images of a gecko and a man on a screen). The text emphasizes outstanding service and a great rate." (2.7 s; ok)
- Frame text only: "This ad advertises GEICO, a company offering insurance quotes. It states "We Have A Quote For You" and promises outstanding service and a good rate. The picture shows a woman smiling while driving, alongside a Gecko mascot and a man, Brian Cory, an insurance agent." (2.8 s; ok)
- Plain Nano (image only): "The ad advertises that GEICO offers a quote for insurance. The text states they are ready to provide outstanding service and help find a great rate. The picture shows a woman driving a car with a friendly insurance agent, Brian Cory, also pictured, speaking to the viewer. Beside her is a frog mascot." (2.9 s; ok)

### geico-banner (leaderboard with mascot (Transparency))

- Frame text: Real Agents. Real Savings. Real Local. / Craig Maitland Buffalo
- OCR: GEICO Real Agents. Real Savings. Real Local. / CralgMatlandBufalo
- Frame text + OCR: "The ad is for GEICO, highlighting real agents and savings. It mentions a local office in Buffalo, associated with Craig Maitland. The picture features a GEICO gecko character and the ad copy." (2.3 s; ok)
- OCR + Nano: "The ad advertises GEICO's Real Agents, Real Savings, and Real Local service. It features a picture of their Gecko mascot and includes contact information for Craig Maitland Buffalo. The ad text directs users to visit geico.com." (2.5 s; ok)
- Frame text only: "The ad advertises insurance services from GEICO. It states that they offer "Real Agents, Real Savings, Real Local". The picture shows a gecko mascot, a GEICO logo, and the name "Craig Maitland Buffalo"." (2.4 s; ok)
- Plain Nano (image only): "The ad advertises insurance services from GEICO's local office, emphasizing real agents, real savings, and a real local presence. The picture shows a green gecko wearing a jacket and standing comfortably. The ad includes contact information for Craig Maitland in Buffalo." (2.5 s; ok)

### doordash (tall recruitment ad with photo (Transparency))

- Frame text: DOORDASH / Earnings Deposited Daily / Demand is high in Buffalo. Earn money fast with the #1 food delivery app. / Sign Up
- OCR: DOORDASH / Earnings / Deposited / Daily / De mand is high in / Buffalo. Earn money fast / with the #1 food delivery / app. / EARN FAST / WITH / DOORDASH / Sign ∪p >
- Frame text + OCR: "DoorDash is advertising its food delivery app for quick earnings. The ad states that earnings are deposited daily due to high demand in Buffalo. The picture shows a person carrying a bag of food, standing near a car, with the DoorDash logo visible on a bright orange banner." (2.8 s; ok)
- OCR + Nano: "The ad promotes DoorDash and states that earnings have been deposited daily due to high demand in Buffalo.  It advertises earning money fast with the #1 food delivery app. The picture shows someone delivering food in a city environment with a DoorDash vehicle." (2.7 s; ok)
- Frame text only: "The ad advertises DoorDash as the #1 food delivery app, stating that earnings are deposited daily due to high demand in Buffalo. The ad shows a person delivering groceries in a car with a DoorDash bag, along with a rectangular graphic promoting earning fast with DoorDash." (2.9 s; ok)
- Plain Nano (image only): "The ad advertises earnings as deposited daily with DoorDash, highlighting high demand in Buffalo. It shows a person delivering a bag for DoorDash in a car. The ad offers users to "Earn fast with DoorDash" and has a "Sign Up" button at the bottom." (2.7 s; ok)

### ad00 (AdImageNet (728, 90))

- Frame text: Paradigm / Founder / SERIES / When Art Embraces / Science, Anything / is possible. / FIND MY DEALER
- OCR: Paradigm' When Art Embraces / Founder Science, Anything G X FIND MY DEALER / isPossible
- Frame text + OCR: "The ad advertises the Paradigm Founder Series speakers. It states that when art embraces science, anything is possible. The picture shows a sleek, brown speaker with six drivers arranged in a horizontal line." (2.4 s; ok)
- OCR + Nano: "The ad advertises the Paradigm Founder Series speakers. It states "When Art Embraces Science, Anything is Possible," hinting at innovation. The picture shows a wooden speaker with six drivers arranged horizontally across its face, complemented by a button labeled "FIND MY DEALER." The ad also contains the text "Paradigm Founder Series" and a contact option "FIND MY DEALER." and contains a tagline " (3.4 s; ok)
- Frame text only: "The ad advertises the 'Paradigm Founder SERIES', stating that 'When Art Embraces Science, Anything is possible.' It features a speaker system with six drivers housed in a dark brown wooden enclosure. A call to action is 'FIND MY DEALER' located in a blue button." (2.8 s; ok)
- Plain Nano (image only): "The ad advertises a Paradigm Founder Series speaker. The picture shows a speaker with six drivers in a brown wooden enclosure. A blue button with the text "FIND MY DEALER" is also displayed." (2.3 s; ok)

### ad01 (AdImageNet (970, 250), noisy frame text)

- Frame text: TOM / BRADY'S / CAREER / K / GREATNESS / CARTER / hardcover / book / SHOP NOW / USA TODAY / SPORTS / 12
- OCR: TO M CREATNESS / hardcover R / B R A D Y ' S book SHOPNOW / CAREER USATODAY / SPORTS
- Frame text + OCR: "The ad advertises a hardcover book titled 'Tom Brady's Career: Greatness'. It promotes the book with the call to action 'SHOP NOW' and mentions publication by USA Today Sports. The picture shows a hardcover book with the title 'GREATNESS' on the cover and a football player wearing jersey number 12 in action." (3.2 s; ok)
- OCR + Nano: "The ad advertises a hardcover book titled "Tom Brady's Career: To Greatness." It mentions that this book is available for purchase, with "SHOP NOW" as a call to action. The picture shows Tom Brady in his Patriots uniform holding a football, with another picture of Brady standing next to a USA Today Sports logo." (3.0 s; ok)
- Frame text only: "The ad advertises a hardcover book titled "Tom Brady's Career: Greatness," written by Carter. It features an image of Tom Brady in uniform, seemingly mid-throw. A "Shop Now" button encourages viewers to purchase the book." (2.5 s; ok)
- Plain Nano (image only): "The ad advertises a hardcover book titled "Tom Brady's Career." It states "SHOP NOW" and promotes the book as available through USA TODAY Sports. The picture shows a football player in a Patriots uniform, holding a football, with the book cover featuring a photo of Tom Brady and the title "Greatness." Another image shows the player from the back, wearing a helmet and holding a football helmet.
" (3.5 s; ok)

### ad02 (AdImageNet (300, 250))

- Frame text: SCOTT / Scott / Swimming Pools / www.scottpools.com
- OCR: SCOT / Swimming Pools / www.scottpools.com
- Frame text + OCR: "This ad advertises Scott Swimming Pools, with the website address www.scottpools.com. The image shows a serene landscape with a small pool nestled amongst rocks and plants, overlooking a lake and mountains. It prominently features the Scott brand name and logo." (2.6 s; ok)
- OCR + Nano: "The ad advertises Scott Swimming Pools, directing viewers to their website at www.scottpools.com. The picture shows a serene outdoor scene featuring a swimming pool surrounded by landscaping, including vegetation, rocks, and distant mountains." (2.4 s; ok)
- Frame text only: "This ad advertises Scott Swimming Pools. The offer is not stated in the ad. The picture shows a natural pond or small lake surrounded by greenery and distant mountains, implying a residential setting with a pool or similar water feature." (2.4 s; ok)
- Plain Nano (image only): "The ad advertises Scott Swimming Pools. It features a picturesque view of a swimming pool surrounded by landscaping and mountains. The company website, www.scottpools.com, is displayed at the bottom." (2.2 s; ok)

### ad03 (AdImageNet (320, 50), noisy frame text)

- Frame text: Look Who's Back!!! / 3 Fan Favorites are Back in Stock. / A / Pemin / NE / Pomic / Fote / SHOP NOW
- OCR: Look Who's Back!!! sHOr kovw / 3 Fan Favorites are Back In Stock. Agniy
- Frame text + OCR: "The ad advertises that three fan-favorite products from Premier Protein are back in stock. The picture shows three bottles of Premier Protein shakes in yellow, brown, and red, alongside images of banana slices, cookies, and a bowl of oatmeal. The ad includes text encouraging viewers to "SHOP NOW."" (3.0 s; ok)
- OCR + Nano: "This ad advertises Premier Protein shakes, specifically highlighting that three fan favorites are back in stock. The picture shows three different flavors of Premier Protein shakes displayed horizontally, alongside donut and banana slices. The ad encourages users to 'SHOP NOW'" (2.5 s; ok)
- Frame text only: "The ad advertises that three fan favorite protein shakes are back in stock. The ad mentions Pemin, NE, Pomic, and Fote as the back-in-stock items. The picture shows three bottles of Premier Protein shakes in yellow, brown, and red, with mixed ingredients around them." (2.8 s; ok)
- Plain Nano (image only): "The ad advertises Premier Protein shakes, announcing the return of 3 fan favorites. The picture shows three bottles of Premier Protein shakes in yellow, brown, and red, along with some banana and cookie crumbs as decorative elements. There is a 'SHOP NOW' button in the ad." (2.8 s; missed ['back in stock'])

### ad04 (AdImageNet (300, 600))

- Frame text: OVERBEACH / SHOE / RETRO STYLE, / MODERN COMBATANT / CLICK FOR DETAILS / CHIE / VERMACY / VIKTOS
- OCR: OVERBEACH / SHOE / RETRO STYLE, / MODERN COMBATANT / CLICK FOR DETAILS / VIKTES
- Frame text + OCR: "The ad advertises a VIKTUS Overbeach shoe with a retro style and modern combatant features. It highlights the shoe's khaki color and laces. The ad encourages users to click for details." (2.4 s; ok)
- OCR + Nano: "The ad advertises OVERBEACH SHOES by VIKTUS. They describe the shoes as RETRO STYLE, MODERN COMBATANT. The picture shows a tan-colored boot with laces and detailing, likely a boot model from VIKTUS company." (2.6 s; ok)
- Frame text only: "The ad advertises the Overbeach shoe from Viktos, featuring a retro style with a modern combatant design. A picture shows the shoe as a high-top boot with laces, a textured sole, and a beige color. It encourages viewers to click for more details." (2.7 s; ok)
- Plain Nano (image only): "The ad advertises an Overbeach shoe. The offer is not stated in the ad. The picture shows a tan-colored hiking boot with laces, a textured sole, and a black inner sole, branded with "VIKTUS". The shoe has a high-top design with a rounded toe and a visible ankle strap with a buckle." (3.0 s; ok)

### ad05 (AdImageNet (336, 280))

- Frame text: NEW WAREHOUSE SPACE ALONG 1-95 / TWO PARKS IN QUANTICO & STAFFORD / LENENI / M / merritt
- OCR: NEW WAREHOUSE SPACE ALONG I-95 / TWO PARKS IN QUANTICO & STAFFORD / merritt
- Frame text + OCR: "The ad advertises new warehouse space located along I-95 in Quantico and Stafford. It shows a large, modern warehouse complex with multiple bays and ample parking, surrounded by green space and trees. The ad features branding from Merritt." (2.6 s; ok)
- OCR + Nano: "The ad advertises new warehouse space located along I-95, with locations in Quantico and Stafford. The ad states that there are two parks available. The picture shows a large warehouse complex with parking lots adjacent to green spaces and wooded areas." (2.5 s; ok)
- Frame text only: "The ad advertises new warehouse space located along I-95 in Quantico and Stafford. Merritt is offering this space. The picture shows a large, modern warehouse with ample parking spaces, surrounded by greenery." (2.4 s; ok)
- Plain Nano (image only): "The ad advertises new warehouse space located along I-95 in Quantico and Stafford. The picture shows two large warehouse buildings with ample parking spaces surrounded by greenery. The watermark includes the Marken logo." (2.3 s; ok)

### ad06 (AdImageNet (160, 600))

- Frame text: CELEBRATING / IRISH DESIGN / C / SOLVAR / IRISH JEWELLERY SINCE 1941
- OCR: CELEBRATING / IRISHDESIGN / SOLVAR
- Frame text + OCR: "The ad celebrates Irish design and features Solvar Irish Jewellery since 1941. It showcases a gold necklace with a pendant shaped like a horseshoe containing a green gemstone surrounded by diamonds. The pendant is attached to a gold chain. The ad's background is a deep green color." (2.9 s; ok)
- OCR + Nano: "The ad celebrates Irish design by Solvar Irish Jewellery. The image shows a gold pendant necklace featuring a large emerald surrounded by diamonds, suspended from a gold chain within a circular gold frame. The ad states "Celebrating Irish Design" and includes the Solvar logo indicating Irish jewellery since 1941." (2.8 s; ok)
- Frame text only: "The ad celebrates Irish design by showcasing Solvar's Irish jewellery since 1941. The picture features a gold necklace with an Irish harp pendant encrusted with diamonds. The ad also highlights 'Solvar' as the brand and 'Irish Jewellery Since 1941'." (2.8 s; ok)
- Plain Nano (image only): "The ad advertises Solvar Irish Jewellery. It shows a gold necklace with a large emerald pendant and diamond accents. The necklace is suspended from a gold chain." (2.0 s; ok)

### ad07 (AdImageNet (970, 90))

- Frame text: sleep deeper. / shop for deeper Tempur-Pedic® sleep / at Ashley. / ASHLEY | / TEMPUR-PEDIC / shop now
- OCR: sleep deeper. / △ ASHLEY 7 / shop for deeper Tempur-Pedic°sleep TEMPUR-PEDIC / shopnOwW / atAshley
- Frame text + OCR: "The ad advertises Tempur-Pedic® sleep products available at Ashley Furniture. It encourages shoppers to 'shop for deeper Tempur-Pedic® sleep at Ashley.' The picture shows a couple sleeping comfortably in a bed with a Tempur-Pedic mattress, surrounded by plush bedding and lamps." (2.9 s; ok)
- OCR + Nano: "The ad advertises deeper Tempur-Pedic sleep. It states to shop for deeper Tempur-Pedic sleep at Ashley. The picture shows a couple sleeping comfortably in a bed with fluffy bedding and bedside lamps in a bedroom setting. The ad also includes the name "Ashley"." (2.8 s; ok)
- Frame text only: "This ad advertises Tempur-Pedic® mattresses available at Ashley. It encourages shoppers to 'sleep deeper' and 'shop now'. The picture shows a couple sleeping comfortably on a bed covered with pillows and a furry blanket in a bedroom with lamps on either side." (2.7 s; ok)
- Plain Nano (image only): "The ad advertises shoppers could shop for deeper Tempur-Pedic® sleep at Ashley. The picture shows a couple sleeping peacefully in a bed with a plush blanket, accompanied by bedside lamps. There is an orange button that says "shop now". The Ashley Furniture and Tempur-Pedic brands' logos are also displayed." (3.0 s; ok)

### ad08 (AdImageNet (728, 90), noisy frame text)

- Frame text: RAISING / FAMILIES / the / JESUS / WAY / MAY / Raise Godly Kids Today to Transform Tomorrow / SHOP NOW
- OCR: sr Raise Godly Kids Today to Transform Tomorrow / SHOPNOW
- Frame text + OCR: "The ad advertises a book titled 'Raising Families the Jesus Way' aimed at raising godly kids. The ad states there is an offer to 'Transform Tomorrow'. The picture shows the book 'Raising Families the Jesus Way' with the text 'SHOP NOW' next to it, and the word 'MAY' is next to 'RAISING'." (3.1 s; ok)
- OCR + Nano: "The ad advertises a book titled "Raising Godly Kids Today to Transform Tomorrow." It encourages users to buy the book with a "SHOP NOW" button displayed. The image shows the book open, with text visible on its cover." (2.4 s; ok)
- Frame text only: "The ad advertises the book "Raise Godly Kids Today to Transform Tomorrow." The offer is to "SHOP NOW." The picture shows a book titled "Raise Families the Jesus Way" with a "SHOP NOW" button below it." (2.5 s; ok)
- Plain Nano (image only): "The ad advertises a book titled "Raising Godly Kids Today to Transform Tomorrow." It has a "SHOP NOW" button, suggesting a purchase. The picture shows the book cover, which features the title and the words "RAISING FAMILIES the JESUS WAY." A checkmark icon is also present." (2.8 s; ok)

### ad09 (AdImageNet (970, 250))

- Frame text: LEGO / 100% Art / +100% re-usable / Arts & Crafts / with a bit extra / LEARN MORE / Ⓒ2023 The LEGO Group.
- OCR: Arts & Crafts / 100 % Art with a bit extra / +10O% re-USable LEARN MORE / 62023 The LEGo Group.
- Frame text + OCR: "The ad advertises LEGO products categorized under Arts & Crafts. It highlights that these products are 100% Art and 100% re-usable with a bit extra. The picture shows LEGO bricks attached to a paintbrush." (2.7 s; ok)
- OCR + Nano: "The ad advertises arts and crafts using LEGO bricks, promising 100% re-usability with an additional 100%. The picture shows a LEGO brick painted purple with a paintbrush. A button reads 'LEARN MORE'." (2.6 s; ok)
- Frame text only: "The ad advertises LEGO as 100% Art, promising it is 100% reusable and suitable for Arts & Crafts. The picture shows a LEGO brick with paint on it, attached to the tip of a paintbrush. The ad also encourages viewers to learn more with a button and includes a LEGO logo and copyright information." (3.1 s; ok)
- Plain Nano (image only): "The ad advertises LEGO bricks as part of the "Arts & Crafts" category, emphasizing that they are "100% Art + 100% reusable." The picture shows a LEGO brick with a paintbrush dipped in purple paint, implying the ability to use LEGO bricks for creative expression. The ad includes the "LEGO" logo, a call to action to "LEARN MORE," and a copyright notice." (3.6 s; ok)

### ad10 (AdImageNet (300, 250))

- Frame text: E-books / THEOLOGICAL WORKS / FROM OUR LIBRARY / TO YOURS... / RICHARD SIBBES / THOMAS GOODWIN / FRANCES HAVERGAL / JOHN FLAVEL / ...AND MORE
- OCR: E-books / THEOLOGICAL WORKS / FROM OUR LIBRARY / TO YOURS... / RICHARD SIBBES / THOMAS GOODWIN / FRANCES HAVERGAL / JOHN FLAVEL / ..AND MORE
- Frame text + OCR: "The ad advertises ebooks of theological works available from a library. It highlights specific authors such as Richard Sibbes, Thomas Goodwin, Frances Havergal, and John Flavel. The ad states that these ebooks can be accessed remotely, with the general invitation to obtain the works. The image depicts an ebook icon with a book and a computer screen." (3.2 s; ok)
- OCR + Nano: "The ad advertises e-books of theological works sourced from a library. The ad states that these works are available to the customer electronically, referencing authors like Richard Sibbes, Thomas Goodwin, Frances Havergal, and John Flavel, with more available. The picture displays an e-book icon above the text detailing the availability of these theological e-books from the library." (3.2 s; ok)
- Frame text only: "The ad advertises e-books featuring theological works from an online library. It offers theological texts by Richard Sibbes, Thomas Goodwin, Frances Havergal, and John Flavel, with more authors available. The picture shows an open book with the text "E-books" next to it, surrounded by the title "THEOLOGICAL WORKS FROM OUR LIBRARY TO YOURS...", and a list of authors." (3.4 s; ok)
- Plain Nano (image only): "The ad advertises "E-books" and promotes "THEOLOGICAL WORKS FROM OUR LIBRARY TO YOURS..." featuring Richard Sibbes, Thomas Goodwin, Frances Havergal, John Flavel, and "...AND MORE." The picture shows a tablet displaying an ebook icon, surrounded by text listing authors and the words "E-books." There is no specific offer stated in the image." (3.3 s; ok)

### ad11 (AdImageNet (320, 50))

- Frame text: S / PUBLISHER FIRST / Full Ad Management / Insticator / CONTACT US
- OCR: PUBLISHER FIRST Insticator / MMttill / Full Ad Management coNTACT US
- Frame text + OCR: "The ad advertises 'Full Ad Management' offered by a company called 'Insticator,' which is identified as 'PUBLISHER FIRST.' It seems to offer some sort of analytics or tracking, as the image shows charts. The ad encourages users to 'CONTACT US'." (2.7 s; ok)
- OCR + Nano: "The ad advertises 'Insticator' for 'Publisher First Full Ad Management'. The image shows a chart with multiple bars, suggesting data analysis or reporting related to advertising performance. There is an option to 'CONTACT US'." (2.3 s; ok)
- Frame text only: "The ad advertises 'Publisher First' with 'Full Ad Management'. It features a chart showing data, possibly related to advertising performance.  There is a button that says 'CONTACT US' adjacent to the word 'Insticator'." (2.4 s; ok)
- Plain Nano (image only): "The ad advertises 'Full Ad Management' from Insticator, stating 'PUBLISHER FIRST'. The picture shows a graph with several colored bars, suggesting data analysis or performance tracking related to advertising campaigns." (2.3 s; ok)

### ad13 (AdImageNet (336, 280))

- Frame text: PUT IT TO / THE TEST / FREE DEMO > / CECIL'S / Tractors & Truck Roun
- OCR: PUTITT / THETEST / CECIL'S
- Frame text + OCR: "The ad advertises Cecil's Tractors & Truck Repair, offering a free demo of their equipment. The picture shows a person operating a red tractor with a mower attachment in a field filled with greenery. The ad encourages users to "Put it to the test" with a "Free Demo". The image is part of a larger advertisement with a banner featuring a red stripe and text in white." (3.8 s; ok)
- OCR + Nano: "The ad advertises a demonstration of Cecil's Tractors & Truck Repair equipment. The offer is a "FREE DEMO". The picture shows a worker piloting a red and white mower attached to a small tractor, mowing overgrown vegetation in a field, with the Cecil's logo prominently displayed." (2.9 s; ok)
- Frame text only: "The ad advertises Cecil's Tractors & Truck Repair and encourages viewers to 'put it to the test' with a 'Free Demo'. The picture shows a person operating a red tractor with a mower attached, working in a green field of grass and weeds. The ad prominently displays a 'Free Demo' button. The image depicts the tractor in action." (3.2 s; ok)
- Plain Nano (image only): "The ad advertises a tractor with a mower attachment, featuring a man operating it. The ad states "PUT IT TO THE TEST" and offers a "FREE DEMO". The picture shows the tractor moving through vegetation, with ferns and greenery in the background." (2.6 s; missed ['cecil'])

### ad14 (AdImageNet (160, 600), noisy frame text)

- Frame text: Don't / just / know. / Be in / the / know. / STAY / IN THE / KNOW ► / Powered by GlobalSpec / Electronics 360
- OCR: Don't / just / know. / Bein / the / know. / STAY / IN THE / KNOW / Electronics 360
- Frame text + OCR: "The ad advertises staying informed about electronics. It states 'Stay in the know' and implies a unique perspective. The picture shows a blue background with a repeating pattern of interconnected circuit board lines and a yellow rectangular button with the words 'Stay in the know' and a play button." (2.8 s; missed ['electronics 360'])
- OCR + Nano: "The ad advertises Electronics 360. It states 'Don't just know. Be in the know.' and encourages viewers to 'STAY IN THE KNOW'. The picture shows a blue background with circuit board patterns and a rectangular button that says 'STAY IN THE KNOW'." (2.8 s; ok)
- Frame text only: "The ad advertises staying informed about electronics. It suggests users "Don't just know. Be in the know." and provides a button titled "STAY IN THE KNOW" with a right-pointing arrow, implying a link to further information. The picture shows a blue background with a circuit board pattern." (2.9 s; missed ['electronics 360'])
- Plain Nano (image only): "The ad encourages the viewer to "Be in the know." The image shows a blue background with a circuit board pattern, a white text block reading "Don't just know. Be in the know." in a bold font, and a green block with the text "STAY IN THE KNOW" in a yellow box, featuring a play button. At the bottom, it mentions "Electronics 360" and "Powered by GlobalSpec. A smaller button indicates "STAY IN THE KΝ" (4.0 s; ok)

### ad15 (AdImageNet (970, 90))

- Frame text: +30% higher protein expression / TriLink / BIOTECHNOLOGIES / part of Maravai LifeSciences
- OCR: +30 % higher protein expression TriLink / CaJ nn B1oTEC HNo10GIEs part of Maravai LifeSciences
- Frame text + OCR: "The ad advertises a product with +30% higher protein expression. It is developed by TriLink Biotechnologies, which is part of Maravai LifeSciences. The picture shows a zoomed-in view of a DNA helix surrounded by a hexagonal shape." (2.7 s; ok)
- OCR + Nano: "The ad advertises a product from TriLink Biotechnology, which is part of Maravai LifeSciences. It states that this product has +30% higher protein expression from a CaJ nn B1oTEC HNo10GIEs part. The picture shows a DNA helix partially enclosed within a hexagonal frame, with the TriLink logo prominently displayed in the top right corner. The blue background features a blurred image of DNA strands." (3.6 s; invented ['1', '10'])
- Frame text only: "The ad advertises a product from TriLink Biologics. It states that the product offers a +30% higher protein expression. The picture shows a DNA strand and the TriLink Biologics logo with the tagline 'part of Maravai LifeSciences'." (2.6 s; ok)
- Plain Nano (image only): "The ad advertises increased protein expression. It states that there is a +30% increase in protein expression. The image shows a DNA strand highlighted within a hexagonal frame, and the logo of TriLink Biotechnologies is visible." (2.5 s; ok)

### ad16 (AdImageNet (728, 90))

- Frame text: RECORD EAGLE / FISHING PHOTO CONTEST / PRESENTED BY / JAY'S / SPORTING GOODS / CLICK HERE TO SUBMIT / YOUR PHOTO / FOR YOUR CHANCE TO WIN / A $100 GIFT CARD FROM / JAY'S OR DOWNTOWN TC / GIFT CARDS!
- OCR: FISHING PHOTO CONTEST CLICK HERE TO SUBMIT / YOURPHOTO / W PRESENTEDBY / RECORDEAGLE JAY'S FORYOURCHANCETOWIN A $1OO GIFT CARD FROM / JAY'SORDOWNTOWNTC / SPORTING6OOOS CIFTCARDS!
- Frame text + OCR: "This ad advertises a fishing photo contest presented by Jay's Sporting Goods. Users are invited to submit their photos for a chance to win a $100 gift card from Jay's or Downtown TC Gift Cards. The ad shows a silhouette of a person fishing at sunset beside a lake, alongside the logos of Record Eagle and Jay's Sporting Goods." (3.4 s; ok)
- OCR + Nano: "The ad advertises a fishing photo contest hosted by Jay's Sporting Goods.  Participants can submit photos for a chance to win a $100 gift card either from Jay's or Downtown TC. The picture shows a silhouette of a person fishing at sunset on a lake, with the Jay's Sporting Goods logo prominently displayed." (3.0 s; ok)
- Frame text only: "The ad announces a fishing photo contest presented by Jay's Sporting Goods.  It states that a $100 gift card is up for grabs from either Jay's or Downtown TC. The picture shows a person fishing at sunrise in a lake or river.
" (2.7 s; ok)
- Plain Nano (image only): "This ad advertises a "Fishing Photo Contest" presented by Jay's Sporting Goods. It shows a silhouette of a person fishing at sunset by a body of water. The ad offers a chance to win a $100 gift card from Jay's or downtown TC gift cards by submitting a photo. The ad includes a button to "Click Here to Submit Your Photo."" (3.2 s; ok)

### ad17 (AdImageNet (970, 250))

- Frame text: The Rugby Union World / Cup is about to kick off! / A Blazelift / Get your business ahead with / our sports audience targeting. / TALK TO US TODAY / O
- OCR: Blazelift / The Rugby Union World Get your business ahead with / our sports audience targeting. / Cup is about to kick off! / TALKTOUSTODAY
- Frame text + OCR: "The ad advertises targeting sports audiences during the Rugby Union World Cup, which is about to begin. It offers businesses a way to get ahead using this targeting. The picture shows an oval ball." (2.3 s; missed ['blazelift'])
- OCR + Nano: "The ad advertises a sports audience targeting service, highlighting the Rugby Union World Cup's upcoming start. It mentions "Blazelift" and encourages viewers to "TALK TO US TODAY." The picture shows an oval-shaped rugby ball." (2.5 s; ok)
- Frame text only: "The ad advertises sports audience targeting services from Blazelift. It states that The Rugby Union World Cup is about to kick off. The ad includes a blue button with the text "TALK TO US TODAY" and features a rugby ball illustration." (2.6 s; ok)
- Plain Nano (image only): "The ad advertises that The Rugby Union World Cup is about to kick off. It offers sports audience targeting. The picture shows an oval rugby ball." (2.0 s; missed ['blazelift'])

### ad18 (AdImageNet (300, 250))

- Frame text: Autodesk is putting / the Flex in flexibility. / Pay-as-you-go product access / Learn more / AUTODESK
- OCR: Autodesk is putting / the Flex in flexibility. / Pay-as-you-go product access / Learm more / AAUTODESK
- Frame text + OCR: "The ad advertises Autodesk's Flex product, highlighting its flexible, pay-as-you-go model for product access. The image shows a person working on a laptop at a desk with various office supplies and a workspace setup. The ad uses the tagline "Autodesk is putting the Flex in flexibility." and includes a "Learn more" button." (3.1 s; ok)
- OCR + Nano: "The ad advertises Autodesk's Flex product, which offers a pay-as-you-go access model. It features a picture of a person working on a laptop at a desk with various office supplies and a headset. Autodesk is emphasizing flexibility with this product." (2.6 s; ok)
- Frame text only: "The ad advertises Autodesk, highlighting its flex-based product access where users pay only for what they need. The picture shows someone using a laptop and a tablet at a desk, surrounded by various office supplies. The offer is pay-as-you-go product access, and the ad directs users to "Learn more."" (3.0 s; ok)
- Plain Nano (image only): "The ad advertises Autodesk's flexibility with a "Pay-as-you-go product access" model. It shows a person working on a laptop surrounded by office supplies on a desk. A button labeled "Learn more" encourages the viewer to investigate further." (2.6 s; ok)

### ad19 (AdImageNet (320, 50), noisy frame text)

- Frame text: Wave / 2022 / EARLY BIRD PRICING Aprill 18-22, 2022 | Austin, TX / ENDS DECEMBER 17 / eso / SAVE NOW / M
- OCR: 22 EARLY BIRD PRICING AprII 18-22, 20221Austin, TX / ENDS DECEMBER 17 SAVE NOW eS O
- Frame text + OCR: "The ad advertises the Wave 2022 event, held in Austin, TX from April 18-22, 2022. It states that early bird pricing is available until December 17th. The ad also shows 'eso' as a sponsor and includes a 'Save Now' button." (3.1 s; ok)
- OCR + Nano: "The ad advertises an early bird pricing for 'Wave 2022' in Austin, TX, from April 18-22, 2022. The offer ends December 17th, prompting users to 'SAVE NOW'. The ad displays the logo for 'eso'." (3.0 s; ok)
- Frame text only: "This ad advertises "Wave 2022," an event in Austin, TX from April 18-22, 2022. It is offering early bird pricing from April 18-22, 2022, and the opportunity to save now until December 17, 2022. The logo for "eso" is displayed." (3.4 s; ok)
- Plain Nano (image only): "The ad advertises 'Wave 2022', an event taking place from April 18-22, 2022, in Austin, TX. It states that early bird pricing ends on December 17th. The picture shows the text "Wave 2022", "EARLY BIRD PRICING ENDS DECEMBER 17", "April 18-22, 2022 | Austin, TX", "SAVE NOW", and the ESO logo." (4.0 s; ok)

### ad20 (AdImageNet (300, 600))

- Frame text: chrome OS / Reach new speeds / of productivity. / High-performance devices / that boot up fast and don't / slow down over time / Learn more
- OCR: chrome OS / Reach new speeds / of productivity. / High-performance devices / that boot up fast and don't / slow down over time / Learnmore
- Frame text + OCR: "This ad advertises Chrome OS devices. It states that the devices offer high-performance, faster boot-up times, and improved productivity. The picture shows a person wearing headphones and using a laptop, with a checkmark overlaid on the screen as a visual representation of success or efficiency." (2.8 s; ok)
- OCR + Nano: "The ad advertises Chrome OS and highlights its ability to help users reach new speeds of productivity. It showcases high-performance devices that boot up quickly and maintain performance over time. The picture shows a man with headphones working on a laptop, with a checkmark indicating efficiency or success. The ad directs users to 'Learn more' for further information." (3.1 s; ok)
- Frame text only: "The ad advertises Chrome OS and highlights the promise of reaching new speeds of productivity with high-performance devices. It shows a person wearing headphones and working on a laptop with a checkmark icon in the background, suggesting efficiency and successful workflow. The ad encourages users to learn more about the featured Chrome OS devices." (2.9 s; ok)
- Plain Nano (image only): "The ad advertises Chrome OS, claiming to help users achieve new speeds of productivity. The picture shows a man wearing headphones and using a laptop with a checkmark appearing on a white circle next to it, symbolizing verification or success. The ad encourages users to "Learn more."" (2.7 s; ok)

### ad21 (AdImageNet (336, 280))

- Frame text: READY TO / USE SOUND / EFFECTS / URBAN / SOUNDS / HUMAN / SOUNDS / FREE / ITEMS / INDUSTRIAL / SOUNDS / AND MORE / GAME / SOUNDS / NATURE / SOUNDS / envatoelements / START NOW
- OCR: READY TO / FREE GAME / USE SOUND / ITEMS SOUNDS / EFFECTS / URBAN INDUSTRIAL NATURE / SOUNDS SOUNDS SOUNDS / envatoelements / HUMAN / AND MORE / SOUNDS STARTNOWW
- Frame text + OCR: "This ad advertises free sound effects categorized into Urban, Industrial, Nature, Human, Game, and more. It states that users can find free items and start using them right away. The picture shows a collage of different sound effect categories, including keyboards, game controllers, urban skylines, industrial scenes, and a bird." (3.1 s; missed ['envato'])
- OCR + Nano: "The ad advertises a free game with urban, industrial, nature, and human sounds effects, amongst others. It also mentions 'envatoelements' and encourages users to 'start now'. The picture shows nine small squares, each displaying a different category of sound effects (urban, industrial, nature, human, and 'and more'), along with a keyboard image, a game sounds image, and a bird image. A 'Start Now'" (3.7 s; ok)
- Frame text only: "The ad advertises free sound effects, including urban, industrial, human, nature, game, and more sounds. The images show thumbnails of different sound categories (urban sounds, free items, game sounds, industrial sounds, nature sounds, human sounds, and and more) and a button to "Start Now." The ad is for Envato Elements." (3.1 s; ok)
- Plain Nano (image only): "The ad advertises sound effects. It states that there are "free items" available. The picture shows a keyboard, a game controller, and images labeled "urban sounds", "industrial sounds", "nature sounds", "human sounds", and "and more" along with an Envato Elements logo.
" (2.8 s; ok)

### ad22 (AdImageNet (160, 600), noisy frame text)

- Frame text: fubo™ / Watch live / TV & sports / without cable / abc OCBS / FOX / NBC / ESPN FS1 / FOXMSNBC / NEWS / HGTV амс / 100+ Live / Channels / Learn more / Monthly subscription required. / Plans start at $64.99/mo.
- OCR: fubo~ / Watch live / TV & sports / without cable / abc OCBS / FOX / NBC / MSNBC / 100+ Live / Channels / Lean more / Monthly subscription required. / Plans start at $64.99/ mo.
- Frame text + OCR: "This ad advertises fuboTV, a service for watching live TV and sports without cable. The ad shows logos of various channels available, including ABC, CBS, FOX, NBC, ESPN, FS1, Fox News MSNBC, HGTV, AMC, and many more.  The ad states that there are 100+ live channels and offers plans starting at $64.99 per month; a monthly subscription is required." (3.7 s; ok)
- OCR + Nano: "The ad promotes fuboTV, a service allowing viewers to watch live TV and sports without cable. The image displays logos of various networks including ABC, CBS, FOX, NBC, MSNBC, ESPN, FS1, Fox News, HGTV, AMC, and hundreds more. Plans start at $64.99 per month." (3.0 s; ok)
- Frame text only: "The ad advertises fuboTV, which allows viewers to watch live TV and sports without cable. The picture displays logos of numerous channels, including ABC, CBS, FOX, NBC, ESPN FS1, MSNBC, HGTV, AMC, FOX News MSNBC, and more, suggesting a wide range of programming is available. The ad highlights that there are 100+ live channels and offers subscription plans starting at $64.99 per month with a call-l" (3.8 s; ok)
- Plain Nano (image only): "The ad advertises fuboTV, a service for watching live TV and sports without cable. It highlights that the service offers 100+ live channels, including channels like ABC, CBS, FOX, NBC, ESPN, FS1, Fox News, MSNBC, HGTV, and AMC. A call to action encourages viewers to 'Learn more'." (3.1 s; ok)

### ad23 (AdImageNet (970, 90))

- Frame text: pick / of the / litter / Find your perfect match >
- OCR: pick litter Find your perfect match>
- Frame text + OCR: "The ad advertises a "pick of the litter." It states "Find your perfect match." The picture shows two dog cards, each with a photo of a dog. There are also heart icons on the cards and a location pin icon related to finding a match." (2.6 s; ok)
- OCR + Nano: "The ad advertises finding a match. It states 'pick litter' followed by 'Find your perfect match >'. The picture shows two dog portraits, each with a heart icon on either side, suggesting a connection or pairing." (2.4 s; ok)
- Frame text only: "The ad advertises a "pick of the litter." It states "Find your perfect match." The picture shows two cards, each displaying a picture of a puppy with their respective names, accompanied by heart icons and a "Find your perfect match >" link below them." (2.6 s; ok)
- Plain Nano (image only): "The ad advertises a 'pick of the litter' service. It shows two pictures of puppies, one a Golden Retriever puppy and the other a gray puppy, labeled with their names. The ad reads 'Find your perfect match'." (2.4 s; ok)

### ad24 (AdImageNet (728, 90))

- Frame text: Every Kid. Healthy Food. / Every Day. / LEARN MORE / NO KID / HUNGRY
- OCR: Every Kid. Healthy FOOd. XNNgR / Every Day. YLEARN MORE
- Frame text + OCR: "The ad advertises healthy food for every child every day. The offer states 'NO KID HUNGRY'. The picture shows children sitting at a table, wearing colorful shirts, looking at their food. A rectangular button with the text "LEARN MORE" is positioned to the right of the text "Every Kid. Healthy Food. Every Day.". The logo "NO KID HUNGRY" is also displayed on the right." (3.6 s; ok)
- OCR + Nano: "The ad promotes healthy food for every child every day. It states "Every Kid. Healthy Food. Every Day."  A button reads "LEARN MORE" and the ad displays a picture of children eating at a table, alongside the text "NO KID HUNGRY". The text XNNgR might be a typo and intended to be LEARN MORE." (3.1 s; ok)
- Frame text only: "The ad advertises providing healthy food for every child every day. The picture shows several children sitting at a table, looking at their meals. The ad encourages viewers to learn more about their mission, indicated by the 'LEARN MORE' button and the 'NO KID HUNGRY' logo." (2.8 s; ok)
- Plain Nano (image only): "The ad advertises healthy food for kids every day. A button labeled 'LEARN MORE' is present. The picture shows children sitting at a table eating lunch together." (2.1 s; ok)

### ad25 (AdImageNet (970, 250), noisy frame text)

- Frame text: WAKE UP TIME / DAILY MEALS / HOURS OF SLEEP / AGE / Why you're not losing weight / 6 AM / 1 / 18-25 / 2 / 7 AM / 26-35 / 3 / 8 AM / 4+ / 8 / 36-55 56+ / AGE / DAILY WATER INTAKE / YOUR BMI / FASTING SCHEDULE / 18-25 / 40+ / 16:8 / 26-35 36-55 / + / 30+ 25-30 / 12:12 / 14:10 / 56+ / + / 20-25 / 19:5
- OCR: Why you're not losing weight / WAKEUP TIME 6AM 7AM 8AM AGE 18-25 26-35 36-55 56+ / DAILYMEALS 1 2 3 4⁺ DAILYWATER INTAKE U + + + / HOURSOFSLEEP 1 0 8 YOURBMI 40+ 30+ 25-30 20-25 / AGE 18-25 26-35 36-55 56+ FASTING SCHEDULE 16:8 12:12 14:10 19:5
- Frame text + OCR: "The ad advertises a way to understand why you aren't losing weight based on your individual factors. The picture shows a visual chart with different boxes related to age, wake-up time, daily meals, hours of sleep, daily water intake, BMI, and fasting schedule, categorized into different age groups." (3.4 s; ok)
- OCR + Nano: "The ad explains potential reasons why someone might not be losing weight. It breaks down factors like wake-up time, daily meals, hours of sleep, daily water intake, BMI, age, and fasting schedule, grouped into age brackets. There are also example schedules listed by age group." (2.8 s; ok)
- Frame text only: "The ad is for a weight-loss program titled 'Why you're not losing weight'. It provides sections addressing 'Wake Up Time', 'Daily Meals', 'Hours of Sleep', 'Age', 'Daily Water Intake', 'Your BMI', and 'Fasting Schedule', tailored to different age groups. The image shows visual representations for how many meals are consumed daily, hours of sleep, and the fasting schedule, along with different BMI/" (3.8 s; ok)
- Plain Nano (image only): "This ad discusses reasons why someone might not be losing weight, categorizing factors like wake-up time, daily meals, hours of sleep, age, daily water intake, BMI, and fasting schedule. It presents different ranges for each factor corresponding to various age groups (18-25, 26-35, 36-55, 56+) and BMI categories (40+, 30+, 25-30, 20-25). The ad visually displays these factors with different icons," (4.2 s; ok)

### ad26 (AdImageNet (300, 250), noisy frame text)

- Frame text: Nationwide / Mengage Baskets loc / TOP / WORK / BACS / 2002 / Reap greater / rewards with NMB. / Let's Connect! / NMLS #819382 / DA
- OCR: A Nationwide / Reap greater / rewards with NMB. / Let's Connect! NMLs #819382
- Frame text + OCR: "The ad advertises Nationwide Mortgage Bankers (NMB) and encourages viewers to reap greater rewards by connecting with them. The ad features a couple reviewing documents on a tablet, with a Nationwide Mortgage Bankers logo prominently displayed. It highlights NMB as a Top Workplace in 2022 and includes contact information (NMLS #819382)." (3.3 s; invented ['2022'])
- OCR + Nano: "The ad advertises Nationwide Mortgage Bankers (NMB) and promotes earning greater rewards. The picture shows a man and woman in professional attire looking at a tablet, implying financial discussions. The ad encourages viewers to connect by contacting NMB using the provided NMLS number.
" (2.6 s; ok)
- Frame text only: "The ad advertises rewards with Nationwide Mortgage Bankers (NMB). It states "Reap greater rewards with NMB" and includes call to action "Let's Connect!". The picture shows a man and woman in suits looking at a tablet. The ad claims Nationwide Mortgage Bankers is a Top Workplace for 2022, nationwide, and provides information for connecting with them. " (3.3 s; invented ['2022'])
- Plain Nano (image only): "The ad advertises Nationwide Mortgage Bankers (NMB) and encourages viewers to 'Reap greater rewards with NMB.' The picture shows a Black man and Black woman wearing suits looking at a tablet. The image also includes a logo that reads 'Top Work Places 2022' and a contact button stating 'Let's Connect!'. The ad includes a MLS number and a house icon." (3.4 s; invented ['2022'])

### ad27 (AdImageNet (320, 50))

- Frame text: dailydeals / FINAL DAYS!!! / TRAVEL DEALS END / WEDNESDAY, MAY 31ST / MORE / INFO
- OCR: dailydeals FINAL DAYS!!! / TRAVEL DEALS END / MOE / WEDNESDAY,MAY31ST
- Frame text + OCR: "The ad is for 'dailydeals' featuring travel deals. It states that travel deals are ending on Wednesday, May 31st, and highlights that these are 'FINAL DAYS!!!'. There is a 'MORE INFO' button for further information." (2.6 s; ok)
- OCR + Nano: "The ad advertises travel deals from Moe, ending Wednesday, May 31st. It states "FINAL DAYS!!! TRAVEL DEALS END." The ad features the "dailydeals" website with a tagline "TravelCheap.com" and a button with "MORE INFO."" (2.7 s; ok)
- Frame text only: "The ad advertises travel deals from DailyDeals, which are nearing their end on Wednesday, May 31st. It states "FINAL DAYS!!!" and encourages viewers to click "MORE INFO" for details." (2.4 s; ok)
- Plain Nano (image only): "The ad advertises travel deals that are ending soon. The offer states "TRAVEL DEALS END". The picture shows the words "DAILY DEALS" in blue and a link to "TravelDeals.com". It also includes the text "FINAL DAYS!!! TRAVEL DEALS END WEDNESDAY, MAY 31ST". There is a button labeled "MORE INFO" in blue." (3.3 s; ok)

### ad28 (AdImageNet (300, 600))

- Frame text: MORE / THAN A / MORTGAGE / LENDSOLID / More Than A Mortgage / Going Beyond / Just Lending
- OCR: MORE / THANA / MORTGAGE / Going Beyond / Just Lending / LENDSOLID / More Than A Mortgage
- Frame text + OCR: "The ad advertises LendSolid, emphasizing that they offer more than just mortgages. The offer states 'More Than A Mortgage, Going Beyond Just Lending'. The picture shows a house with large sliding glass doors leading to a patio with outdoor furniture and greenery, suggesting a comfortable living space." (2.8 s; ok)
- OCR + Nano: "The ad advertises mortgage services from LendSolid, emphasizing that they offer more than just mortgages. The image shows a residential backyard with a patio, sliding glass doors leading indoors, and a house with a covered porch. Text on the image reads 'MORE THAN A MORTGAGE' and 'Going Beyond Just Lending' along with the LendSolid logo." (3.2 s; ok)
- Frame text only: "The ad advertises a mortgage lender named LendSolid, stating they offer more than just mortgages. The picture shows a modern house with large sliding glass doors leading to a deck with outdoor furniture and landscaping. The ad text uses a teal and white color scheme with a blue banner at the top." (2.8 s; ok)
- Plain Nano (image only): "The ad advertises lending services, positioning itself as offering more than a typical mortgage. The picture shows a backyard with a deck featuring outdoor furniture overlooking a house with large sliding glass doors, suggesting a comfortable and inviting lifestyle. The logo for LendSolid is prominently displayed at the bottom of the ad." (2.8 s; ok)

### ad29 (AdImageNet (336, 280))

- Frame text: MOUNTAIN VALLEY / HOME COMFORT / Ame / $74 OFF / OF YOUR HVAC / MAINTENANCE / OR SERVICE CALL! / MITSUBISHI / ELECTRIC / MAKE YOURSELF COMFORTABLE / LEARN MORE
- OCR: $74OFF / MOUNTAIN VALLEY OF YOUR HVAC / HO ME CO M FO RT MAINTENANCE / OR SERVICE CALL! / MITSUBISHI / OA ELECTRIC / MAKE YOURSELF COMECRTADLE / LEARNMORE
- Frame text + OCR: "This ad promotes Mountain Valley Home Comfort's HVAC maintenance or service calls, offering $74 off. The picture showcases a Mitsubishi Electric air conditioning unit with a remote control, alongside the company's logo and a Mitsubishi Electric logo featuring their emblem. The ad encourages viewers to "Learn More." " (3.1 s; ok)
- OCR + Nano: "The ad advertises a Mitsubishi Electric HVAC system. It offers $74 off for HVAC maintenance or a service call. The picture shows a Mitsubishi Electric air conditioner unit and a remote control, accompanied by the logo of Mountain Valley Home Comfort." (2.5 s; ok)
- Frame text only: "The ad promotes a $74 off HVAC maintenance or service call from Mountain Valley Home Comfort, a Mitsubishi Electric dealer. The picture shows a Mitsubishi Electric air conditioner and a Mitsubishi Electric outdoor unit, along with a remote control. The ad encourages users to 'Learn More'." (2.7 s; ok)
- Plain Nano (image only): "Mountain Valley Home Comfort is advertising a $74 off offer for HVAC maintenance or service calls, featuring a Mitsubishi Electric air conditioning unit. The picture shows a Mitsubishi Electric air conditioner unit and its remote control, alongside the Mountain Valley Home Comfort logo." (2.5 s; ok)

