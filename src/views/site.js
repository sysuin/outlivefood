import { html } from 'hono/html';
import { PLANS, VENUE_TYPES, TRIAL_DAYS } from '../lib.js';

const USE_CASES = [
  ['🍽', 'Restaurants', 'Turn tables faster and sell more of your best dishes', ['Photo menu with a dish sheet for every plate', 'Must-try carousel for your bestsellers', 'Timed breakfast, lunch and dinner menus', 'One-tap sold out during the rush'], 'Guests decide faster when they can see the dish, read what it tastes like and spot the spice level before they order.'],
  ['☕', 'Cafés', 'A menu as good-looking as your latte art', ['Pastry and drink photos made by AI when you have none', 'Specials banner for today\'s bake', 'Wi-Fi password with a copy button', 'Google review prompt for regulars'], 'Put your Wi-Fi, today\'s pastry and your Instagram in the same scan.'],
  ['🍸', 'Bars', 'Happy hour that updates itself', ['Happy-hour menus that show at the right time', 'Pairings that suggest a drink with every bar chow', 'Dark mode for low light', 'Big text for night-time reading'], 'Your happy-hour menu switches on at 4 PM and off at 7 PM without anyone touching it.'],
  ['🏨', 'Hotels and resorts', 'Every outlet, room and poolside spot', ['A permanent QR for every room, cabana and table', 'Korean, Chinese and Japanese for international guests', 'In-room dining, pool bar and restaurant menus', 'Scans by location in Analytics'], 'Guests from Seoul, Shanghai and Tokyo read your menu in their own language.'],
  ['🛍', 'Food parks and food halls', 'Every stall, one QR at every table', ['A menu page per stall', '₱399 per stall pricing', 'Shared tables with one code', 'One cart across stalls (in development)'], 'Guests browse every stall from their seat instead of walking the whole hall.'],
];
const ALL_FEATURES = [
  ['🪧', 'Permanent table QR codes'], ['🖨', 'Print-ready table cards and stickers'], ['📄', 'Printable A4 paper menu'], ['📸', 'Photo-first menu design'],
  ['🍲', 'Dish detail sheet'], ['✨', 'AI dish descriptions'], ['🖼', 'AI dish and cover photos'], ['🌏', '5 languages, auto-translated'],
  ['🌶', 'Spice levels and taste notes'], ['⚠️', 'Allergen information'], ['🥢', 'Pairing suggestions'], ['📷', 'Import menu from a photo'],
  ['🔎', 'Search and dietary filters'], ['⏱', 'Timed menus (breakfast, happy hour)'], ['✅', 'One-tap sold out'], ['📣', 'Specials banner'],
  ['⭐', 'Guest ratings and feedback'], ['📍', 'Map, hours and Wi-Fi on the menu'], ['💬', 'Messenger, Viber and Instagram links'], ['🌗', 'Dark mode and large text'],
  ['📊', 'Scans by day, hour and table'], ['🔥', 'Most-viewed dishes'], ['🎨', 'Your logo, colours and link'], ['🔒', 'Data Privacy Act compliant'],
  ['🛎', 'Call a server', true], ['🧾', 'Table ordering', true], ['💳', 'QR Ph, GCash and Maya', true], ['👵', 'Senior and PWD discounts', true],
  ['🏢', 'Multi-outlet control', true], ['🔌', 'POS integrations', true],
];
const COMPARE = [
  ['Update prices and dishes', 'Reprint every time', 'Through the app', 'Instantly, from your phone'],
  ['Photos of every dish', 'Rarely', 'Yes', 'Yes, AI-made if you have none'],
  ['Korean, Chinese and Japanese', 'No', 'Sometimes', 'Yes, one tap'],
  ['Allergens, spice and taste notes', 'No', 'Sometimes', 'Yes, for every dish'],
  ['Commission on sales', 'None', 'Often 20–30%', 'None, ever'],
  ['Guests need an app or account', 'No', 'Often', 'No'],
  ['Know what guests look at', 'No', 'Partly', 'Yes, by dish, hour and table'],
  ['Monthly cost', 'Printing, every reprint', 'Commission per order', 'From ₱499, flat'],
];

