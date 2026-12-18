// Small helpers for the owner dashboard. No framework, works on phones.
(function () {
  // Shrink photos in the browser before upload: faster on mobile data, and small enough for the database.
  async function shrink(file, max, quality) {
    if (!/^image\//.test(file.type)) return file;
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return file;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  }

  document.querySelectorAll('input[type=file][data-resize]').forEach((input) => {
    input.addEventListener('change', async () => {
      const max = Number(input.dataset.resize) || 1200;
      const quality = Number(input.dataset.quality) || 0.82;
      const dt = new DataTransfer();
      for (const f of input.files) dt.items.add(await shrink(f, max, quality));
      input.files = dt.files;
      const preview = document.querySelector(input.dataset.preview || '#none');
      if (preview && input.files[0] && /^image\//.test(input.files[0].type)) {
        preview.src = URL.createObjectURL(input.files[0]);
        preview.classList.remove('hidden');
      }
    });
  });

  // Sold-out switch on the menu page.
  document.querySelectorAll('[data-soldout]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const res = await fetch(`/admin/items/${btn.dataset.soldout}/soldout`, { method: 'POST', headers: { accept: 'application/json' } });
      if (!res.ok) return;
      const { sold_out } = await res.json();
      btn.classList.toggle('off', !!sold_out);
      btn.title = sold_out ? 'Sold out (tap to make available)' : 'Available (tap to mark sold out)';
      btn.closest('.item-row').classList.toggle('out', !!sold_out);
    });
  });

  // Quick price edits.
  document.querySelectorAll('[data-price]').forEach((input) => {
    let last = input.value;
    input.addEventListener('change', async () => {
      if (input.value === last) return;
      const body = new URLSearchParams({ price: input.value });
      const res = await fetch(`/admin/items/${input.dataset.price}/price`, { method: 'POST', body });
      if (res.ok) {
        last = input.value;
        input.style.borderColor = '#1f7a4d';
        setTimeout(() => (input.style.borderColor = ''), 1200);
      }
    });
  });

  document.querySelectorAll('form[data-confirm]').forEach((f) =>
    f.addEventListener('submit', (e) => {
      if (!confirm(f.dataset.confirm)) e.preventDefault();
    })
  );

  // Busy label on slow buttons (AI cover, translate).
  document.querySelectorAll('[data-busy]').forEach((el) => {
    const form = el.tagName === 'FORM' ? el : el.form;
    if (!form) return;
    form.addEventListener('submit', (e) => {
      const btn = el.tagName === 'FORM' ? el.querySelector('button') : e.submitter === el ? el : null;
      if (btn && !e.defaultPrevented) setTimeout(() => { btn.disabled = true; btn.textContent = el.dataset.busy; }, 0);
    });
  });

  // AI enhance: one dish at a time, so each request stays short.
  async function enhance(id) {
    const res = await fetch(`/admin/items/${id}/enhance`, { method: 'POST', body: new URLSearchParams({ photo: '1' }) });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || !data.ok) throw Object.assign(new Error(data.error || 'Something went wrong.'), { limit: data.limit });
    const row = document.getElementById('item-' + id);
    if (row && data.photo) {
      const img = document.createElement('img');
      img.className = 'thumb'; img.src = '/img/' + data.photo; img.alt = ''; img.title = 'AI photo';
      row.querySelector('.thumb').replaceWith(img);
    }
    return data;
  }
  document.querySelectorAll('[data-enhance]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = '…';
      try { await enhance(btn.dataset.enhance); btn.textContent = '✓'; }
      catch (e) { btn.textContent = '✨'; btn.disabled = false; alert(e.message); }
    })
  );
  const allBtn = document.getElementById('ai-all');
  if (allBtn) allBtn.addEventListener('click', async () => {
    let ids = JSON.parse(allBtn.dataset.items || '[]');
    const all = JSON.parse(allBtn.dataset.all || '[]');
    if (ids.length < all.length) {
      const redo = confirm(ids.length
        ? `${all.length - ids.length} dishes were enhanced before. OK = redo all ${all.length} dishes (edited descriptions are rewritten). Cancel = only the ${ids.length} new ones.`
        : 'Every dish is already enhanced. Run it again on all of them? Edited descriptions will be rewritten.');
      if (redo) ids = all;
      else if (!ids.length) return;
    }
    allBtn.disabled = true;
    const prog = document.getElementById('ai-prog'), bar = document.getElementById('ai-bar'), msg = document.getElementById('ai-msg');
    prog.classList.remove('hidden');
    let done = 0, failed = 0;
    for (const id of ids) {
      const name = (document.querySelector(`#item-${id} .name`) || {}).textContent || 'dish';
      msg.textContent = `Working on ${name} (${done + failed + 1} of ${ids.length})…`;
      try { await enhance(id); done++; }
      catch (e) {
        if (e.limit) { msg.textContent = `${done} dishes done. ${e.message}`; allBtn.disabled = false; return; }
        failed++;
      }
      bar.style.width = Math.round(((done + failed) / ids.length) * 100) + '%';
    }
    msg.textContent = `Done: ${done} dishes enhanced${failed ? `, ${failed} skipped (try those again)` : ''}. Open your menu to see them.`;
    allBtn.textContent = 'Enhance again'; allBtn.disabled = false;
  });

  // Import preview: toggle all.
  const all = document.getElementById('keep-all');
  if (all) all.addEventListener('change', () => document.querySelectorAll('input[name=keep]').forEach((c) => (c.checked = all.checked)));
})();
