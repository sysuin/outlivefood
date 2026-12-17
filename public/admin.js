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

  // Import preview: toggle all.
  const all = document.getElementById('keep-all');
  if (all) all.addEventListener('change', () => document.querySelectorAll('input[name=keep]').forEach((c) => (c.checked = all.checked)));
})();
