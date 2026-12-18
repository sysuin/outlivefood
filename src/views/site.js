import { html } from 'hono/html';
import { PLANS, VENUE_TYPES, TRIAL_DAYS } from '../lib.js';

export function home() {
  return html`
<section class="hero">
  <div class="wrap">
    <div>
      <span class="eyebrow">QR menus for the Philippines</span>
      <h1>Menus that outlive the paper.</h1>
      <p class="lede">Print one QR code per table, once. Change prices, sell out dishes and add Korean, Chinese or Japanese menus from your phone, and every table updates instantly.</p>
      <div class="row" style="margin-top:22px">
        <a class="btn lg" href="/signup">Start your free trial</a>
        <a class="btn ghost lg" href="/m/demo">See a live demo</a>
      </div>
      <p class="muted small" style="margin-top:14px">${TRIAL_DAYS} days free, no card needed. No app for guests to download. No commission, ever.</p>
    </div>
    <div class="phone" aria-label="Live demo menu"><iframe src="/m/demo?preview=1" title="Demo menu" loading="lazy"></iframe></div>
  </div>
</section>

<section class="section alt">
  <div class="wrap">
    <h2>Guests hate most QR menus. Ours fixes why.</h2>
    <p class="lede">In a Toast survey of 850 diners, the top complaints were tiny text, slow pages and unreliable tech. Those are product problems, so we solved them.</p>
    <div class="features">
      <div class="feature"><div class="ico">🔎</div><h3>Big, clear, fast</h3><p class="muted">Photo-first menu in large type with a one-tap text-size button. Opens in under two seconds on mobile data.</p></div>
      <div class="feature"><div class="ico">✨</div><h3>AI that sells your dishes</h3><p class="muted">One tap writes mouth-watering descriptions, taste notes, spice levels, allergens and pairings, and creates photos for dishes that don't have one.</p></div>
      <div class="feature"><div class="ico">🌏</div><h3>Five languages</h3><p class="muted">English, Filipino, Korean, Chinese and Japanese. Guests switch with one tap; you edit any wording.</p></div>
      <div class="feature"><div class="ico">🪧</div><h3>One QR, forever</h3><p class="muted">Each table gets a permanent code on your own link. Change the whole menu and the printed stands still work.</p></div>
      <div class="feature"><div class="ico">⏱</div><h3>Run it from your phone</h3><p class="muted">Mark a dish sold out in one tap, edit prices, and set breakfast, lunch or happy-hour menus that show at the right time.</p></div>
      <div class="feature"><div class="ico">📊</div><h3>See what sells</h3><p class="muted">Scans by table and hour, and which dishes guests look at most, so you know what to push at lunch.</p></div>
    </div>
  </div>
</section>

<section class="section" id="how">
  <div class="wrap">
    <h2>Live in ten minutes</h2>
    <div class="steps">
      <div class="step"><h3>Add your menu</h3><p class="muted">Type it in, or snap a photo of your paper menu and we turn it into a digital one for you to check.</p></div>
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
      <div><div class="stat">${TRIAL_DAYS} days</div><p class="muted">free to try everything. Our flat peso plans are published, with no sales call needed to see the price.</p></div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap center narrow">
    <span class="eyebrow">We set it up with you</span>
    <h2>Rather have us do it?</h2>
    <p class="lede" style="margin:0 auto 20px">Book a 15-minute demo. We'll photograph your paper menu, build your digital menu with you and bring printed QR table stands.</p>
    <div class="row" style="justify-content:center"><a class="btn lg" href="/signup">Start your free trial</a><a class="btn ghost lg" href="/demo">Book a demo</a></div>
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
      ['Google review prompt', 'A one-tap button that sends happy guests to your Google review page.'],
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
