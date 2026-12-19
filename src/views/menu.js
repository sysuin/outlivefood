// The guest-facing menu that opens when a table QR is scanned.
// One self-contained HTML response (inline CSS and JS) so it opens fast on mobile data.
import { html, raw } from 'hono/html';
import { LANGUAGES, TAGS, formatPeso, fmtTime, isAvailableNow, parseJSON, safeUrl } from '../lib.js';

const UI = {
  en: { rate: 'How was everything?', rateSub: 'Your feedback goes straight to the owner.', commentPh: 'Anything we could do better? (optional)', send: 'Send', thanks: 'Thank you! We read every message.', reviewAsk: 'Would you share it on Google too?', special: 'Today', search: 'Search dishes and drinks', soldOut: 'Sold out', info: 'Info', wifi: 'Wi-Fi', password: 'Password', copy: 'Copy', copied: 'Copied', hours: 'Hours', directions: 'Directions', call: 'Call', review: 'Enjoyed it? Leave us a Google review', availableFrom: 'Served', table: 'Table', textSize: 'Text size', noResults: 'No dishes match.', menuBy: 'Menu by', empty: 'The menu is being prepared. Please ask the staff.', picks: 'Must-try', tastes: 'Tastes like', portion: 'Portion', pairs: 'Goes well with', allergens: 'Allergens', spice: 'Spice', about: 'About this dish', illustrative: 'Illustrative image', close: 'Close', language: 'Language', allergyNote: 'Have an allergy? Please tell our staff.', notNow: 'Not served right now', spiceLv: ['Not spicy', 'Mild', 'Medium', 'Hot'] },
  fil: { rate: 'Kumusta ang lahat?', rateSub: 'Diretso sa may-ari ang iyong feedback.', commentPh: 'May maipapayo ka ba? (opsyonal)', send: 'Ipadala', thanks: 'Salamat! Binabasa namin ang bawat mensahe.', reviewAsk: 'Ibahagi mo rin ba sa Google?', special: 'Ngayon', search: 'Hanapin ang pagkain at inumin', soldOut: 'Ubos na', info: 'Impormasyon', wifi: 'Wi-Fi', password: 'Password', copy: 'Kopyahin', copied: 'Nakopya', hours: 'Oras', directions: 'Direksyon', call: 'Tumawag', review: 'Nagustuhan mo? Mag-iwan ng Google review', availableFrom: 'Inihahain', table: 'Mesa', textSize: 'Laki ng teksto', noResults: 'Walang tugma.', menuBy: 'Menu ng', empty: 'Inihahanda pa ang menu. Magtanong sa staff.', picks: 'Dapat subukan', tastes: 'Lasa', portion: 'Dami', pairs: 'Bagay kasama ng', allergens: 'Allergens', spice: 'Anghang', about: 'Tungkol sa ulam', illustrative: 'Larawan para sa ilustrasyon', close: 'Isara', language: 'Wika', allergyNote: 'May allergy? Sabihan ang aming staff.', notNow: 'Hindi inihahain ngayon', spiceLv: ['Hindi maanghang', 'Bahagyang anghang', 'Katamtamang anghang', 'Maanghang'] },
  ko: { rate: '식사는 어떠셨나요?', rateSub: '의견은 사장님께 바로 전달됩니다.', commentPh: '개선할 점이 있을까요? (선택)', send: '보내기', thanks: '감사합니다! 모든 의견을 읽고 있어요.', reviewAsk: '구글에도 리뷰를 남겨주시겠어요?', special: '오늘의 소식', search: '메뉴 검색', soldOut: '품절', info: '매장 정보', wifi: '와이파이', password: '비밀번호', copy: '복사', copied: '복사됨', hours: '영업시간', directions: '길찾기', call: '전화', review: '맛있게 드셨나요? 구글 리뷰를 남겨주세요', availableFrom: '제공 시간', table: '테이블', textSize: '글자 크기', noResults: '일치하는 메뉴가 없습니다.', menuBy: 'Menu by', empty: '메뉴 준비 중입니다. 직원에게 문의하세요.', picks: '추천 메뉴', tastes: '맛', portion: '양', pairs: '함께 즐기기 좋은 메뉴', allergens: '알레르기 유발 성분', spice: '맵기', about: '메뉴 이야기', illustrative: '이미지는 연출된 예시입니다', close: '닫기', language: '언어', allergyNote: '알레르기가 있으시면 직원에게 알려주세요.', notNow: '지금은 제공되지 않습니다', spiceLv: ['안 매움', '약간 매움', '보통 매움', '매움'] },
  zh: { rate: '用餐体验如何？', rateSub: '您的反馈会直接发送给店主。', commentPh: '有什么可以改进的吗？（选填）', send: '提交', thanks: '谢谢！我们会认真阅读每条留言。', reviewAsk: '愿意也在 Google 上分享吗？', special: '今日', search: '搜索菜品和饮品', soldOut: '售罄', info: '店铺信息', wifi: 'Wi-Fi', password: '密码', copy: '复制', copied: '已复制', hours: '营业时间', directions: '导航', call: '致电', review: '喜欢吗？请在 Google 上留下评价', availableFrom: '供应时间', table: '桌号', textSize: '字体大小', noResults: '没有匹配的菜品。', menuBy: 'Menu by', empty: '菜单准备中，请咨询服务员。', picks: '必点推荐', tastes: '口味', portion: '份量', pairs: '推荐搭配', allergens: '过敏原', spice: '辣度', about: '关于这道菜', illustrative: '图片仅供参考', close: '关闭', language: '语言', allergyNote: '如有过敏，请告知服务员。', notNow: '当前时段不供应', spiceLv: ['不辣', '微辣', '中辣', '特辣'] },
  ja: { rate: 'お食事はいかがでしたか？', rateSub: 'ご意見はオーナーに直接届きます。', commentPh: '改善点があれば教えてください（任意）', send: '送信', thanks: 'ありがとうございます！すべて拝読します。', reviewAsk: 'Googleでもシェアしていただけますか？', special: '本日', search: '料理・ドリンクを検索', soldOut: '売り切れ', info: '店舗情報', wifi: 'Wi-Fi', password: 'パスワード', copy: 'コピー', copied: 'コピーしました', hours: '営業時間', directions: '地図', call: '電話', review: 'お気に召しましたか？Googleレビューをお願いします', availableFrom: '提供時間', table: 'テーブル', textSize: '文字サイズ', noResults: '該当する料理がありません。', menuBy: 'Menu by', empty: 'メニュー準備中です。スタッフにお尋ねください。', picks: 'おすすめ', tastes: '味わい', portion: '量', pairs: '相性の良い一品', allergens: 'アレルゲン', spice: '辛さ', about: 'この料理について', illustrative: '写真はイメージです', close: '閉じる', language: '言語', allergyNote: 'アレルギーのある方はスタッフにお知らせください。', notNow: 'ただいまの時間は提供していません', spiceLv: ['辛くない', 'ピリ辛', '中辛', '辛口'] },
};

