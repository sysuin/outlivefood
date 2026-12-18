import { html, raw } from 'hono/html';

export const LOGO = raw(
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 56 26 10h12l12 46z" fill="#e4572e"/><rect x="10" y="54" width="44" height="5" rx="2.5" fill="#1b1b1f"/><g fill="#fff"><rect x="25" y="22" width="6" height="6" rx="1"/><rect x="33" y="22" width="6" height="6" rx="1"/><rect x="25" y="30" width="6" height="6" rx="1"/><rect x="34" y="31" width="4" height="4" rx="1"/><rect x="23" y="38" width="6" height="6" rx="1"/><rect x="31" y="38" width="4" height="4" rx="1"/><rect x="37" y="38" width="5" height="5" rx="1"/></g></svg>'
);

export function flashBox(flash) {
  return flash ? html`<div class="flash ${flash.type === 'error' ? 'error' : 'ok'}" role="status">${flash.msg}</div>` : '';
}

export function page({ title, description, user, flash, body, admin, active, baseUrl, path }) {
  const desc = description || 'Outlive Food: fast, beautiful QR menus for restaurants, cafes, bars and resorts in the Philippines. One printed QR per table that never changes.';
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:type" content="website">
${baseUrl && path ? html`<link rel="canonical" href="${baseUrl}${path}">` : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/app.css">
<meta name="theme-color" content="#fff8f0">
</head>
<body>
<header class="top">
  <div class="wrap">
    <a class="brand" href="/">${LOGO}<span>Outlive Food</span></a>
    <span class="spacer"></span>
    <nav class="nav">
      ${user
        ? html`<a href="/admin">Dashboard</a><form method="post" action="/logout" style="margin:0"><button class="btn ghost small">Log out</button></form>`
        : html`<a class="hide-sm" href="/features">Features</a><a class="hide-sm" href="/pricing">Pricing</a><a class="hide-sm" href="/m/demo">Live demo</a><a href="/login">Log in</a><a class="btn small" href="/signup">Start free trial</a>`}
    </nav>
  </div>
</header>
${admin ? adminShell({ active, flash, body }) : html`${flash ? html`<div class="wrap">${flashBox(flash)}</div>` : ''}${body}`}
${admin ? '' : footer()}
${admin ? html`<script src="/admin.js" defer></script>` : ''}
</body>
</html>`;
}

function adminShell({ active, flash, body }) {
  const links = [
    ['dashboard', '/admin', 'Dashboard'],
    ['menu', '/admin/menu', 'Menu'],
    ['tables', '/admin/tables', 'Tables & QR'],
    ['analytics', '/admin/analytics', 'Analytics'],
    ['venue', '/admin/venue', 'Venue settings'],
  ];
  return html`<div class="admin">
  <nav class="side">${links.map(([k, href, label]) => html`<a href="${href}" class="${k === active ? 'on' : ''}">${label}</a>`)}</nav>
  <main class="main">${flashBox(flash)}${body}</main>
</div>`;
}

function footer() {
  return html`<footer class="footer">
  <div class="wrap row">
    <span>${LOGO} </span>
    <span>© ${new Date().getFullYear()} Outlive Food · Menus that outlive the paper · Made for the Philippines</span>
    <span class="spacer"></span>
    <a href="/features">Features</a> <a href="/pricing">Pricing</a> <a href="/demo">Book a demo</a> <a href="/privacy">Privacy</a>
  </div>
</footer>`;
}