export function home({ dishes = [] } = {}) {
  const hero = dishes.find((d) => d.details && d.details.taste) || dishes[0];
  const hd = (hero && hero.details) || {};
  const chili = (n) => html`<span class="chili">${'🌶'.repeat(n)}<i>${'🌶'.repeat(3 - n)}</i></span>`;
  return html`
<section class="lp-hero">
  <div class="wrap">
    <div>
      <span class="eyebrow light">QR menus for restaurants, cafes, bars and resorts in the Philippines</span>
      <h1>Menus that outlive the paper.</h1>
      <p class="lede">One QR per table, printed once. A beautiful photo menu in five languages, written and photographed by AI, that you update from your phone in seconds.</p>
      <div class="row" style="margin-top:26px">
        <a class="btn lg" href="/signup">Start your ${TRIAL_DAYS}-day free trial</a>
        <a class="btn ghost-light lg" href="/m/demo">Open the live demo →</a>
      </div>
      <ul class="ticks"><li>No card needed</li><li>No app for guests</li><li>No commission, ever</li></ul>
    </div>
    <div class="phone-stage">
      <div class="phone"><iframe src="/m/demo?preview=1" title="Live demo menu" loading="lazy"></iframe></div>
      <div class="float f1"><i style="grid-row:span 2;font-style:normal;font-size:1.3rem">✨</i><b>AI wrote this dish</b><span>description, taste, allergens</span></div>
      <div class="float f2"><i style="grid-row:span 2;font-style:normal;font-size:1.3rem">🌏</i><b>한국어 · 中文 · 日本語</b><span>one tap for guests</span></div>
      <div class="float f3"><i style="grid-row:span 2;font-style:normal;font-size:1.3rem">✅</i><b>Sold out: Sisig</b><span>updated on every table</span></div>
    </div>
  </div>
</section>

${dishes.length >= 4
  ? html`<section class="reel" aria-label="Dishes from our demo menu"><div class="reel-track">${[...dishes, ...dishes].map(
      (d) => html`<figure><img src="${d.img}" alt="" loading="lazy"><figcaption>${d.name}</figcaption></figure>`
    )}</div></section>`
  : ''}

<section class="proof">
  <div class="wrap">
    <div><b>5</b><span>languages, one tap</span></div>
    <div><b>~2s</b><span>to open on mobile data</span></div>
    <div><b>0</b><span>apps for guests to download</span></div>
    <div><b>0%</b><span>commission, ever</span></div>
    <div><b>300+</b><span>cities on Cloudflare's network serve your menu</span></div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="center narrow" style="margin:0 auto">
      <span class="eyebrow">Why guests love it</span>
      <h2>Guests hate most QR menus. Ours fixes why.</h2>
      <p class="lede" style="margin:0 auto">In a Toast survey of 850 diners, the top complaints were tiny text, slow pages and unreliable tech. Those are product problems, so we solved them.</p>
    </div>
    <div class="fixes">
      <div><s>Tiny text and PDF menus</s><b>Big type, real photos, one-tap text size</b></div>
      <div><s>Slow pages and app downloads</s><b>Opens in about two seconds in any browser</b></div>
      <div><s>"What is this dish?"</s><b>Every dish explained, in the guest's language</b></div>
    </div>
  </div>
</section>

<section class="section alt" id="use-cases">
  <div class="wrap">
    <span class="eyebrow">Made for every kind of venue</span>
    <h2>One product, set up the way you serve</h2>
    <div class="tabs">
      ${USE_CASES.map((u, i) => html`<input type="radio" name="uc" id="uc${i}" ${i === 0 ? 'checked' : ''}><label for="uc${i}">${u[0]} ${u[1]}</label>`)}
      ${USE_CASES.map((u, i) => html`<div class="tab-panel p${i}"><div><h3>${u[2]}</h3><ul class="ticks dark col">${u[3].map((x) => html`<li>${x}</li>`)}</ul></div><div class="uc-quote">${u[4]}</div></div>`)}
    </div>
  </div>
</section>

<section class="section" id="ai">
  <div class="wrap ai-grid">
    <div>
      <span class="eyebrow">AI menu writer</span>
      <h2>Type three words. Get a dish guests can't resist.</h2>
      <p class="lede">Our AI turns your short notes into mouth-watering descriptions, taste notes, spice levels, allergens, pairings and a photo, then translates it all into Filipino, Korean, Chinese and Japanese. You check it and edit anything.</p>
      <div class="typed"><span class="muted small">You type</span><div><b>${hero ? hero.name : 'Tapsilog'}</b> · ${hd.source_description || 'beef tapa, egg, rice'} · ${hero ? hero.price : '₱225'}</div></div>
      <ul class="ticks dark"><li>Never replaces your own photos</li><li>AI photos are labelled "illustrative" for guests</li><li>Included in every plan</li></ul>
    </div>
    <div class="sheet-demo" aria-label="What guests see">
      ${hero && hero.img ? html`<div class="sd-img"><img src="${hero.img}" alt="" loading="lazy"><small>Illustrative image</small></div>` : ''}
      <div class="sd-body">
        <h3>${hero ? hero.name : 'Tapsilog'}</h3>
        <div class="sd-price">${hero ? hero.price : '₱225'}</div>
        <p>${hero && hero.desc ? hero.desc : 'Tender cured beef tapa, seared until caramelised, with garlicky sinangag and a runny sunny-side-up egg.'}</p>
        <div class="sd-facts">
          <div class="w"><b>Tastes like</b>${hd.taste || 'Savory, garlicky, a little sweet'}</div>
          <div><b>Spice</b>${chili(Number(hd.spice) || 1)}</div>
          <div><b>Portion</b>${hd.portion || 'Good for 1'}</div>
          ${hd.allergens && hd.allergens.length ? html`<div class="w"><b>Allergens</b>${hd.allergens.map((a) => a[0].toUpperCase() + a.slice(1)).join(' · ')}</div>` : ''}
        </div>
        ${hd.story ? html`<div class="sd-story"><b>About this dish</b>${hd.story}</div>` : ''}
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <span class="eyebrow">Everything in one place</span>
    <h2>Built for busy owners, not IT teams</h2>
    <div class="features">
      <div class="feature"><div class="ico">🪧</div><h3>One QR per table, forever</h3><p class="muted">Each table gets a permanent code. Change the whole menu and the printed stands still work.</p></div>
      <div class="feature"><div class="ico">⏱</div><h3>Run it from your phone</h3><p class="muted">Sell out a dish in one tap, edit prices, and set breakfast or happy-hour menus that show at the right time.</p></div>
      <div class="feature"><div class="ico">🌏</div><h3>Five languages</h3><p class="muted">English, Filipino, Korean, Chinese and Japanese, with every button and label translated too.</p></div>
      <div class="feature"><div class="ico">📸</div><h3>Photo import</h3><p class="muted">Snap your paper menu and get a digital menu to check, instead of typing it all in.</p></div>
      <div class="feature"><div class="ico">📶</div><h3>Everything in one scan</h3><p class="muted">Wi-Fi password, hours, map, Messenger, Viber, Instagram and your Google review button.</p></div>
      <div class="feature"><div class="ico">🎨</div><h3>Your brand</h3><p class="muted">Your logo, colours, cover photo and your own menu link. Dark mode included.</p></div>
    </div>
    <p style="margin-top:22px"><a href="/features">See the full feature list →</a></p>
  </div>
</section>

<section class="section alt" id="everything">
  <div class="wrap">
    <span class="eyebrow">Everything included</span>
    <h2>${ALL_FEATURES.filter((f) => !f[2]).length} features in every plan, and more on the way</h2>
    <div class="mini-grid">${ALL_FEATURES.map(([icon, name, soon]) => html`<div class="${soon ? 'soon-f' : ''}"><span class="mi">${icon}</span><span class="mt">${name}${soon ? html`<em>In development</em>` : ''}</span></div>`)}</div>
  </div>
</section>

<section class="section" id="compare">
  <div class="wrap">
    <span class="eyebrow">Compare</span>
    <h2>Why owners switch to Outlive Food</h2>
    <div class="cmp-wrap"><table class="cmp">
      <thead><tr><th></th><th>Paper or PDF menu</th><th>Delivery-app style ordering</th><th class="us">Outlive Food</th></tr></thead>
      <tbody>${COMPARE.map(([row, a, b, us]) => html`<tr><td>${row}</td><td>${a}</td><td>${b}</td><td class="us">${us}</td></tr>`)}</tbody>
    </table></div>
  </div>
</section>

<section class="section alt" id="savings">
  <div class="wrap ai-grid">
    <div>
      <span class="eyebrow">Savings calculator</span>
      <h2>What do paper menus really cost you?</h2>
      <p class="lede">Every price change, sold-out dish or new item means reprinting. Move the sliders to your venue.</p>
    </div>
    <div class="calc card">
      <label>Menus in use <output id="o1">30</output></label><input type="range" id="c1" min="5" max="150" value="30">
      <label>Reprints per year <output id="o2">4</output></label><input type="range" id="c2" min="1" max="12" value="4">
      <label>Cost per printed menu (₱) <output id="o3">120</output></label><input type="range" id="c3" min="20" max="600" step="10" value="120">
      <div class="calc-out"><div><span>Paper menus per year</span><b id="r1">₱14,400</b></div><div><span>Outlive Food Menu plan</span><b>₱5,988</b></div></div>
      <p class="muted small" id="r2">You'd save about ₱8,412 a year, before counting the dishes guests can now see in photos and in their own language.</p>
    </div>
  </div>
</section>
<script>
(function(){var f=function(n){return'₱'+Math.round(n).toLocaleString('en-PH')};function u(){var a=+c1.value,b=+c2.value,c=+c3.value;o1.value=a;o2.value=b;o3.value=c;var paper=a*b*c,plan=5988;r1.textContent=f(paper);r2.textContent=paper>plan?"You'd save about "+f(paper-plan)+" a year, before counting the dishes guests can now see in photos and in their own language.":"Even when printing is cheap, guests get photos, five languages and live sold-out labels that paper can't give them."}['c1','c2','c3'].forEach(function(id){document.getElementById(id).addEventListener('input',u)});u()})();
</script>

<section class="section dark-band">
  <div class="wrap ai-grid">
    <div>
      <span class="eyebrow light">Analytics</span>
      <h2>Know what sells, and when</h2>
      <p class="lede">See menu opens by day and hour, your busiest tables, the dishes guests look at most and which languages they read in. Use it to plan staff, push bestsellers and fix dishes nobody notices.</p>
      <a class="btn ghost-light" href="/features#analytics">See the analytics</a>
    </div>
    <div class="mini-dash">
      <div class="md-k"><div><span>Menu opens</span><b>972</b></div><div><span>Dish taps</span><b>1,846</b></div><div><span>Non-English</span><b>39%</b></div></div>
      <div class="bars">${[3, 9, 14, 8, 6, 18, 31, 27, 10, 6, 7, 12, 24, 29, 22, 11].map((n) => html`<div class="b" style="height:${(n / 31) * 100}%"></div>`)}</div>
      <p class="md-cap">Busiest hours, sample data</p>
    </div>
  </div>
</section>

<section class="section" id="how">
  <div class="wrap">
    <span class="eyebrow">How it works</span>
    <h2>Live in ten minutes</h2>
    <div class="steps">
      <div class="step"><h3>Add your menu</h3><p class="muted">Type it in or snap a photo of your paper menu. AI fills in descriptions, photos and translations.</p></div>
      <div class="step"><h3>Print your table QR codes</h3><p class="muted">Download print-ready table cards with your name on them, one per table, room or poolside spot.</p></div>
      <div class="step"><h3>Guests scan and browse</h3><p class="muted">No app, no sign-up. The menu opens in any phone browser, in the guest's language.</p></div>
    </div>
  </div>
</section>

<section class="section alt">
  <div class="wrap">
    <h2>Built for how the Philippines eats</h2>
    <div class="stats">
      <div><div class="stat">64.7%</div><p class="muted">of retail payments were digital in 2025, and QR Ph passed cards. Guests already scan at the table.</p></div>
      <div><div class="stat">~25%</div><p class="muted">is what delivery apps take per order. We charge a flat monthly price and never take a commission.</p></div>
      <div><div class="stat">₱499</div><p class="muted">a month for the full menu plan, after a ${TRIAL_DAYS}-day free trial. Prices are published, with no sales call needed.</p></div>
    </div>
  </div>
</section>

<section class="section" id="faq">
  <div class="wrap narrow">
    <h2>Questions owners ask</h2>
    <div class="faq">
      <details><summary>Do guests need to download an app?</summary><p>No. They scan the QR with their phone camera and the menu opens in the browser.</p></details>
      <details><summary>What happens to my QR codes if I change the menu?</summary><p>Nothing. Each code is permanent, so you print once and update the menu as often as you like.</p></details>
      <details><summary>Is the AI accurate?</summary><p>It keeps every fact you write and never invents prices. You review and can edit every word. AI photos are marked "illustrative" so guests aren't misled, and you can upload your own at any time.</p></details>
      <details><summary>Which languages are included?</summary><p>English, Filipino, Korean, Chinese and Japanese, on every paid plan.</p></details>
      <details><summary>Can guests order and pay from the table?</summary><p>That's our Order and Pay plan, which is in development. <a href="/demo">Book a demo</a> to hear when it's ready for your venue.</p></details>
      <details><summary>Can guests leave feedback?</summary><p>Yes. Guests can rate their visit and leave a comment at the bottom of the menu. Only you see it, in Analytics, and guests are also invited to post on Google.</p></details>
      <details><summary>Do you still give me a paper menu?</summary><p>Yes. Print a clean A4 menu with your QR code on it in one click, for walk-ins, your window or guests who prefer paper.</p></details>
      <details><summary>Is my data safe?</summary><p>We follow the Philippine Data Privacy Act. Guests never sign in or give their name or number to read your menu, and your menu runs on Cloudflare's global network.</p></details>
      <details><summary>What happens after the free trial?</summary><p>You pick a plan, from ₱499 a month. No card is needed to start, and there's no contract.</p></details>
    </div>
  </div>
</section>

<section class="section cta-band">
  <div class="wrap center narrow">
    <h2>Your new menu could be live before lunch</h2>
    <p class="lede" style="margin:0 auto 22px">Try everything free for ${TRIAL_DAYS} days. No card needed. Or book a demo and we'll set it up with you, QR stands included.</p>
    <div class="row" style="justify-content:center"><a class="btn lg" href="/signup">Start your free trial</a><a class="btn ghost-light lg" href="/demo">Book a demo</a></div>
  </div>
</section>`;
}

