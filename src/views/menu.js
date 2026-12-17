// The guest-facing menu that opens when a table QR is scanned.
// One self-contained HTML response (inline CSS and JS) so it opens fast on mobile data.
import { html, raw } from 'hono/html';
import { LANGUAGES, TAGS, formatPeso, fmtTime, isAvailableNow, safeUrl } from '../lib.js';

const UI = {
  en: { search: 'Search the menu', all: 'All', soldOut: 'Sold out', info: 'Info', wifi: 'Wi-Fi', password: 'Password', copy: 'Copy', copied: 'Copied', hours: 'Hours', directions: 'Directions', call: 'Call', review: 'Enjoyed it? Leave us a Google review', availableFrom: 'Served', table: 'Table', textSize: 'Text size', noResults: 'No dishes match.', menuBy: 'Menu by', empty: 'The menu is being prepared. Please ask the staff.' },
  fil: { search: 'Hanapin sa menu', all: 'Lahat', soldOut: 'Ubos na', info: 'Impormasyon', wifi: 'Wi-Fi', password: 'Password', copy: 'Kopyahin', copied: 'Nakopya', hours: 'Oras', directions: 'Direksyon', call: 'Tumawag', review: 'Nagustuhan mo? Mag-iwan ng Google review', availableFrom: 'Inihahain', table: 'Mesa', textSize: 'Laki ng teksto', noResults: 'Walang tugma.', menuBy: 'Menu ng', empty: 'Inihahanda pa ang menu. Magtanong sa staff.' },
  ko: { search: '메뉴 검색', all: '전체', soldOut: '품절', info: '정보', wifi: '와이파이', password: '비밀번호', copy: '복사', copied: '복사됨', hours: '영업시간', directions: '길찾기', call: '전화', review: '맛있게 드셨나요? 구글 리뷰를 남겨주세요', availableFrom: '제공 시간', table: '테이블', textSize: '글자 크기', noResults: '일치하는 메뉴가 없습니다.', menuBy: 'Menu by', empty: '메뉴 준비 중입니다. 직원에게 문의하세요.' },
  zh: { search: '搜索菜单', all: '全部', soldOut: '售罄', info: '信息', wifi: 'Wi-Fi', password: '密码', copy: '复制', copied: '已复制', hours: '营业时间', directions: '导航', call: '致电', review: '喜欢吗？请在 Google 上留下评价', availableFrom: '供应时间', table: '桌号', textSize: '字体大小', noResults: '没有匹配的菜品。', menuBy: 'Menu by', empty: '菜单准备中，请咨询服务员。' },
  ja: { search: 'メニューを検索', all: 'すべて', soldOut: '売り切れ', info: '店舗情報', wifi: 'Wi-Fi', password: 'パスワード', copy: 'コピー', copied: 'コピーしました', hours: '営業時間', directions: '地図', call: '電話', review: 'お気に召しましたか？Googleレビューをお願いします', availableFrom: '提供時間', table: 'テーブル', textSize: '文字サイズ', noResults: '該当する料理がありません。', menuBy: 'Menu by', empty: 'メニュー準備中です。スタッフにお尋ねください。' },
};

export function guestMenu({ v, table, categories, lang, langs, tr, plan, logoUrl, pathBase }) {
  const t = UI[lang] || UI.en;
  const color = /^#[0-9a-f]{6}$/i.test(v.theme_color || '') ? v.theme_color : '#E4572E';
  const usedTags = new Set();
  for (const c of categories) for (const i of c.items) for (const tag of String(i.tags || '').split(',')) if (TAGS[tag]) usedTags.add(tag);
  const hasInfo = v.hours || v.address || v.wifi_name || v.phone || v.messenger || v.viber || v.instagram || v.facebook;
  const map = safeUrl(v.map_url) || (v.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.name + ', ' + v.address)}` : '');
  const visible = categories.filter((c) => c.items.length);

  return html`<!doctype html>
