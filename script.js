// Mobile menu
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
nav.addEventListener('click', e => {
  if (e.target.tagName === 'A') { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', false); }
});

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();

// Review image lightbox
document.querySelectorAll('a.zoom').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    let dlg = document.getElementById('lightbox');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'lightbox';
      dlg.innerHTML = '<button type="button" aria-label="Close">Close</button><img alt="">';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', ev => { if (ev.target !== dlg.querySelector('img')) dlg.close(); });
    }
    const img = dlg.querySelector('img');
    img.src = a.href;
    img.alt = a.querySelector('img').alt;
    dlg.showModal();
  });
});

// Forms: send visitors to the thank-you page after submitting
document.querySelectorAll('.next-url').forEach(i => { i.value = new URL('thank-you.html', location.href).href; });

// Pop-up forms
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => {
  const d = document.getElementById(b.dataset.open);
  if (d) d.showModal();
}));
document.querySelectorAll('dialog.modal').forEach(d => {
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  d.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => d.close()));
  const f = d.querySelector('input[type=file]');
  if (f) {
    const list = d.querySelector('.file-list');
    const msgEl = d.querySelector('.form-note');
    f.addEventListener('change', () => {
      list.innerHTML = '';
      const picked = Array.from(f.files);
      picked.forEach(x => { const li = document.createElement('li'); li.textContent = x.name + ' (' + (x.size > 1048576 ? (x.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(x.size / 1024)) + ' KB') + ')'; list.appendChild(li); });
      const total = picked.reduce((n, x) => n + x.size, 0);
      let msg = '';
      if (picked.length > 2) msg = 'Please choose no more than 2 files.';
      else if (total > 10 * 1048576) msg = 'Your files are over 10 MB in total. Please send a smaller file.';
      f.setCustomValidity(msg);
      msgEl.textContent = msg;
    });
  }
});

// Timed offer pop-up (15 seconds after the page opens)
const promo = document.getElementById('promo-dialog');
if (promo) {
  const KEY = 'cerok_promo_seen', DAYS = 7;
  let skip = false;
  try { const t = Number(localStorage.getItem(KEY)); if (t && Date.now() - t < DAYS * 86400000) skip = true; } catch (e) {}
  const remember = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} };
  promo.addEventListener('close', remember);
  promo.querySelector('form').addEventListener('submit', remember);
  document.getElementById('promo-claim').addEventListener('click', () => {
    promo.querySelector('.promo-card').hidden = true;
    promo.querySelector('.promo-form').hidden = false;
    promo.querySelector('input[name=name]').focus();
  });
  if (!skip) setTimeout(() => { if (!document.querySelector('dialog[open]')) promo.showModal(); }, 15000);
}

// Quote form
const form = document.getElementById('quote-form');
if (form) {
  const SERVICES = {"Editorial": ["Beta Reading", "Complete Editing", "Proofreading", "Book Formatting"], "Book Design": ["Book Cover Design", "Book Mockup Design", "Author Media Kit Design"], "Book Publishing Support": ["Self-Publishing", "Traditional Publishing", "Hybrid Publishing", "Web-Novel Publishing"], "Positioning & Optimization": ["Complete SEO", "Book SEO", "Amazon Listing Optimization", "Metadata, Keywords and Categories"], "Reader Engagement": ["Goodreads", "BookFunnel", "Author Spotlight", "Social Media Content", "Book Trailer Production"], "Marketing": ["Amazon Ads", "Meta Ads", "Book Promotion and Marketing Strategies"], "Author Branding": ["Author Website", "Landing Page", "Sales Funnel", "Author Branding"]};
  const MAX_FILES = 5, MAX_TOTAL_MB = 10;
  const division = document.getElementById('division');
  const service = document.getElementById('service');
  const files = document.getElementById('files');
  const list = document.getElementById('file-list');
  const consent = document.getElementById('consent');
  const note = document.getElementById('form-note');

  function fillServices() {
    const items = SERVICES[division.value] || [];
    service.innerHTML = '';
    const first = document.createElement('option');
    first.value = '';
    first.textContent = items.length ? 'Not sure yet' : 'Select a division first';
    service.appendChild(first);
    items.forEach(s => { const o = document.createElement('option'); o.textContent = s; service.appendChild(o); });
    service.disabled = !items.length;
  }
  division.addEventListener('change', fillServices);
  const wanted = new URLSearchParams(location.search).get('division');
  if (wanted && SERVICES[wanted]) { division.value = wanted; fillServices(); }

  function size(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  files.addEventListener('change', () => {
    list.innerHTML = '';
    const picked = Array.from(files.files);
    picked.forEach(f => { const li = document.createElement('li'); li.textContent = f.name + ' (' + size(f.size) + ')'; list.appendChild(li); });
    const total = picked.reduce((n, f) => n + f.size, 0);
    let msg = '';
    if (picked.length > MAX_FILES) msg = 'Please choose no more than ' + MAX_FILES + ' files.';
    else if (total > MAX_TOTAL_MB * 1048576) msg = 'Your files total ' + size(total) + '. Please keep them under ' + MAX_TOTAL_MB + ' MB in total.';
    files.setCustomValidity(msg);
    note.textContent = msg;
    consent.required = picked.length > 0;
  });
  form.addEventListener('submit', () => { note.textContent = ''; });
}