export function pricing() {
  const rows = [
    ['menu', ['Unlimited tables', '5 languages (EN, FIL, KO, ZH, JA)', 'AI descriptions, dish photos and translations', 'Hours, map, Wi-Fi and Google review prompt', 'Timed menus and sold-out switch', 'Scan and dish analytics', 'No Outlive Food branding']],
    ['orderpay', ['Everything in Menu', 'Table ordering and call server', 'QR Ph, GCash, Maya and cards', 'Senior Citizen and PWD discounts', 'Full analytics']],
    ['multi', ['Resorts, food parks and small chains', 'Many outlets, rooms and stalls', 'One cart across food-park stalls', 'Central menu control', 'POS integrations']],
  ];
  return html`
<section class="section">
  <div class="wrap">
    <span class="eyebrow">Pricing</span>
    <h1>Flat peso prices. No commission.</h1>
    <p class="lede">Every plan starts with a ${TRIAL_DAYS}-day free trial, no card needed. Prices are per venue per month, VAT exclusive. Annual billing gets two months free. Payment processing is passed through at the gateway's cost.</p>
    <div class="plans">
      ${rows.map(([key, feats]) => {
        const p = PLANS[key];
        return html`<div class="plan ${key === 'menu' ? 'hot' : ''}">
          ${key === 'menu' ? html`<span class="tag" style="align-self:flex-start;margin-bottom:8px">Most popular</span>` : ''}
          <h3>${p.name}</h3>
          <div class="price">₱${p.price.toLocaleString('en-PH')}<span class="muted small" style="font-family:var(--font);font-weight:500">/mo</span></div>
          <ul>${feats.map((f) => html`<li>${f}</li>`)}</ul>
          ${key === 'menu' ? html`<a class="btn" href="/signup">Start ${TRIAL_DAYS}-day free trial</a>` : html`<a class="btn ghost" href="/demo">Book a demo</a>`}
        </div>`;
      })}
    </div>
    <p style="margin-top:20px"><a href="/features">See every feature and the analytics you get →</a></p>
    <p class="muted small">Food parks can pay ₱399 per stall instead. Printed acrylic table stands are available at cost.</p>
  </div>
</section>`;
}

