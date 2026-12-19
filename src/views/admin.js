import { html, raw } from 'hono/html';
import { LANGUAGES, TAGS, VENUE_TYPES, ALLERGENS, formatPeso, parseJSON, planOf, venueLanguages } from '../lib.js';
import { LOGO } from './layout.js';

const menuLink = (base, v) => `${base}/m/${v.slug}`;

export function dashboard({ v, base, scans7, items, tables, steps }) {
  const plan = planOf(v);
  const daysLeft = v.plan_until ? Math.max(0, Math.ceil((v.plan_until - Date.now()) / 86400000)) : null;
  return html`
<div class="row"><h1 style="font-size:2rem;margin:0">${v.name}</h1><span class="spacer"></span><a class="btn ghost small" href="/m/${v.slug}?preview=1" target="_blank">View menu ↗</a></div>
<p class="muted">Plan: <b>${plan.name}</b>${v.plan === 'trial' && daysLeft !== null ? html` · ${daysLeft ? `${daysLeft} day${daysLeft > 1 ? 's' : ''} left in your free trial` : 'your free trial has ended. Your menu stays live while we set up billing.'}` : ''}. Menu link: <a href="/m/${v.slug}" target="_blank">${menuLink(base, v)}</a></p>
<div class="kpis">
  <div class="card kpi"><div class="muted small">Menu opens, last 7 days</div><div class="n">${scans7}</div></div>
  <div class="card kpi"><div class="muted small">Dishes and drinks</div><div class="n">${items}</div></div>
  <div class="card kpi"><div class="muted small">Table QR codes</div><div class="n">${tables}</div></div>
</div>
<div class="card">
  <h2 style="font-size:1.3rem">Get ready for guests</h2>
  <ul class="checklist">${steps.map((s) => html`<li class="${s.done ? 'done' : ''}"><span class="dot">${s.done ? '✓' : ''}</span><a href="${s.href}">${s.label}</a></li>`)}</ul>
</div>`;
}