const TAG_TR = {
  bestseller: ['Bestseller', 'Pinakamabenta', '인기', '招牌', '人気'],
  spicy: ['Spicy', 'Maanghang', '매운맛', '辣', '辛い'],
  vegetarian: ['Vegetarian', 'Gulay lang', '채식', '素食', 'ベジタリアン'],
  vegan: ['Vegan', 'Vegan', '비건', '纯素', 'ヴィーガン'],
  'gluten-free': ['Gluten-free', 'Walang gluten', '글루텐 프리', '无麸质', 'グルテンフリー'],
  halal: ['Halal', 'Halal', '할랄', '清真', 'ハラール'],
  'contains-nuts': ['Contains nuts', 'May mani', '견과류 함유', '含坚果', 'ナッツ入り'],
  seafood: ['Seafood', 'Pagkaing-dagat', '해산물', '海鲜', 'シーフード'],
};
const ALLERGEN_TR = {
  gluten: ['Gluten', 'Gluten', '글루텐', '麸质', '小麦'],
  dairy: ['Dairy', 'Gatas', '유제품', '乳制品', '乳'],
  egg: ['Egg', 'Itlog', '달걀', '鸡蛋', '卵'],
  peanuts: ['Peanuts', 'Mani', '땅콩', '花生', '落花生'],
  'tree-nuts': ['Tree nuts', 'Nuts', '견과류', '坚果', 'ナッツ類'],
  soy: ['Soy', 'Soya', '대두', '大豆', '大豆'],
  fish: ['Fish', 'Isda', '생선', '鱼', '魚'],
  shellfish: ['Shellfish', 'Lamang-dagat', '갑각류·조개류', '贝类', '甲殻類・貝類'],
  sesame: ['Sesame', 'Linga', '참깨', '芝麻', 'ごま'],
};
const LI = { en: 0, fil: 1, ko: 2, zh: 3, ja: 4 };
const TAG_ICON = { bestseller: '★', spicy: '🌶', vegetarian: '🌿', vegan: '🌱', 'gluten-free': 'GF', halal: '☪', 'contains-nuts': '🥜', seafood: '🦐' };

// JSON inside <script> must not be able to close the tag.
const safeJson = (o) => raw(JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ''));