export function demo({ sent, form = {}, error }) {
  return html`
<section class="section">
  <div class="wrap narrow">
    <span class="eyebrow">Book a demo</span>
    <h1>We'll set up your menu with you</h1>
    <p class="lede">Tell us where you are and we'll come by, or meet on a call. It takes about 15 minutes.</p>
    <ul>
      <li>We photograph your paper menu and turn it into a digital menu with you.</li>
      <li>AI-written descriptions, dish photos and translations into Filipino, Korean, Chinese and Japanese.</li>
      <li>Printed QR table stands for your tables.</li>
      <li>A walk-through of your scan and best-seller reports.</li>
    </ul>
    <div class="card" id="form" style="margin-top:26px">
      ${sent
        ? html`<h2>Thanks, we'll be in touch.</h2><p class="muted">We usually reply within one working day. You can also <a href="/signup">start your free trial now</a>.</p>`
        : html`<form method="post" action="/demo">
            ${error ? html`<div class="flash error">${error}</div>` : ''}
            <div class="grid2">
              <div><label>Your name</label><input type="text" name="name" required value="${form.name || ''}"></div>
              <div><label>Venue name</label><input type="text" name="venue_name" value="${form.venue_name || ''}"></div>
              <div><label>Email</label><input type="email" name="email" value="${form.email || ''}"></div>
              <div><label>Mobile / Viber</label><input type="tel" name="phone" value="${form.phone || ''}"></div>
            </div>
            <label>Where is your venue?</label><input type="text" name="area" placeholder="e.g. Salcedo Village, Makati" value="${form.area || ''}">
            <label>Anything we should know? <span class="hint">(optional)</span></label><textarea name="message">${form.message || ''}</textarea>
            <input type="text" name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
            <p style="margin-top:18px"><button class="btn lg">Book my demo</button></p>
            <p class="muted small">We only use these details to contact you about Outlive Food. See our <a href="/privacy">privacy notice</a>.</p>
          </form>`}
    </div>
  </div>