export function venueForm({ v, logoUrl, aiOn }) {
  const langs = venueLanguages(v);
  const plan = planOf(v);
  return html`
<h1 style="font-size:2rem">Venue settings</h1>
<form method="post" action="/admin/venue" enctype="multipart/form-data" class="card">
  <div class="grid2">
    <div><label>Venue name</label><input type="text" name="name" value="${v.name}" required></div>
    <div><label>Type</label><select name="venue_type">${VENUE_TYPES.map((t) => html`<option value="${t}" ${v.venue_type === t ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`)}</select></div>
  </div>
  <label>Specials banner <span class="hint">optional, shown at the top of your menu, e.g. "Happy hour 4–7 PM: 2 San Miguel for ₱150"</span></label>
  <input type="text" name="announcement" value="${v.announcement || ''}" maxlength="200">
  <label>Short tagline <span class="hint">shown under your name, e.g. "Filipino comfort food since 2015"</span></label>
  <input type="text" name="tagline" value="${v.tagline || ''}" maxlength="120">
  <label>Menu link</label>
  <div class="row" style="gap:6px"><span class="muted">/m/</span><input type="text" name="slug" value="${v.slug}" style="flex:1" pattern="[a-z0-9-]+"></div>
  <p class="hint">Changing this changes the link you share online. Table QR codes keep working either way.</p>
  <label>Logo <span class="hint">square works best</span></label>
  <div class="row">
    <img id="logo-prev" src="${logoUrl || ''}" class="${logoUrl ? '' : 'hidden'}" style="width:64px;height:64px;border-radius:14px;object-fit:cover" alt="">
    <input type="file" name="logo" accept="image/*" data-resize="400" data-preview="#logo-prev">
  </div>
  <label id="cover">Cover photo <span class="hint">the wide photo at the top of your menu: your best dish, your dining room or your storefront</span></label>
  ${v.cover_image_id ? html`<img id="cover-prev" src="/img/${v.cover_image_id}" style="width:100%;max-width:420px;aspect-ratio:16/9;border-radius:14px;object-fit:cover;display:block" alt="">${v.cover_ai ? html`<p class="hint">Made with AI. Your own photo will always look more like the real thing.</p>` : ''}` : html`<img id="cover-prev" class="hidden" style="width:100%;max-width:420px;aspect-ratio:16/9;border-radius:14px;object-fit:cover" alt="">`}
  <div class="row" style="margin-top:8px"><input type="file" name="cover" accept="image/*" data-resize="1600" data-preview="#cover-prev">
    ${v.cover_image_id ? html`<label class="check"><input type="checkbox" name="remove_cover" value="1"> Remove cover</label>` : ''}
    ${aiOn ? html`<button class="btn ghost small" formaction="/admin/venue/cover-ai" formnovalidate data-busy="Making your cover photo...">✨ Make one with AI</button>` : ''}</div>
  <label>Brand colour</label><input type="color" name="theme_color" value="${v.theme_color}" style="width:70px;height:42px;border:0;background:none">

  <h2 style="font-size:1.3rem;margin-top:28px" id="languages">Languages</h2>
  <p class="muted small">Guests can switch between these on your menu. Your plan allows ${plan.languages} language${plan.languages > 1 ? 's' : ''}.</p>
  ${Object.entries(LANGUAGES).map(
    ([code, l]) => html`<label class="check"><input type="checkbox" name="languages" value="${code}" ${langs.includes(code) ? 'checked' : ''} ${code === 'en' ? 'disabled checked' : ''}> ${l.label}</label>`
  )}
  <input type="hidden" name="languages" value="en">

  <h2 style="font-size:1.3rem;margin-top:28px">Guest info</h2>
  <label>Opening hours</label><textarea name="hours" placeholder="Mon–Fri 7 AM – 10 PM&#10;Sat–Sun 9 AM – 11 PM">${v.hours || ''}</textarea>
  <label>Address</label><input type="text" name="address" value="${v.address || ''}" placeholder="Ground floor, LKG Tower, 6801 Ayala Ave, Makati">
  <label>Google Maps link <span class="hint">optional, we build one from your address</span></label><input type="url" name="map_url" value="${v.map_url || ''}">
  <div class="grid2">
    <div><label>Wi-Fi name</label><input type="text" name="wifi_name" value="${v.wifi_name || ''}"></div>
    <div><label>Wi-Fi password</label><input type="text" name="wifi_password" value="${v.wifi_password || ''}"></div>
    <div><label>Phone</label><input type="tel" name="phone" value="${v.phone || ''}"></div>
    <div><label>Viber number</label><input type="tel" name="viber" value="${v.viber || ''}"></div>
    <div><label>Messenger link</label><input type="url" name="messenger" value="${v.messenger || ''}" placeholder="https://m.me/yourpage"></div>
    <div><label>Instagram</label><input type="url" name="instagram" value="${v.instagram || ''}" placeholder="https://instagram.com/yourpage"></div>
    <div><label>Facebook</label><input type="url" name="facebook" value="${v.facebook || ''}"></div>
    <div><label>Google review link</label><input type="url" name="google_review_url" value="${v.google_review_url || ''}" placeholder="https://g.page/r/..."></div>
  </div>
  <p class="hint">Find your review link in Google Business Profile under "Ask for reviews".</p>
  <p style="margin-top:22px"><button class="btn lg">Save settings</button></p>
</form>`;
}

export function menuPage({ v, categories, aiOn, freeAi }) {
  const extra = venueLanguages(v).filter((l) => l !== 'en');
  return html`
<div class="row"><h1 style="font-size:2rem;margin:0">Menu</h1><span class="spacer"></span>
  <a class="btn ghost small" href="/admin/import">📷 Import from photo</a>
  <a class="btn ghost small" href="/admin/print-menu" target="_blank">🖨 Paper menu</a>
  <a class="btn ghost small" href="/m/${v.slug}?preview=1" target="_blank">Preview ↗</a>
</div>
<p class="muted small">Tap the switch to mark a dish sold out. Change a price and it saves on its own.</p>
${freeAi && categories.some((c) => c.items.length)
  ? html`<div class="card ai-card" id="ai-card">
      <div class="row"><div style="flex:1;min-width:220px"><b>✨ Make every dish irresistible</b>
        <p class="muted small" style="margin:4px 0 0">AI writes mouth-watering descriptions, "tastes like" notes, spice levels, allergens, pairings and translations, and creates a photo for dishes that don't have one yet. Your own photos are never replaced. You can edit everything afterwards.</p></div>
        <button class="btn" id="ai-all" data-items="${JSON.stringify(categories.flatMap((c) => c.items.filter((i) => !parseJSON(i.details, {}).ai).map((i) => i.id)))}" data-all="${JSON.stringify(categories.flatMap((c) => c.items.map((i) => i.id)))}">Enhance menu with AI</button></div>
      <div class="ai-prog hidden" id="ai-prog"><div class="bar"><span id="ai-bar"></span></div><p class="small muted" id="ai-msg"></p></div>
    </div>`
  : ''}
${extra.length
  ? html`<div class="card row" style="padding:14px 18px;margin:14px 0">
      <span>Languages on: ${extra.map((l) => LANGUAGES[l].label).join(', ')}.</span><span class="spacer"></span>
      ${aiOn
        ? html`<form method="post" action="/admin/translate" style="margin:0" data-confirm="Translate every category and item now? Existing translations will be replaced." data-busy="Translating..."><button class="btn small dark">Auto-translate menu</button></form>`
        : html`<span class="muted small">Add translations on each item.</span>`}
    </div>`
  : ''}
${categories.map(
  (c, idx) => html`<section class="cat" id="cat-${c.id}">
  <div class="cat-head">
    <h3>${c.name}</h3>
    ${c.available_from && c.available_to ? html`<span class="tag">${c.available_from}–${c.available_to}</span>` : ''}
    <span class="spacer"></span>
    <form method="post" action="/admin/categories/${c.id}/move" style="margin:0"><input type="hidden" name="dir" value="up"><button class="btn ghost small" ${idx === 0 ? 'disabled' : ''} title="Move up">↑</button></form>
    <form method="post" action="/admin/categories/${c.id}/move" style="margin:0"><input type="hidden" name="dir" value="down"><button class="btn ghost small" ${idx === categories.length - 1 ? 'disabled' : ''} title="Move down">↓</button></form>
    <a class="btn small" href="/admin/items/new?category=${c.id}">+ Add item</a>
  </div>
  <details style="margin:8px 0"><summary class="muted small" style="cursor:pointer">Rename, set serving hours, or delete</summary>
    <form method="post" action="/admin/categories/${c.id}" class="row" style="margin-top:8px;align-items:flex-end">
      <div style="flex:2;min-width:180px"><label>Name</label><input type="text" name="name" value="${c.name}"></div>
      <div><label>Served from</label><input type="time" name="available_from" value="${c.available_from || ''}"></div>
      <div><label>until</label><input type="time" name="available_to" value="${c.available_to || ''}"></div>
      <button class="btn small">Save</button>
    </form>
    <form method="post" action="/admin/categories/${c.id}/delete" data-confirm="Delete ${c.name} and all ${c.items.length} items in it?" style="margin-top:8px"><button class="btn danger small">Delete category</button></form>
  </details>
  ${c.items.length ? '' : html`<p class="muted small">No items yet.</p>`}
  ${c.items.map(
    (i) => html`<div class="item-row ${i.sold_out ? 'out' : ''}" id="item-${i.id}">
      ${i.image_id ? html`<img class="thumb" src="/img/${i.image_id}" alt="" loading="lazy" title="${i.image_ai ? 'AI photo' : ''}">` : html`<div class="thumb"></div>`}
      <div class="info"><a class="name" href="/admin/items/${i.id}" style="color:inherit;text-decoration:none">${i.name}</a>
        <div class="muted small">${String(i.tags || '').split(',').filter((t) => TAGS[t]).map((t) => TAGS[t].label).join(' · ')}</div></div>
      <input class="price-input" type="text" inputmode="decimal" value="${(i.price_cents / 100).toFixed(2).replace(/\.00$/, '')}" data-price="${i.id}" aria-label="Price of ${i.name}">
      ${freeAi ? html`<button class="btn ghost small ai-one" data-enhance="${i.id}" title="Enhance with AI">✨</button>` : ''}
      <button class="switch ${i.sold_out ? 'off' : ''}" data-soldout="${i.id}" title="${i.sold_out ? 'Sold out (tap to make available)' : 'Available (tap to mark sold out)'}" aria-label="Available"></button>
    </div>`
  )}
</section>`
)}
<form method="post" action="/admin/categories" class="card row" style="margin-top:26px">
  <div style="flex:1;min-width:200px"><label style="margin-top:0">New category</label><input type="text" name="name" placeholder="e.g. Breakfast, Mains, Drinks" required></div>
  <button class="btn" style="align-self:flex-end">Add category</button>
</form>`;
}

export function itemForm({ item, categories, langs }) {
  const tags = String(item.tags || '').split(',');
  const tr = parseJSON(item.translations, {});
  const d = parseJSON(item.details, {});
  const isNew = !item.id;
  return html`
<p><a href="/admin/menu">← Back to menu</a></p>
<h1 style="font-size:2rem">${isNew ? 'New item' : item.name}</h1>
<form method="post" action="${isNew ? '/admin/items' : `/admin/items/${item.id}`}" enctype="multipart/form-data" class="card">
  <div class="grid2">
    <div><label>Name</label><input type="text" name="name" value="${item.name || ''}" required autofocus></div>
    <div><label>Price (₱)</label><input type="text" inputmode="decimal" name="price" value="${item.price_cents ? (item.price_cents / 100).toFixed(2).replace(/\.00$/, '') : ''}" placeholder="250"></div>
  </div>
  <label>Category</label>
  <select name="category_id">${categories.map((c) => html`<option value="${c.id}" ${c.id === item.category_id ? 'selected' : ''}>${c.name}</option>`)}</select>
  <label>Description <span class="hint">ingredients, size, what makes it special</span></label>
  <textarea name="description">${item.description || ''}</textarea>
  <label>Labels</label>
  <div>${Object.entries(TAGS).map(([k, t]) => html`<label class="check"><input type="checkbox" name="tags" value="${k}" ${tags.includes(k) ? 'checked' : ''}> ${t.icon} ${t.label}</label>`)}</div>
  <label>Photo</label>
  <div class="row">
    <img id="photo-prev" src="${item.image_id ? `/img/${item.image_id}` : ''}" class="${item.image_id ? '' : 'hidden'}" style="width:120px;height:120px;object-fit:cover;border-radius:12px" alt="">
    <div><input type="file" name="photo" accept="image/*" data-resize="1200" data-preview="#photo-prev">
    ${item.image_id ? html`<label class="check"><input type="checkbox" name="remove_photo" value="1"> Remove photo</label>` : ''}</div>
  </div>
  ${item.image_ai ? html`<p class="hint">This photo was made with AI and guests see a small "illustrative image" note. Upload your own photo to replace it.</p>` : ''}
  <h2 style="font-size:1.2rem;margin-top:26px">Guest details <span class="hint">shown when a guest taps the dish</span></h2>
  <div class="grid2">
    <div><label>Tastes like</label><input type="text" name="taste" value="${d.taste || ''}" placeholder="Savory, garlicky, a little sweet"></div>
    <div><label>Portion</label><input type="text" name="portion" value="${d.portion || ''}" placeholder="Good for sharing (2-3)"></div>
    <div><label>Pairs well with</label><input type="text" name="pairs_with" value="${d.pairs_with || ''}" placeholder="Another dish or drink on your menu"></div>
    <div><label>Spice level</label><select name="spice">${['None', 'Mild', 'Medium', 'Hot'].map((s, n) => html`<option value="${n}" ${Number(d.spice || 0) === n ? 'selected' : ''}>${s}</option>`)}</select></div>
  </div>
  <label>About this dish <span class="hint">a line for first-timers, e.g. where it comes from</span></label><textarea name="story" style="min-height:60px">${d.story || ''}</textarea>
  <label>Allergens</label>
  <div>${ALLERGENS.map((a) => html`<label class="check"><input type="checkbox" name="allergens" value="${a}" ${(d.allergens || []).includes(a) ? 'checked' : ''}> ${a[0].toUpperCase() + a.slice(1).replace('-', ' ')}</label>`)}</div>
  <label class="check" style="margin-top:16px"><input type="checkbox" name="sold_out" value="1" ${item.sold_out ? 'checked' : ''}> Sold out today</label>
  ${langs.filter((l) => l !== 'en').length
    ? html`<h2 style="font-size:1.2rem;margin-top:26px">Translations</h2><p class="muted small">Leave blank to show the English text.</p>
      ${langs.filter((l) => l !== 'en').map(
        (l) => html`<fieldset style="border:1px solid var(--line);border-radius:12px;padding:6px 14px 14px;margin:10px 0"><legend class="small" style="font-weight:700">${LANGUAGES[l].label}</legend>
        <label>Name</label><input type="text" name="name_${l}" value="${(tr[l] && tr[l].name) || ''}">
        <label>Description</label><textarea name="description_${l}" style="min-height:60px">${(tr[l] && tr[l].description) || ''}</textarea></fieldset>`
      )}`
    : ''}
  <div class="row" style="margin-top:22px">
    <button class="btn lg">${isNew ? 'Add item' : 'Save'}</button>
    ${isNew ? html`<button class="btn ghost lg" name="again" value="1">Add and add another</button>` : ''}
  </div>
</form>
${isNew ? '' : html`<form method="post" action="/admin/items/${item.id}/delete" data-confirm="Delete ${item.name}?" style="margin-top:14px"><button class="btn danger small">Delete item</button></form>`}`;
}

export function importPage({ aiOn, result, error }) {
  if (result) {
    return html`
<h1 style="font-size:2rem">Check your imported menu</h1>
<p class="muted">Untick anything that came out wrong. You can fix names and prices after importing.</p>
<form method="post" action="/admin/import/confirm" class="card">
  <input type="hidden" name="data" value="${JSON.stringify(result)}">
  <label class="check"><input type="checkbox" id="keep-all" checked> Select all</label>
  ${result.categories.map(
    (c, ci) => html`<h3 style="margin-top:18px">${c.name}</h3>
    ${c.items.map(
      (it, ii) => html`<label class="check" style="display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding:6px 0;margin:0">
        <span><input type="checkbox" name="keep" value="${ci}:${ii}" checked> ${it.name} <span class="muted small">${it.description}</span></span><b>${formatPeso(Math.round(it.price * 100))}</b></label>`
    )}`
  )}
  <p style="margin-top:20px"><button class="btn lg">Add these to my menu</button></p>
</form>`;
  }
  return html`
<p><a href="/admin/menu">← Back to menu</a></p>
<h1 style="font-size:2rem">Import from a photo of your menu</h1>
${error ? html`<div class="flash error">${error}</div>` : ''}
${aiOn
  ? html`<form method="post" action="/admin/import" enctype="multipart/form-data" class="dropzone">
      <p style="font-size:2rem;margin:0">📷</p>
      <p><b>Take a photo of each page</b> of your paper menu, or upload a PDF. Up to 6 files.</p>
      <input type="file" name="files" accept="image/*,application/pdf" multiple required data-resize="2000" data-quality="0.85">
      <p style="margin-top:18px"><button class="btn lg">Read my menu</button></p>
      <p class="muted small">Takes about 30 seconds. You'll check everything before it's added.</p>
    </form>`
  : html`<div class="card"><p><b>Photo import isn't switched on yet.</b></p><p class="muted">It uses a paid AI service, so it's switched on per venue. Add your dishes by hand on the <a href="/admin/menu">Menu</a> page for now, or ask us to switch it on.</p></div>`}`;
}

export function tablesPage({ v, tables, base, plan }) {
  return html`
<div class="row"><h1 style="font-size:2rem;margin:0">Tables & QR codes</h1><span class="spacer"></span>
  <a class="btn" href="/admin/print" target="_blank">🖨 Print table cards</a>
  <a class="btn ghost" href="/admin/print?layout=sticker" target="_blank">Print stickers</a>
  <a class="btn ghost" href="/admin/print-menu" target="_blank">Paper menu (A4)</a>
</div>
<p class="muted">Each table, room or poolside spot gets its own permanent QR code. Print it once: you can change the menu any time and the code keeps working. Your plan allows ${plan.maxTables} codes.</p>
<form method="post" action="/admin/tables" class="card row" style="align-items:flex-end;margin:16px 0">
  <div><label style="margin-top:0">Add</label><input type="number" name="count" value="5" min="1" max="100" style="width:90px"></div>
  <div style="flex:1;min-width:160px"><label style="margin-top:0">named</label><input type="text" name="prefix" value="Table" placeholder="Table, Room, Cabana"></div>
  <div><label style="margin-top:0">starting at</label><input type="number" name="start" value="${tables.length + 1}" min="1" style="width:100px"></div>
  <button class="btn">Add QR codes</button>
</form>
<div class="qr-grid">
  ${tables.map(
    (t) => html`<div class="card qr-card">
      ${raw(t.svg)}
      <form method="post" action="/admin/tables/${t.id}" class="row" style="gap:6px;margin:8px 0"><input type="text" name="label" value="${t.label}" style="flex:1;padding:6px 8px"><button class="btn ghost small">Save</button></form>
      <div class="muted small" style="word-break:break-all">${base}/t/${t.code}</div>
      <div class="row" style="justify-content:center;margin-top:8px;gap:6px">
        <a class="btn ghost small" href="/admin/tables/${t.id}/qr.svg">Download</a>
        <a class="btn ghost small" href="/t/${t.code}?preview=1" target="_blank">Open</a>
      </div>
      <form method="post" action="/admin/tables/${t.id}/delete" data-confirm="Remove ${t.label}? A printed copy of this code will stop working." style="margin-top:6px"><button class="btn danger small">Remove</button></form>
    </div>`
  )}
</div>`;
}

export function printPage({ v, cards, layout, logoUrl }) {
  const sticker = layout === 'sticker';
  return html`<!doctype html><html><head><meta charset="utf-8"><title>QR cards · ${v.name}</title>
<style>
@page{size:A4;margin:10mm}
*{box-sizing:border-box}body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1b1b1f}
.bar{padding:12px;background:#fff8f0;border-bottom:1px solid #e9e2d8;display:flex;gap:10px;align-items:center}
.bar button{background:#e4572e;color:#fff;border:0;border-radius:99px;padding:9px 18px;font-weight:700;cursor:pointer}
@media print{.bar{display:none}}
.sheet{display:grid;grid-template-columns:repeat(${sticker ? 3 : 2},1fr);gap:${sticker ? '6mm' : '8mm'};padding:${sticker ? '0' : '0'}}
.card{border:1px dashed #bbb;border-radius:6mm;padding:${sticker ? '5mm' : '8mm 7mm'};text-align:center;break-inside:avoid;page-break-inside:avoid}
.card .nm{font-weight:800;font-size:${sticker ? '11pt' : '16pt'};margin-bottom:${sticker ? '1mm' : '3mm'};display:flex;gap:2mm;align-items:center;justify-content:center}
.card .nm img{width:${sticker ? '6mm' : '9mm'};height:${sticker ? '6mm' : '9mm'};border-radius:2mm;object-fit:cover}
.card .cta{font-size:${sticker ? '9pt' : '13pt'};font-weight:700;color:${v.theme_color};margin-bottom:2mm}
.card svg{width:${sticker ? '38mm' : '58mm'};height:${sticker ? '38mm' : '58mm'};display:block;margin:0 auto}
.card .tb{font-size:${sticker ? '10pt' : '15pt'};font-weight:800;margin-top:2mm}
.card .lg{font-size:${sticker ? '6.5pt' : '8.5pt'};color:#555;margin-top:2mm}
.card .by{font-size:${sticker ? '6pt' : '7.5pt'};color:#888;margin-top:2mm;display:flex;gap:1mm;align-items:center;justify-content:center}
.card .by svg{width:3.5mm;height:3.5mm;margin:0}
</style></head><body>
<div class="bar"><button onclick="print()">Print</button><span>${cards.length} cards · ${sticker ? 'stickers, 3 per row' : 'table tents, 2 per row (fold or put in an acrylic stand)'} · print on A4 card stock</span></div>
<div class="sheet">
${cards.map(
  (t) => html`<div class="card">
  <div class="nm">${logoUrl ? html`<img src="${logoUrl}" alt="">` : ''}${v.name}</div>
  <div class="cta">Scan for the menu</div>
  ${raw(t.svg)}
  <div class="tb">${t.label}</div>
  ${sticker ? '' : html`<div class="lg">English · Filipino · 한국어 · 中文 · 日本語</div>`}
  <div class="by">${LOGO} Menu by Outlive Food · outlivefood.com</div>
</div>`
)}
</div></body></html>`;
}

export function analyticsPage({ days, fb = [], total, tableRows, byHour, dayRows, top, langRows }) {
  const maxH = Math.max(1, ...byHour);
  const maxD = Math.max(1, ...dayRows.map((d) => d.n));
  const maxT = Math.max(1, ...tableRows.map((r) => r.n));
  const maxI = Math.max(1, ...top.map((r) => r.n));
  const hourLabel = (h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`);
  return html`
<div class="row"><h1 style="font-size:2rem;margin:0">Analytics</h1><span class="spacer"></span>
  ${[7, 30, 90].map((d) => html`<a class="btn small ${d === days ? 'dark' : 'ghost'}" href="?days=${d}">${d} days</a>`)}
</div>
<p class="muted">${total} menu opens in the last ${days} days. Times are Philippine time.</p>
<div class="card" style="margin:16px 0"><h3>Menu opens per day</h3>
  <div class="bars">${dayRows.map((d) => html`<div class="b" style="height:${(d.n / maxD) * 100}%" title="${d.date}: ${d.n}"></div>`)}</div>
  <div class="bar-labels"><span style="text-align:left">${dayRows[0] && dayRows[0].date}</span><span style="text-align:right">${dayRows.length && dayRows[dayRows.length - 1].date}</span></div>
</div>
<div class="card" style="margin:16px 0"><h3>Busiest hours</h3>
  <div class="bars">${byHour.map((n, h) => html`<div class="b" style="height:${(n / maxH) * 100}%" title="${hourLabel(h)}: ${n}"></div>`)}</div>
  <div class="bar-labels">${byHour.map((_, h) => html`<span>${h % 3 === 0 ? hourLabel(h) : ''}</span>`)}</div>
</div>
<div class="grid2" style="gap:16px">
  <div class="card"><h3>By table</h3>${tableRows.length ? tableRows.map((r) => html`<div class="hbar"><span>${r.label}</span><div class="track"><div class="fill" style="width:${(r.n / maxT) * 100}%"></div></div><b>${r.n}</b></div>`) : html`<p class="muted">No scans yet.</p>`}</div>
  <div class="card"><h3>Most viewed dishes</h3>${top.length ? top.map((r) => html`<div class="hbar"><span>${r.name}</span><div class="track"><div class="fill" style="width:${(r.n / maxI) * 100}%"></div></div><b>${r.n}</b></div>`) : html`<p class="muted">Guests tap a dish to see more. Those taps show here.</p>`}</div>
</div>
<div class="card" style="margin-top:16px"><h3>Guest feedback</h3>
  ${fb.length
    ? html`<p><b style="font-size:1.6rem">${(fb.reduce((a, f) => a + f.rating, 0) / fb.length).toFixed(1)} ★</b> <span class="muted">average from ${fb.length} rating${fb.length > 1 ? 's' : ''}</span></p>
      <div class="hbar-wrap">${[5, 4, 3, 2, 1].map((n) => { const k = fb.filter((f) => f.rating === n).length; return html`<div class="hbar"><span>${n} ★</span><div class="track"><div class="fill" style="width:${(k / fb.length) * 100}%"></div></div><b>${k}</b></div>`; })}</div>
      ${fb.filter((f) => f.comment).slice(0, 20).map((f) => html`<div style="border-top:1px solid var(--line);padding:10px 0"><b>${'★'.repeat(f.rating)}</b> <span class="muted small">${f.label || 'Menu link'} · ${new Date(f.created_at + 8 * 3600000).toISOString().slice(0, 16).replace('T', ' ')}${f.lang && f.lang !== 'en' ? ` · ${(LANGUAGES[f.lang] || {}).label}` : ''}</span><p style="margin:4px 0 0">${f.comment}</p></div>`)}`
    : html`<p class="muted">Guests can rate their visit at the bottom of your menu. Ratings and comments show here, and only you see them.</p>`}
</div>
${langRows.length > 1 ? html`<div class="card" style="margin-top:16px"><h3>Languages used</h3>${langRows.map(([l, n]) => html`<span class="tag" style="margin-right:6px">${(LANGUAGES[l] || { label: l }).label}: ${n}</span>`)}</div>` : ''}`;
}

export function printMenu({ v, categories, qr, base, logoUrl }) {
  const color = /^#[0-9a-f]{6}$/i.test(v.theme_color || '') ? v.theme_color : '#E4572E';
  return html`<!doctype html><html><head><meta charset="utf-8"><title>Menu · ${v.name}</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box}body{margin:0;font-family:"Iowan Old Style","Palatino Linotype",Georgia,serif;color:#1b1b1f}
.bar{padding:12px;background:#fff8f0;border-bottom:1px solid #e9e2d8;display:flex;gap:10px;align-items:center;font-family:system-ui,sans-serif}
.bar button{background:${raw(color)};color:#fff;border:0;border-radius:99px;padding:9px 18px;font-weight:700;cursor:pointer}
@media print{.bar{display:none}}
.page{max-width:780px;margin:0 auto;padding:28px}
header{display:flex;align-items:center;gap:16px;border-bottom:2px solid ${raw(color)};padding-bottom:14px}
header img{width:64px;height:64px;border-radius:12px;object-fit:cover}
h1{font-size:2.2rem;margin:0}.tag{color:#666;margin:4px 0 0;font-style:italic}
.cols{columns:2;column-gap:36px;margin-top:20px}
section{break-inside:avoid;margin-bottom:18px}
h2{font-size:1.15rem;text-transform:uppercase;letter-spacing:.12em;color:${raw(color)};margin:0 0 6px}
.when{font:italic .8rem system-ui,sans-serif;color:#777;margin:-4px 0 6px}
.it{margin:0 0 9px;break-inside:avoid}.it div{display:flex;gap:8px;align-items:baseline}
.it b{font-size:1rem}.it .dots{flex:1;border-bottom:1px dotted #bbb;transform:translateY(-4px)}
.it span.p{font-weight:700}.it p{margin:1px 0 0;font:.78rem/1.35 system-ui,sans-serif;color:#555}
footer{display:flex;gap:16px;align-items:center;border-top:1px solid #ddd;margin-top:12px;padding-top:14px;font:.85rem system-ui,sans-serif;color:#444;break-inside:avoid}
footer svg{width:110px;height:110px}
</style></head><body>
<div class="bar"><button onclick="print()">Print or save as PDF</button><span>A4, two columns. Short descriptions keep it to one or two pages.</span></div>
<div class="page">
<header>${logoUrl ? html`<img src="${logoUrl}" alt="">` : ''}<div><h1>${v.name}</h1>${v.tagline ? html`<p class="tag">${v.tagline}</p>` : ''}</div></header>
<div class="cols">${categories.map((c) => html`<section><h2>${c.name}</h2>${c.available_from && c.available_to ? html`<p class="when">Served ${c.available_from}–${c.available_to}</p>` : ''}${c.items.map((i) => html`<div class="it"><div><b>${i.name}</b><span class="dots"></span><span class="p">${i.price_cents ? formatPeso(i.price_cents) : ''}</span></div>${parseJSON(i.details, {}).source_description || i.description ? html`<p>${String(parseJSON(i.details, {}).source_description || i.description).slice(0, 110)}</p>` : ''}</div>`)}</section>`)}</div>
<footer>${raw(qr)}<div><b>Scan for photos, allergens and our menu in English, Filipino, 한국어, 中文 and 日本語</b><br>${base.replace(/^https?:\/\//, '')}/m/${v.slug}${v.wifi_name ? html`<br>Wi-Fi: ${v.wifi_name}` : ''}</div></footer>
</div></body></html>`;
}