export function guestMenu({ v, table, categories, lang, langs, tr, plan, logoUrl, coverUrl, pathBase }) {
  const t = UI[lang] || UI.en;
  const li = LI[lang] || 0;
  const tagName = (x) => (TAG_TR[x] ? TAG_TR[x][li] : TAGS[x].label);
  const color = /^#[0-9a-f]{6}$/i.test(v.theme_color || '') ? v.theme_color : '#E4572E';
  const usedTags = new Set();
  for (const c of categories) for (const i of c.items) for (const tag of String(i.tags || '').split(',')) if (TAGS[tag]) usedTags.add(tag);
  const hasInfo = v.hours || v.address || v.wifi_name || v.phone || v.messenger || v.viber || v.instagram || v.facebook;
  const map = safeUrl(v.map_url) || (v.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.name + ', ' + v.address)}` : '');
  const visible = categories.filter((c) => c.items.length);

  // Everything the dish sheet needs, in the guest's language.
  const byName = new Map();
  for (const c of visible) for (const i of c.items) byName.set(i.name.toLowerCase(), i.id);
  const data = {};
  for (const c of visible) {
    const open = isAvailableNow(c);
    for (const i of c.items) {
      const d = parseJSON(i.details, {});
      const trx = (parseJSON(i.translations, {})[lang]) || {};
      const pick = (k) => (lang !== 'en' && trx[k]) || d[k] || '';
      const pairId = d.pairs_with ? byName.get(String(d.pairs_with).toLowerCase()) : null;
      data[i.id] = {
        n: tr(i, 'name'),
        d: tr(i, 'description') || '',
        p: i.price_cents ? formatPeso(i.price_cents) : '',
        img: i.image_id ? `/img/${i.image_id}` : '',
        ai: i.image_ai ? 1 : 0,
        tags: String(i.tags || '').split(',').filter((x) => TAGS[x]).map((x) => [x, (TAG_ICON[x] || '') + ' ' + tagName(x)]),
        taste: pick('taste'),
        portion: pick('portion'),
        story: pick('story'),
        pair: pairId && pairId !== i.id ? pairId : null,
        spice: Number(d.spice) || 0,
        al: (d.allergens || []).filter((a) => ALLERGEN_TR[a]).map((a) => ALLERGEN_TR[a][li]),
        so: i.sold_out ? 1 : 0,
        closed: open ? 0 : 1,
      };
    }
  }
  let picks = visible.flatMap((c) => c.items).filter((i) => i.image_id && !i.sold_out && String(i.tags || '').includes('bestseller'));
  if (picks.length < 3) picks = [...picks, ...visible.flatMap((c) => c.items).filter((i) => i.image_id && !i.sold_out && !picks.includes(i))].slice(0, 6);
  picks = picks.slice(0, 8);

  return html`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${v.name} · Menu</title>