</section>`;
}

export function signup({ form = {}, error }) {
  return html`
<section class="section">
  <div class="wrap" style="max-width:520px">
    <h1 style="font-size:2.2rem">Start your free trial</h1>
    <p class="muted">${TRIAL_DAYS} days with every Menu-plan feature, AI included. No card needed.</p>
    <form class="card" method="post" action="/signup">
      ${error ? html`<div class="flash error">${error}</div>` : ''}
      <label>Venue name</label><input type="text" name="venue_name" required value="${form.venue_name || ''}" placeholder="e.g. Salcedo Kitchen">
      <label>Type of venue</label>
      <select name="venue_type">${VENUE_TYPES.map((t) => html`<option value="${t}" ${form.venue_type === t ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`)}</select>
      <label>Your name</label><input type="text" name="name" value="${form.name || ''}">
      <label>Email</label><input type="email" name="email" required value="${form.email || ''}" autocomplete="email">
      <label>Password <span class="hint">(8+ characters)</span></label><input type="password" name="password" required minlength="8" autocomplete="new-password">
      <p style="margin-top:20px"><button class="btn lg" style="width:100%">Create my menu</button></p>
      <p class="muted small center">Already have an account? <a href="/login">Log in</a></p>
    </form>
  </div>
</section>`;
}

export function login({ email = '', error }) {
  return html`