<html lang="${lang === 'fil' ? 'fil' : lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${v.name} · Menu</title>
<meta name="description" content="${v.tagline || `Menu of ${v.name}`}">
<meta name="theme-color" content="${color}">
<meta name="robots" content="${table ? 'noindex' : 'index'}">
<link rel="icon" href="${logoUrl || '/favicon.svg'}">
<style>
:root{--c:${raw(color)};--ink:#1b1b1f;--mut:#66625e;--line:#ece6de;--bg:#fbf8f4;--fs:18px}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font:var(--fs)/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;color:var(--ink);background:var(--bg);padding-bottom:env(safe-area-inset-bottom)}
body.big{--fs:21px}
a{color:var(--c)}button{font:inherit;color:inherit}
.hd{background:#fff;padding:18px 16px 14px;border-bottom:1px solid var(--line)}
.hd-top{display:flex;gap:14px;align-items:center}
.logo{width:56px;height:56px;border-radius:14px;object-fit:cover;background:var(--bg);flex:none}
.hd h1{font-size:1.45em;line-height:1.15;margin:0}
.hd p{margin:2px 0 0;color:var(--mut);font-size:.88em}
.tbl{display:inline-block;margin-top:6px;font-size:.78em;font-weight:700;background:var(--c);color:#fff;padding:2px 10px;border-radius:99px}
.tools{display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap}
.langs{display:flex;gap:6px;overflow-x:auto;flex:1}
.langs a{white-space:nowrap;text-decoration:none;color:var(--ink);border:1.5px solid var(--line);border-radius:99px;padding:4px 12px;font-size:.8em;font-weight:600;background:#fff}
.langs a.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.ts{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:4px 12px;font-weight:700;font-size:.8em;cursor:pointer}
.sticky{position:sticky;top:0;z-index:5;background:var(--bg);padding:10px 16px 0;border-bottom:1px solid var(--line)}
.search{width:100%;padding:11px 14px;font-size:.95em;border:1.5px solid var(--line);border-radius:12px;background:#fff}
.search:focus{outline:none;border-color:var(--c)}
.cats,.chips{display:flex;gap:8px;overflow-x:auto;padding:10px 0;scrollbar-width:none}
.cats::-webkit-scrollbar,.chips::-webkit-scrollbar{display:none}
.cats a{white-space:nowrap;text-decoration:none;color:var(--ink);font-weight:650;font-size:.88em;padding:6px 2px;border-bottom:3px solid transparent}
.cats a.on{border-color:var(--c);color:var(--c)}
.chips{padding-top:0}
.chip{white-space:nowrap;border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:4px 11px;font-size:.78em;font-weight:600;cursor:pointer}
.chip.on{background:var(--c);border-color:var(--c);color:#fff}
main{padding:0 16px 30px;max-width:760px;margin:0 auto}
.cat{scroll-margin-top:150px}
.cat h2{font-size:1.2em;margin:26px 0 4px}
.cat .when{color:var(--mut);font-size:.8em;margin:0 0 6px}
.cat.closed .it{opacity:.55}
.it{display:flex;gap:14px;padding:14px 0;border-bottom:1px solid var(--line);cursor:pointer;align-items:flex-start}
.it .tx{flex:1;min-width:0}
.it h3{font-size:1em;margin:0;line-height:1.3}
.it .d{color:var(--mut);font-size:.86em;margin:4px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.it.open .d{-webkit-line-clamp:unset;display:block}
.it .pr{font-weight:750;margin-top:6px}
.it img{width:96px;height:96px;border-radius:14px;object-fit:cover;flex:none;background:#eee}
.it.open img{width:100%;height:auto;max-height:340px;order:-1}
.it.open{flex-direction:column}
.tg{display:inline-block;font-size:.68em;font-weight:700;border-radius:6px;padding:1px 6px;margin:6px 4px 0 0;background:#f2ede6;color:#4a4642}
.tg.bestseller{background:#fff1d6;color:#8a5a00}.tg.spicy{background:#fde3dc;color:#a8321a}.tg.vegetarian,.tg.vegan{background:#e3f3e8;color:#1f6b3f}
.so{opacity:.5}.so .pr::after{content:" · ${raw(JSON.stringify(t.soldOut).slice(1, -1))}";color:#b3261e;font-weight:700}
.none{color:var(--mut);text-align:center;padding:30px 0}
.info{background:#fff;border:1px solid var(--line);border-radius:16px;padding:6px 16px;margin:30px 0 0}
.info h2{font-size:1.1em;margin:12px 0 4px}
.row{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid var(--line);font-size:.92em;align-items:center}
.row:last-child{border-bottom:0}
.row b{font-weight:650}
.row .v{text-align:right;color:var(--mut);white-space:pre-line}
.btns{display:flex;gap:8px;flex-wrap:wrap;padding:12px 0}
.b{flex:1;min-width:120px;text-align:center;text-decoration:none;border-radius:12px;padding:11px;font-weight:650;font-size:.88em;background:var(--bg);color:var(--ink);border:1.5px solid var(--line)}
.b.p{background:var(--c);border-color:var(--c);color:#fff}
.cp{border:0;background:var(--c);color:#fff;border-radius:8px;padding:3px 10px;font-size:.8em;font-weight:700;cursor:pointer;margin-left:6px}
.ft{text-align:center;color:var(--mut);font-size:.78em;padding:22px 0 8px}
.ft a{color:var(--mut)}
</style>
</head>
<body>
<header class="hd">
  <div class="hd-top">
    ${logoUrl ? html`<img class="logo" src="${logoUrl}" alt="" width="56" height="56">` : ''}
    <div>
      <h1>${v.name}</h1>
      ${v.tagline ? html`<p>${v.tagline}</p>` : ''}
      ${table ? html`<span class="tbl">${table.label}</span>` : ''}
    </div>
  </div>
  <div class="tools">
    ${langs.length > 1
      ? html`<nav class="langs" aria-label="Language">${langs.map((l) => html`<a href="${pathBase}?lang=${l}" class="${l === lang ? 'on' : ''}" hreflang="${l}">${LANGUAGES[l].native}</a>`)}</nav>`
      : html`<span style="flex:1"></span>`}
    <button class="ts" id="ts" aria-label="${t.textSize}" title="${t.textSize}">A<span style="font-size:1.25em">A</span></button>
  </div>
</header>
<div class="sticky">
  <input class="search" id="q" type="search" placeholder="${t.search}" aria-label="${t.search}" autocomplete="off">
  ${visible.length > 1 ? html`<nav class="cats" id="cats">${visible.map((c) => html`<a href="#c${c.id}" data-c="${c.id}">${tr(c, 'name')}</a>`)}${hasInfo ? html`<a href="#info">${t.info}</a>` : ''}</nav>` : ''}
  ${usedTags.size ? html`<div class="chips" id="chips">${[...usedTags].map((tag) => html`<button class="chip" data-tag="${tag}">${TAGS[tag].icon} ${TAGS[tag].label}</button>`)}</div>` : ''}
</div>
<main>
  ${visible.length ? '' : html`<p class="none">${t.empty}</p>`}
  ${visible.map((c) => {
    const timed = c.available_from && c.available_to;
    const open = isAvailableNow(c);
    return html`<section class="cat ${open ? '' : 'closed'}" id="c${c.id}">
      <h2>${tr(c, 'name')}</h2>
      ${timed ? html`<p class="when">${t.availableFrom} ${fmtTime(c.available_from)} – ${fmtTime(c.available_to)}</p>` : ''}
      ${c.items.map((i) => {
        const tags = String(i.tags || '').split(',').filter((x) => TAGS[x]);
        return html`<article class="it ${i.sold_out ? 'so' : ''}" data-i="${i.id}" data-tags="${tags.join(' ')}" data-s="${(i.name + ' ' + tr(i, 'name') + ' ' + (i.description || '')).toLowerCase()}">
          <div class="tx">
            <h3>${tr(i, 'name')}</h3>
            ${tr(i, 'description') ? html`<p class="d">${tr(i, 'description')}</p>` : ''}
            ${tags.map((x) => html`<span class="tg ${x}">${TAGS[x].icon} ${TAGS[x].label}</span>`)}
            <div class="pr">${i.price_cents ? formatPeso(i.price_cents) : ''}</div>
          </div>
          ${i.image_id ? html`<img src="/img/${i.image_id}" alt="" loading="lazy" width="96" height="96">` : ''}
        </article>`;
      })}
    </section>`;
  })}
  <p class="none" id="nores" hidden>${t.noResults}</p>

  ${hasInfo || v.google_review_url
    ? html`<section class="info" id="info">
    <h2>${t.info}</h2>
    ${v.wifi_name
      ? html`<div class="row"><b>${t.wifi}</b><span class="v">${v.wifi_name}${v.wifi_password ? html`<br>${t.password}: <span id="wp">${v.wifi_password}</span><button class="cp" id="cp" data-ok="${t.copied}">${t.copy}</button>` : ''}</span></div>`
      : ''}
    ${v.hours ? html`<div class="row"><b>${t.hours}</b><span class="v">${v.hours}</span></div>` : ''}
    ${v.address ? html`<div class="row"><b>📍</b><span class="v">${v.address}</span></div>` : ''}
    <div class="btns">
      ${map ? html`<a class="b" href="${map}" target="_blank" rel="noopener">${t.directions}</a>` : ''}
      ${v.phone ? html`<a class="b" href="tel:${String(v.phone).replace(/[^+\d]/g, '')}">${t.call}</a>` : ''}
      ${safeUrl(v.messenger) ? html`<a class="b" href="${safeUrl(v.messenger)}" target="_blank" rel="noopener">Messenger</a>` : ''}
      ${v.viber ? html`<a class="b" href="viber://chat?number=${encodeURIComponent(String(v.viber).replace(/[^+\d]/g, ''))}">Viber</a>` : ''}
      ${safeUrl(v.instagram) ? html`<a class="b" href="${safeUrl(v.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}
      ${safeUrl(v.facebook) ? html`<a class="b" href="${safeUrl(v.facebook)}" target="_blank" rel="noopener">Facebook</a>` : ''}
    </div>
    ${safeUrl(v.google_review_url) ? html`<div class="btns"><a class="b p" href="${safeUrl(v.google_review_url)}" target="_blank" rel="noopener">⭐ ${t.review}</a></div>` : ''}
  </section>`
    : ''}
  <p class="ft">${plan.branding ? html`${t.menuBy} <a href="/?ref=menu">Outlive Food</a> · ` : ''}<a href="/?ref=menu">outlivefood.com</a></p>
</main>
<script>
(function(){
var V=${v.id},b=document.body,seen={};
try{if(localStorage.getItem('of_big')==='1')b.classList.add('big')}catch(e){}
document.getElementById('ts').onclick=function(){b.classList.toggle('big');try{localStorage.setItem('of_big',b.classList.contains('big')?'1':'0')}catch(e){}};
var items=[].slice.call(document.querySelectorAll('.it')),q=document.getElementById('q'),tag=null,nores=document.getElementById('nores');
function filter(){var s=(q.value||'').trim().toLowerCase(),n=0;
items.forEach(function(el){var ok=(!s||el.dataset.s.indexOf(s)>=0)&&(!tag||(' '+el.dataset.tags+' ').indexOf(' '+tag+' ')>=0);el.hidden=!ok;if(ok)n++});
document.querySelectorAll('.cat').forEach(function(c){c.hidden=!c.querySelector('.it:not([hidden])')});nores.hidden=n>0}
q.addEventListener('input',filter);
document.querySelectorAll('.chip').forEach(function(c){c.onclick=function(){tag=tag===c.dataset.tag?null:c.dataset.tag;document.querySelectorAll('.chip').forEach(function(x){x.classList.toggle('on',x.dataset.tag===tag)});filter()}});
items.forEach(function(el){el.onclick=function(){el.classList.toggle('open');var id=el.dataset.i;if(!seen[id]){seen[id]=1;var d=JSON.stringify({v:V,i:+id});if(navigator.sendBeacon)navigator.sendBeacon('/api/view',new Blob([d],{type:'application/json'}));else fetch('/api/view',{method:'POST',body:d,headers:{'content-type':'application/json'},keepalive:true})}}});
var cp=document.getElementById('cp');if(cp)cp.onclick=function(){navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('wp').textContent).then(function(){cp.textContent=cp.dataset.ok})};
var cats=document.querySelectorAll('#cats a[data-c]');if(cats.length&&'IntersectionObserver'in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){cats.forEach(function(a){var on=a.dataset.c===e.target.id.slice(1);a.classList.toggle('on',on);if(on)a.scrollIntoView({block:'nearest',inline:'center'})})}})},{rootMargin:'-45% 0px -50% 0px'});document.querySelectorAll('.cat').forEach(function(s){io.observe(s)})}
})();
</script>
</body>
</html>`;
}