<meta name="description" content="${v.tagline || `Menu of ${v.name}`}">
<meta name="theme-color" content="${color}">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="${table ? 'noindex' : 'index'}">
${coverUrl ? html`<meta property="og:image" content="${coverUrl}"><link rel="preload" as="image" href="${coverUrl}">` : ''}
<link rel="icon" href="${logoUrl || '/favicon.svg'}">
<style>
:root{--c:${raw(color)};--ink:#17151a;--mut:#6d6862;--line:#ece6df;--bg:#faf7f3;--card:#fff;--soft:#f3eee8;--fs:17px;--r:18px;
--serif:ui-serif,"New York","Iowan Old Style","Palatino Linotype",Georgia,"Noto Serif","Noto Serif CJK KR","Songti SC",serif;
--sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Apple SD Gothic Neo","PingFang SC","Hiragino Sans",sans-serif}
@media (prefers-color-scheme:dark){:root{--ink:#f3efe9;--mut:#a7a099;--line:#2c2926;--bg:#141211;--card:#1d1b19;--soft:#26231f}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;font:var(--fs)/1.5 var(--sans);color:var(--ink);background:var(--bg);padding-bottom:env(safe-area-inset-bottom);-webkit-font-smoothing:antialiased}
body.big{--fs:20px}body.lock{overflow:hidden}
a{color:var(--c)}button{font:inherit;color:inherit;cursor:pointer}
img{display:block}
/* Hero */
.hero{position:relative;min-height:${raw(coverUrl ? '300px' : '210px')};display:flex;flex-direction:column;justify-content:space-between;color:#fff;overflow:hidden;
background:${raw(coverUrl ? '#222' : 'radial-gradient(120% 140% at 10% 0%,color-mix(in srgb,var(--c) 85%,#fff) 0%,var(--c) 45%,color-mix(in srgb,var(--c) 55%,#000) 100%)')}}
.hero>img.cv{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.38) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,.15) 55%,rgba(0,0,0,.78) 100%)}
.hero>*{position:relative;z-index:1}
.htop{display:flex;justify-content:flex-end;gap:8px;padding:calc(12px + env(safe-area-inset-top)) 14px 0}
.pill{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:99px;padding:7px 13px;font-size:.78em;font-weight:700;background:rgba(255,255,255,.2);color:#fff;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.hbot{display:flex;gap:14px;align-items:flex-end;padding:18px 18px 20px;max-width:760px;width:100%;margin:0 auto}
.logo{width:64px;height:64px;border-radius:18px;object-fit:cover;flex:none;box-shadow:0 6px 20px rgba(0,0,0,.3);border:2px solid rgba(255,255,255,.85);background:#fff}
.hero h1{font:700 1.75em/1.08 var(--serif);margin:0;letter-spacing:-.01em;text-shadow:0 2px 14px rgba(0,0,0,.35)}
.hero p{margin:5px 0 0;font-size:.88em;opacity:.92}
.tbl{display:inline-block;margin-top:8px;font-size:.72em;font-weight:800;letter-spacing:.06em;text-transform:uppercase;background:#fff;color:#111;padding:3px 10px;border-radius:99px}
/* Sticky bar */
.bar{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:saturate(1.6) blur(16px);backdrop-filter:saturate(1.6) blur(16px);border-bottom:1px solid var(--line)}
.bar-in{max-width:760px;margin:0 auto;padding:10px 16px 0}
.search{position:relative}
.search input{width:100%;padding:11px 14px 11px 40px;font:inherit;font-size:.92em;border:0;border-radius:14px;background:var(--soft);color:var(--ink)}
.search input:focus{outline:2px solid var(--c)}
.search svg{position:absolute;left:13px;top:50%;transform:translateY(-50%);opacity:.5}
.cats,.chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:10px 0}
.cats::-webkit-scrollbar,.chips::-webkit-scrollbar,.picks::-webkit-scrollbar{display:none}
.cats a{white-space:nowrap;text-decoration:none;color:var(--mut);font-weight:650;font-size:.86em;padding:7px 13px;border-radius:99px;transition:.2s}
.cats a.on{background:var(--ink);color:var(--bg)}
.chips{padding-top:0}
.chip{white-space:nowrap;border:1px solid var(--line);background:var(--card);border-radius:99px;padding:5px 11px;font-size:.76em;font-weight:650}
.chip.on{background:var(--c);border-color:var(--c);color:#fff}
main{max-width:760px;margin:0 auto;padding:0 16px 40px}
/* Specials banner and feedback */
.ann{max-width:760px;margin:12px auto 0;padding:0 16px}
.ann div{display:flex;gap:10px;align-items:center;background:color-mix(in srgb,var(--c) 12%,var(--card));border:1px solid color-mix(in srgb,var(--c) 30%,transparent);border-radius:14px;padding:11px 14px;font-size:.9em;font-weight:600}
.ann b{background:var(--c);color:#fff;border-radius:99px;padding:2px 9px;font-size:.72em;text-transform:uppercase;letter-spacing:.05em;flex:none}
.fb{background:var(--card);border-radius:var(--r);padding:18px;margin:34px 0 0;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.fb h2{font:700 1.2em var(--serif);margin:0}.fb p{color:var(--mut);font-size:.85em;margin:4px 0 10px}
.stars{display:flex;justify-content:center;gap:6px}.stars button{border:0;background:none;font-size:2em;line-height:1;color:var(--line);padding:2px}.stars button.on{color:#f2a541}
.fb textarea{width:100%;margin-top:12px;border:0;border-radius:12px;background:var(--soft);color:var(--ink);padding:10px 12px;font:inherit;font-size:.9em;min-height:70px}
.fb .send{margin-top:10px;border:0;border-radius:12px;background:var(--c);color:#fff;font-weight:700;padding:11px 22px}
/* Picks */
.sec-t{font:700 1.3em/1.2 var(--serif);margin:26px 0 12px;letter-spacing:-.01em}
.picks{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -16px;padding:0 16px 6px;scrollbar-width:none}
.pk{flex:0 0 64%;max-width:260px;scroll-snap-align:start;border:0;padding:0;text-align:left;background:var(--card);border-radius:var(--r);overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.05),0 8px 24px rgba(0,0,0,.06)}
.pk img{width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--soft)}
.pk div{padding:10px 12px 12px}
.pk b{display:block;font-size:.92em;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pk span{color:var(--c);font-weight:750;font-size:.86em}
/* Sections and dishes */
.cat{scroll-margin-top:150px}
.cat h2{font:700 1.3em/1.2 var(--serif);margin:30px 0 2px;letter-spacing:-.01em}
.when{color:var(--mut);font-size:.8em;margin:2px 0 4px}
.cat.closed .it{opacity:.5}
.it{display:flex;gap:14px;width:100%;text-align:left;border:0;background:none;padding:16px 0;border-bottom:1px solid var(--line);align-items:flex-start}
.it:last-child{border-bottom:0}
.it .tx{flex:1;min-width:0}
.it h3{font-size:1em;font-weight:680;margin:0;line-height:1.3}
.it .d{color:var(--mut);font-size:.85em;margin:4px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.it .meta{display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap}
.it .pr{font-weight:750;font-size:.95em}
.ph{position:relative;flex:none}
.ph img{width:104px;height:104px;border-radius:16px;object-fit:cover;background:var(--soft)}
.tg{font-size:.68em;font-weight:700;border-radius:99px;padding:2px 8px;background:var(--soft);color:var(--mut)}
.tg.bestseller{background:#fff1d6;color:#8a5a00}.tg.spicy{background:#fde3dc;color:#a8321a}.tg.vegetarian,.tg.vegan{background:#e3f3e8;color:#1f6b3f}
@media (prefers-color-scheme:dark){.tg.bestseller{background:#3a2e14;color:#f3c66b}.tg.spicy{background:#3b1d16;color:#ff9a80}.tg.vegetarian,.tg.vegan{background:#173023;color:#86d6a4}}
.so-b{position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.72);color:#fff;font-size:.62em;font-weight:800;border-radius:6px;padding:2px 6px;text-transform:uppercase;letter-spacing:.04em}
.it.so h3,.it.so .pr{opacity:.45}.it.so .ph img{filter:grayscale(1);opacity:.6}
.so-t{color:#c0392b;font-size:.72em;font-weight:800;text-transform:uppercase;letter-spacing:.04em}
.none{color:var(--mut);text-align:center;padding:30px 0}
/* Info */
.info{background:var(--card);border-radius:var(--r);padding:6px 18px;margin:34px 0 0;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.info h2{font:700 1.2em var(--serif);margin:14px 0 4px}
.row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);font-size:.9em;align-items:center}
.row:last-of-type{border-bottom:0}
.row .v{text-align:right;color:var(--mut);white-space:pre-line}
.btns{display:flex;gap:8px;flex-wrap:wrap;padding:12px 0}
.b{flex:1;min-width:120px;text-align:center;text-decoration:none;border-radius:14px;padding:12px;font-weight:650;font-size:.86em;background:var(--soft);color:var(--ink)}
.b.p{background:var(--c);color:#fff}
.cp{border:0;background:var(--c);color:#fff;border-radius:8px;padding:3px 10px;font-size:.8em;font-weight:700;margin-left:6px}
.ft{text-align:center;color:var(--mut);font-size:.76em;padding:26px 0 8px}
.ft a{color:var(--mut)}
/* Sheets */
.sheet{position:fixed;inset:0;z-index:50;display:flex;align-items:flex-end;justify-content:center;visibility:hidden}
.sheet.on{visibility:visible}
.sheet .bg{position:absolute;inset:0;background:rgba(10,8,6,.55);opacity:0;transition:opacity .25s}
.sheet.on .bg{opacity:1}
.panel{position:relative;width:100%;max-width:640px;max-height:92vh;overflow-y:auto;background:var(--card);border-radius:24px 24px 0 0;transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.8,.2,1);padding-bottom:calc(24px + env(safe-area-inset-bottom));overscroll-behavior:contain}
.sheet.on .panel{transform:none}
@media (min-width:700px){.sheet{align-items:center}.panel{border-radius:24px}}
.x{position:absolute;top:12px;right:12px;z-index:2;width:38px;height:38px;border-radius:50%;border:0;background:rgba(0,0,0,.5);color:#fff;font-size:1.25em;line-height:1;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.grab{width:40px;height:5px;border-radius:9px;background:var(--line);margin:10px auto 0}
.hero-img{position:relative}
.hero-img img{width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--soft)}
.hero-img small{position:absolute;left:10px;bottom:10px;background:rgba(0,0,0,.55);color:#fff;font-size:.66em;padding:3px 8px;border-radius:99px}
.sc{padding:18px 20px 0}
.sc h2{font:700 1.5em/1.15 var(--serif);margin:0;letter-spacing:-.01em}
.sc .pr{font-size:1.15em;font-weight:750;color:var(--c);margin-top:6px}
.sc .d{margin:12px 0 0;font-size:.98em;line-height:1.6}
.facts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0 0}
.fact{background:var(--soft);border-radius:14px;padding:10px 12px}
.fact b{display:block;font-size:.68em;text-transform:uppercase;letter-spacing:.06em;color:var(--mut);font-weight:750;margin-bottom:2px}
.fact span{font-size:.9em}
.fact.w{grid-column:1/-1}
.chili{letter-spacing:2px}.chili i{font-style:normal;opacity:.22}
.story{margin:16px 0 0;padding:14px 16px;border-left:3px solid var(--c);background:var(--soft);border-radius:0 14px 14px 0;font-size:.92em}
.story b{display:block;font-size:.7em;text-transform:uppercase;letter-spacing:.06em;color:var(--mut);margin-bottom:2px}
.pair{display:flex;gap:12px;align-items:center;width:100%;margin-top:16px;border:1px solid var(--line);background:none;border-radius:16px;padding:10px;text-align:left}
.pair img{width:54px;height:54px;border-radius:12px;object-fit:cover}
.pair small{display:block;color:var(--mut);font-size:.72em;text-transform:uppercase;letter-spacing:.06em;font-weight:700}
.note{color:var(--mut);font-size:.76em;margin:16px 0 0}
.lang-list{padding:22px 20px 8px}
.lang-list h2{font:700 1.3em var(--serif);margin:0 0 12px}
.lang-list a{display:flex;justify-content:space-between;padding:14px 4px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--ink);font-weight:600}
.lang-list a.on::after{content:"✓";color:var(--c);font-weight:800}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
</style>
</head>
<body>
<header class="hero">
  ${coverUrl ? html`<img class="cv" src="${coverUrl}" alt="" fetchpriority="high">` : ''}
  <div class="htop">
    ${langs.length > 1 ? html`<button class="pill" id="lb" aria-label="${t.language}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg>${LANGUAGES[lang].native}</button>` : ''}
    <button class="pill" id="ts" aria-label="${t.textSize}" title="${t.textSize}">A<span style="font-size:1.3em">A</span></button>
  </div>
  <div class="hbot">
    ${logoUrl ? html`<img class="logo" src="${logoUrl}" alt="" width="64" height="64">` : ''}
    <div>
      <h1>${v.name}</h1>
      ${v.tagline ? html`<p>${v.tagline}</p>` : ''}
      ${table ? html`<span class="tbl">${table.label}</span>` : ''}
    </div>
  </div>
</header>
<div class="bar"><div class="bar-in">
  <label class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="${t.search}" aria-label="${t.search}" autocomplete="off"></label>
  ${visible.length > 1 ? html`<nav class="cats" id="cats">${visible.map((c) => html`<a href="#c${c.id}" data-c="${c.id}">${tr(c, 'name')}</a>`)}${hasInfo ? html`<a href="#info">${t.info}</a>` : ''}</nav>` : html`<div style="height:10px"></div>`}
  ${usedTags.size > 1 ? html`<div class="chips" id="chips">${[...usedTags].map((tag) => html`<button class="chip" data-tag="${tag}">${TAG_ICON[tag]} ${tagName(tag)}</button>`)}</div>` : ''}
</div></div>
${v.announcement ? html`<div class="ann"><div><b>${t.special}</b><span>${v.announcement}</span></div></div>` : ''}
<main>
  ${visible.length ? '' : html`<p class="none">${t.empty}</p>`}
  ${picks.length >= 2
    ? html`<section id="picks"><h2 class="sec-t">${t.picks}</h2><div class="picks">${picks.map(
        (i) => html`<button class="pk" data-i="${i.id}"><img src="/img/${i.image_id}" alt="" loading="lazy"><div><b>${tr(i, 'name')}</b><span>${i.price_cents ? formatPeso(i.price_cents) : ''}</span></div></button>`
      )}</div></section>`
    : ''}
  ${visible.map((c) => {
    const timed = c.available_from && c.available_to;
    const open = isAvailableNow(c);
    return html`<section class="cat ${open ? '' : 'closed'}" id="c${c.id}">
      <h2>${tr(c, 'name')}</h2>
      ${timed ? html`<p class="when">${t.availableFrom} ${fmtTime(c.available_from)} – ${fmtTime(c.available_to)}${open ? '' : html` · ${t.notNow}`}</p>` : ''}
      ${c.items.map((i) => {
        const tags = String(i.tags || '').split(',').filter((x) => TAGS[x]);
        const d = data[i.id];
        return html`<button class="it ${i.sold_out ? 'so' : ''}" data-i="${i.id}" data-tags="${tags.join(' ')}" data-s="${(i.name + ' ' + d.n + ' ' + d.d).toLowerCase()}">
          <div class="tx">
            <h3>${d.n}</h3>
            ${d.d ? html`<p class="d">${d.d}</p>` : ''}
            <div class="meta">
              <span class="pr">${d.p}</span>
              ${i.sold_out ? html`<span class="so-t">${t.soldOut}</span>` : ''}
              ${tags.slice(0, 3).map((x) => html`<span class="tg ${x}">${TAG_ICON[x]} ${tagName(x)}</span>`)}
            </div>
          </div>
          ${i.image_id ? html`<span class="ph"><img src="/img/${i.image_id}" alt="" loading="lazy" width="104" height="104">${i.sold_out ? html`<span class="so-b">${t.soldOut}</span>` : ''}</span>` : ''}
        </button>`;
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
  <section class="fb" id="fb">
    <h2>${t.rate}</h2><p>${t.rateSub}</p>
    <div class="stars" role="radiogroup" aria-label="${t.rate}">${[1, 2, 3, 4, 5].map((n) => html`<button data-r="${n}" aria-label="${n}">★</button>`)}</div>
    <div id="fbx" hidden><textarea id="fbc" maxlength="1000" placeholder="${t.commentPh}"></textarea><button class="send" id="fbs">${t.send}</button></div>
    <div id="fbok" hidden><p style="color:var(--ink);font-weight:650;margin-top:12px">${t.thanks}</p>${safeUrl(v.google_review_url) ? html`<p id="fbg" hidden>${t.reviewAsk}<br><a class="b p" style="display:inline-block;margin-top:8px" href="${safeUrl(v.google_review_url)}" target="_blank" rel="noopener">⭐ Google</a></p>` : ''}</div>
  </section>
  <p class="ft">${plan.branding ? html`${t.menuBy} <a href="/?ref=menu">Outlive Food</a>` : html`<a href="/?ref=menu">outlivefood.com</a>`}</p>
</main>

<div class="sheet" id="sh" role="dialog" aria-modal="true" aria-hidden="true"><div class="bg" data-close></div><div class="panel" id="sp"></div></div>
${langs.length > 1
  ? html`<div class="sheet" id="ls" role="dialog" aria-modal="true" aria-hidden="true"><div class="bg" data-close></div><div class="panel"><div class="grab"></div><div class="lang-list"><h2>${t.language}</h2>${langs.map(
      (l) => html`<a href="${pathBase}?lang=${l}" class="${l === lang ? 'on' : ''}" hreflang="${l}" lang="${l}">${LANGUAGES[l].native}</a>`
    )}</div></div></div>`
  : ''}
<script type="application/json" id="md">${safeJson({ v: v.id, tb: table ? table.id : null, t: { tastes: t.tastes, portion: t.portion, pairs: t.pairs, allergens: t.allergens, spice: t.spice, about: t.about, illustrative: t.illustrative, close: t.close, allergyNote: t.allergyNote, soldOut: t.soldOut, notNow: t.notNow, spiceLv: t.spiceLv }, items: data })}</script>
<script>
(function(){
var M=JSON.parse(document.getElementById('md').textContent),T=M.t,b=document.body,seen={},openSheet=null;
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
try{if(localStorage.getItem('of_big')==='1')b.classList.add('big')}catch(e){}
document.getElementById('ts').onclick=function(){b.classList.toggle('big');try{localStorage.setItem('of_big',b.classList.contains('big')?'1':'0')}catch(e){}};
function show(el){if(openSheet&&openSheet!==el)hide(openSheet,true);el.classList.add('on');el.setAttribute('aria-hidden','false');b.classList.add('lock');openSheet=el;if(!history.state||!history.state.sheet)history.pushState({sheet:1},'')}
function hide(el,silent){el.classList.remove('on');el.setAttribute('aria-hidden','true');b.classList.remove('lock');openSheet=null;if(!silent&&history.state&&history.state.sheet)history.back()}
window.addEventListener('popstate',function(){if(openSheet){openSheet.classList.remove('on');openSheet.setAttribute('aria-hidden','true');b.classList.remove('lock');openSheet=null}});
document.querySelectorAll('[data-close]').forEach(function(x){x.onclick=function(){hide(x.closest('.sheet'))}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&openSheet)hide(openSheet)});
var lb=document.getElementById('lb');if(lb)lb.onclick=function(){show(document.getElementById('ls'))};
var sh=document.getElementById('sh'),sp=document.getElementById('sp');
function dish(id){var d=M.items[id];if(!d)return;
var h='<div class="grab"></div><button class="x" data-x aria-label="'+esc(T.close)+'">×</button>';
if(d.img)h+='<div class="hero-img"><img src="'+d.img+'" alt="">'+(d.ai?'<small>'+esc(T.illustrative)+'</small>':'')+'</div>';else h+='<div style="height:30px"></div>';
h+='<div class="sc"><h2>'+esc(d.n)+'</h2><div class="pr">'+esc(d.p)+(d.so?' · <span class="so-t">'+esc(T.soldOut)+'</span>':'')+(d.closed?' · <span class="so-t">'+esc(T.notNow)+'</span>':'')+'</div>';
if(d.tags.length)h+='<div class="meta" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">'+d.tags.map(function(x){return'<span class="tg '+x[0]+'">'+esc(x[1])+'</span>'}).join('')+'</div>';
if(d.d)h+='<p class="d">'+esc(d.d)+'</p>';
var f='';
if(d.taste)f+='<div class="fact w"><b>'+esc(T.tastes)+'</b><span>'+esc(d.taste)+'</span></div>';
if(d.spice>0)f+='<div class="fact"><b>'+esc(T.spice)+'</b><span class="chili">'+'🌶'.repeat(d.spice)+'<i>'+'🌶'.repeat(3-d.spice)+'</i></span> <span>'+esc(T.spiceLv[d.spice])+'</span></div>';
if(d.portion)f+='<div class="fact"><b>'+esc(T.portion)+'</b><span>'+esc(d.portion)+'</span></div>';
if(d.al.length)f+='<div class="fact w"><b>'+esc(T.allergens)+'</b><span>'+esc(d.al.join(' · '))+'</span></div>';
if(f)h+='<div class="facts">'+f+'</div>';
if(d.story)h+='<div class="story"><b>'+esc(T.about)+'</b>'+esc(d.story)+'</div>';
var p=d.pair&&M.items[d.pair];
if(p)h+='<button class="pair" data-pair="'+d.pair+'">'+(p.img?'<img src="'+p.img+'" alt="">':'')+'<span><small>'+esc(T.pairs)+'</small><b>'+esc(p.n)+'</b> <span style="color:var(--c);font-weight:700">'+esc(p.p)+'</span></span></button>';
if(d.al.length||d.story||d.taste)h+='<p class="note">'+esc(T.allergyNote)+'</p>';
h+='</div>';
sp.innerHTML=h;sp.scrollTop=0;
sp.querySelector('[data-x]').onclick=function(){hide(sh)};
var pb=sp.querySelector('[data-pair]');if(pb)pb.onclick=function(){dish(pb.dataset.pair)};
show(sh);
if(!seen[id]){seen[id]=1;var body=JSON.stringify({v:M.v,i:+id});if(navigator.sendBeacon)navigator.sendBeacon('/api/view',new Blob([body],{type:'application/json'}));else fetch('/api/view',{method:'POST',body:body,headers:{'content-type':'application/json'},keepalive:true})}}
document.querySelectorAll('[data-i]').forEach(function(el){el.onclick=function(){dish(el.dataset.i)}});
// Swipe the dish sheet down to close.
var y0=null;sp.addEventListener('touchstart',function(e){y0=sp.scrollTop<=0?e.touches[0].clientY:null},{passive:true});
sp.addEventListener('touchmove',function(e){if(y0===null)return;var dy=e.touches[0].clientY-y0;if(dy>0)sp.style.transform='translateY('+dy+'px)'},{passive:true});
sp.addEventListener('touchend',function(e){if(y0===null)return;var dy=e.changedTouches[0].clientY-y0;sp.style.transform='';y0=null;if(dy>110)hide(sh)});
var items=[].slice.call(document.querySelectorAll('.it')),q=document.getElementById('q'),tag=null,nores=document.getElementById('nores'),pk=document.getElementById('picks');
function filter(){var s=(q.value||'').trim().toLowerCase(),n=0;
items.forEach(function(el){var ok=(!s||el.dataset.s.indexOf(s)>=0)&&(!tag||(' '+el.dataset.tags+' ').indexOf(' '+tag+' ')>=0);el.hidden=!ok;if(ok)n++});
document.querySelectorAll('.cat').forEach(function(c){c.hidden=!c.querySelector('.it:not([hidden])')});if(pk)pk.hidden=!!(s||tag);nores.hidden=n>0}
q.addEventListener('input',filter);
document.querySelectorAll('.chip').forEach(function(c){c.onclick=function(){tag=tag===c.dataset.tag?null:c.dataset.tag;document.querySelectorAll('.chip').forEach(function(x){x.classList.toggle('on',x.dataset.tag===tag)});filter()}});
var rate=0;document.querySelectorAll('.stars button').forEach(function(s){s.onclick=function(){rate=+s.dataset.r;document.querySelectorAll('.stars button').forEach(function(x){x.classList.toggle('on',+x.dataset.r<=rate)});document.getElementById('fbx').hidden=false}});
var fbs=document.getElementById('fbs');if(fbs)fbs.onclick=function(){if(!rate)return;fbs.disabled=true;fetch('/api/feedback',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({v:M.v,t:M.tb,r:rate,c:document.getElementById('fbc').value,l:document.documentElement.lang})}).finally(function(){document.getElementById('fbx').hidden=true;document.querySelector('.stars').style.pointerEvents='none';document.getElementById('fbok').hidden=false;var g=document.getElementById('fbg');if(g)g.hidden=false})};
var cp=document.getElementById('cp');if(cp)cp.onclick=function(){navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('wp').textContent).then(function(){cp.textContent=cp.dataset.ok})};
var cats=document.querySelectorAll('#cats a[data-c]');if(cats.length&&'IntersectionObserver'in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){cats.forEach(function(a){var on=a.dataset.c===e.target.id.slice(1);a.classList.toggle('on',on);if(on)a.scrollIntoView({block:'nearest',inline:'center'})})}})},{rootMargin:'-40% 0px -55% 0px'});document.querySelectorAll('.cat').forEach(function(s){io.observe(s)})}
})();
</script>
</body>
</html>`;
}