<section class="section">
  <div class="wrap" style="max-width:440px">
    <h1 style="font-size:2.2rem">Log in</h1>
    <form class="card" method="post" action="/login">
      ${error ? html`<div class="flash error">${error}</div>` : ''}
      <label>Email</label><input type="email" name="email" required value="${email}" autocomplete="email">
      <label>Password</label><input type="password" name="password" required autocomplete="current-password">
      <p style="margin-top:20px"><button class="btn lg" style="width:100%">Log in</button></p>
      <p class="muted small center">New here? <a href="/signup">Start your free trial</a></p>
    </form>
  </div>
</section>`;
}

export function privacy() {
  return html`
<section class="section">
  <div class="wrap narrow">
    <h1>Privacy notice</h1>
    <p>Outlive Food follows the Philippine Data Privacy Act of 2012 (RA 10173).</p>
    <h3>Guests</h3>
    <p>Guests do not sign in to view a menu. We record that a menu was opened (time, table, chosen language) and which dishes were viewed, without names, phone numbers or other personal details, so venues can see how their menu is used.</p>
    <h3>Venue owners</h3>
    <p>We store your email, name and venue details to run your account. Demo requests are used only to contact you about Outlive Food. Dish descriptions and photos made with AI are generated from your menu text, not from guest data.</p>
    <h3>Your rights</h3>
    <p>You can ask us to correct or delete your data at any time. This draft notice will be finalised before paid plans launch.</p>
  </div>
</section>`;
}

export function notFound() {
  return html`<section class="section"><div class="wrap narrow center"><h1>Page not found</h1><p class="muted">If you scanned a table QR code, ask the staff for help. The code may have been replaced.</p><a class="btn" href="/">Go home</a></div></section>`;
}

// Full feature list. `soon: true` marks features that are still being built, so the page never oversells.
const FEATURE_GROUPS = [
  {
    icon: '📱', title: 'The guest menu', lede: 'What your guests see when they scan the QR on their table.',
    items: [
      ['No app, no sign-up', 'Opens in any phone browser in about two seconds, even on mobile data.'],
      ['Photo-first design', 'A cover photo, a Must-try carousel and photo cards for every dish.'],
      ['Dish detail sheet', 'Tap a dish for a big photo, full description, "tastes like", spice level, portion, allergens, a line about the dish and a "goes well with" suggestion.'],
      ['Five languages', 'English, Filipino, Korean, Chinese and Japanese, switched with one tap. Every button and label is translated too.'],
      ['Easy to read', 'Large type, a one-tap text-size button and automatic dark mode.'],
      ['Search and filters', 'Search the whole menu and filter by Bestseller, Spicy, Vegetarian, Vegan, Gluten-free, Halal, Seafood and more.'],
      ['Timed menus', 'Breakfast, lunch or happy-hour sections show their serving hours and dim outside them.'],
      ['Live sold-out labels', 'Guests see what is sold out the moment you switch it off.'],
      ['Everything in one scan', 'Wi-Fi password with a copy button, opening hours, map and directions, call, Messenger, Viber, Instagram and Facebook.'],
      ['Specials banner', 'A line at the top of the menu for today\'s special, happy hour or a new dish. Change it any time.'],
      ['Guest ratings and feedback', 'Guests rate their visit with stars and leave a comment. Only you see it, in Analytics.'],
      ['Google review prompt', 'After rating, guests get a one-tap button to your Google review page.'],
      ['Table label', 'Each QR knows its table, so guests and staff see "Table 5" right on the menu.'],
    ],
  },
  {
    icon: '✨', title: 'AI that sells your dishes', lede: 'Included in every plan. You can edit everything it writes.',
    items: [
      ['Mouth-watering descriptions', 'Turns "beef tapa, egg, rice" into two vivid sentences, keeping every fact you wrote.'],
      ['Guest details for every dish', 'Taste notes, spice level, portion size, likely allergens and a short story for first-timers.'],
      ['Smart pairings', 'Suggests a drink or side from your own menu for each dish.'],
      ['Dish photos', 'Creates an appetising photo for any dish without one, clearly marked as an illustrative image. Your own photos are never replaced.'],
      ['Cover photo', 'Makes a cover photo for the top of your menu from your best dishes.'],
      ['Instant translation', 'Translates your whole menu into Filipino, Korean, Chinese and Japanese in one go.'],
      ['Import from a photo', 'Snap your paper menu and get a ready-to-check digital menu.'],
    ],
  },
  {
    icon: '🧑‍🍳', title: 'Run it from your phone', lede: 'The owner dashboard works on any phone, tablet or laptop.',
    items: [
      ['Menu editor', 'Categories and dishes with prices, descriptions, labels, photos and translations.'],
      ['One-tap sold out', 'Flip a switch and every table updates instantly.'],
      ['Quick price edits', 'Change a price in the list and it saves on its own.'],
      ['Photos made light', 'Photos are shrunk on your phone before upload, so the menu stays fast.'],
      ['Your brand', 'Logo, cover photo, brand colour and your own menu link (outlivefood.com/m/your-name).'],
      ['Get-ready checklist', 'A short checklist that takes you from sign-up to guests scanning.'],
    ],
  },
  {
    icon: '🪧', title: 'QR codes that never change', lede: 'Print once. Change the menu as often as you like.',
    items: [
      ['One permanent QR per table', 'Each table, room or poolside spot gets its own code that keeps working forever.'],
      ['Print-ready table cards', 'Download table tents or stickers with your name and logo, one per table.'],
      ['Printable A4 paper menu', 'One click prints a clean two-column menu with your QR code, for walk-ins and your window.'],
      ['Unlimited tables', 'Add tables in batches, rename them, or retire a code.'],
      ['QR table stands', 'Printed acrylic stands are available at cost.'],
    ],
  },
  {
    icon: '💳', title: 'Ordering and payments', lede: 'For the Order and Pay plan.',
    items: [
      ['Call a server', 'Guests tap to call staff or ask for the bill from their table.', true],
      ['Table ordering', 'Orders go to a staff phone or a kitchen printer.', true],
      ['QR Ph, GCash, Maya and cards', 'Guests pay from the table. Processing passed through at cost.', true],
      ['Senior Citizen and PWD discounts', 'Applied correctly at checkout.', true],
      ['Split the bill', 'Each guest pays their share.', true],
    ],
  },
  {
    icon: '🏝', title: 'Resorts, food parks and groups', lede: 'For the Resort and Multi-outlet plan.',
    items: [
      ['Many outlets in one account', 'Restaurants, bars, rooms and pool areas, each with their own menu and QR codes.', true],
      ['Central menu control', 'Update prices or dishes across every outlet at once.', true],
      ['One cart across food-park stalls', 'Order from several stalls and pay once.', true],
      ['POS integrations', 'Sync menus and orders with your point-of-sale.', true],
    ],
  },
];

const ANALYTICS = [
  ['Menu opens per day', 'See how many guests open your menu each day, over 7, 30 or 90 days.'],
  ['Busiest hours', 'Scans by hour in Philippine time, so you can plan staff and promos.'],
  ['Scans by table', 'Which tables, rooms or spots get the most scans, and scans from your shared menu link.'],
  ['Most-viewed dishes', 'The dishes guests tap on most: your real bestsellers and the ones to push.'],
  ['Languages used', 'How many guests read your menu in Korean, Chinese, Japanese or Filipino.'],
  ['Guest feedback', 'Average rating, a 5-to-1 star breakdown and the latest comments from guests.'],
];
const ANALYTICS_SOON = [
  ['Sales by table and hour', 'Revenue from table orders, by table, hour and day.'],
  ['View-to-order rate', 'Which dishes guests look at but do not order, so you can fix the photo, price or wording.'],
  ['Average check size', 'Spend per table and per guest, over time.'],
  ['Google review clicks', 'How many guests tapped your review button.'],
  ['Weekly email report', 'Your numbers in your inbox every Monday morning.'],
];

export function features() {
  const sample = { days: [42, 55, 38, 61, 70, 96, 88, 52, 58, 49, 66, 81, 112, 104], hours: [0, 0, 0, 0, 0, 0, 3, 9, 14, 8, 6, 18, 31, 27, 10, 6, 7, 12, 24, 29, 22, 11, 4, 1] };
  const maxD = Math.max(...sample.days);
  const maxH = Math.max(...sample.hours);
  const tables = [['Table 4', 96], ['Table 1', 81], ['Patio 2', 77], ['Table 7', 64], ['Bar 1', 52]];
  const dishes = [['Tapsilog', 142], ['Chicken Adobo', 118], ['Sizzling Sisig', 97], ['Halo-halo', 85], ['Calamansi Juice', 61]];
  const langs = [['English', 61], ['Korean', 17], ['Filipino', 11], ['Chinese', 7], ['Japanese', 4]];
  const hbar = (rows) => {
    const m = Math.max(...rows.map((r) => r[1]));
    return rows.map(([l, n]) => html`<div class="hbar"><span>${l}</span><div class="track"><div class="fill" style="width:${(n / m) * 100}%"></div></div><b>${n}</b></div>`);
  };
  return html`
<section class="section">
  <div class="wrap">
    <span class="eyebrow">Features</span>
    <h1>Everything Outlive Food does for your venue</h1>
    <p class="lede">One permanent QR per table, a beautiful menu in five languages, AI that writes and photographs your dishes, and numbers that show what sells. Features marked <span class="soon">In development</span> are being built now and are not live yet.</p>
    <div class="row" style="margin-top:18px"><a class="btn lg" href="/signup">Start your free trial</a><a class="btn ghost lg" href="/m/demo">See a live menu</a></div>
    <nav class="fnav">${FEATURE_GROUPS.map((g, i) => html`<a href="#f${i}">${g.icon} ${g.title}</a>`)}<a href="#analytics">📊 Analytics</a></nav>
  </div>
</section>
${FEATURE_GROUPS.map(
  (g, i) => html`<section class="section ${i % 2 ? '' : 'alt'}" id="f${i}">
  <div class="wrap">
    <h2>${g.icon} ${g.title}</h2>
    <p class="muted">${g.lede}</p>
    <div class="flist">${g.items.map(([t, d, soon]) => html`<div class="fitem ${soon ? 'is-soon' : ''}"><h3>${soon ? '' : html`<span class="ok">✓</span>`}${t}${soon ? html` <span class="soon">In development</span>` : ''}</h3><p class="muted">${d}</p></div>`)}</div>
  </div>
</section>`
)}
<section class="section" id="analytics">
  <div class="wrap">
    <span class="eyebrow">Analytics</span>
    <h2>See what your guests look at, and when</h2>
    <p class="lede">Every scan and every dish tap is counted, without collecting any guest's name or number. Here's what your dashboard looks like (sample data):</p>
    <div class="dash">
      <div class="kpis">
        <div class="card kpi"><div class="muted small">Menu opens, last 14 days</div><div class="n">${sample.days.reduce((a, b) => a + b, 0).toLocaleString('en-PH')}</div></div>
        <div class="card kpi"><div class="muted small">Dish taps</div><div class="n">1,846</div></div>
        <div class="card kpi"><div class="muted small">Non-English menus</div><div class="n">39%</div></div>
      </div>
      <div class="grid2" style="gap:16px">
        <div class="card"><h3>Menu opens per day</h3><div class="bars">${sample.days.map((n) => html`<div class="b" style="height:${(n / maxD) * 100}%"></div>`)}</div><div class="bar-labels"><span style="text-align:left">2 weeks ago</span><span style="text-align:right">Today</span></div></div>
        <div class="card"><h3>Busiest hours</h3><div class="bars">${sample.hours.map((n) => html`<div class="b" style="height:${(n / maxH) * 100}%"></div>`)}</div><div class="bar-labels"><span style="text-align:left">12 AM</span><span>12 PM</span><span style="text-align:right">11 PM</span></div></div>
        <div class="card"><h3>Scans by table</h3>${hbar(tables)}</div>
        <div class="card"><h3>Most-viewed dishes</h3>${hbar(dishes)}</div>
        <div class="card"><h3>Languages used (%)</h3>${hbar(langs)}</div>
        <div class="card"><h3>What the numbers tell you</h3><ul class="tight"><li>Lunch peaks at 12 to 1 PM: have your bestsellers ready.</li><li>Table 4 by the window gets the most scans.</li><li>17% of guests read in Korean: worth a Korean-speaking server on weekends.</li></ul></div>
      </div>
    </div>
    <div class="grid2" style="gap:24px;margin-top:30px">
      <div><h3>Live in your dashboard today</h3><div class="flist one">${ANALYTICS.map(([t, d]) => html`<div class="fitem"><h3><span class="ok">✓</span>${t}</h3><p class="muted">${d}</p></div>`)}</div></div>
      <div><h3>With table ordering</h3><div class="flist one">${ANALYTICS_SOON.map(([t, d]) => html`<div class="fitem is-soon"><h3>${t} <span class="soon">In development</span></h3><p class="muted">${d}</p></div>`)}</div></div>
    </div>
  </div>
</section>
<section class="section alt">
  <div class="wrap center narrow">
    <h2>Try every feature free for ${TRIAL_DAYS} days</h2>
    <p class="lede" style="margin:0 auto 20px">No card needed. Or book a demo and we'll set it up with you.</p>
    <div class="row" style="justify-content:center"><a class="btn lg" href="/signup">Start your free trial</a><a class="btn ghost lg" href="/demo">Book a demo</a></div>
  </div>
</section>`;
}
