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

// Form sending: our own server function first, FormSubmit as a back-up, a friendly message last
const toB64 = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(file); });
const pretty = k => { const t = k.replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
const timed = (url, opts) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 40000); return fetch(url, Object.assign({ signal: c.signal }, opts)).finally(() => clearTimeout(t)); };

async function sendForm(f) {
  const fd = new FormData(f);
  const subject = fd.get('_subject') || 'Website enquiry';
  const fields = {}, files = [];
  for (const [k, v] of fd.entries()) {
    if (k.charAt(0) === '_') continue;
    if (v instanceof File) { if (v.size) files.push(v); continue; }
    if (String(v).trim()) fields[pretty(k)] = String(v);
  }
  try {
    const attachments = await Promise.all(files.map(async x => ({ filename: x.name, content: await toB64(x) })));
    const r = await timed('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject, fields, attachments, _honey: fd.get('_honey') || '' }) });
    if (r.ok) return true;
  } catch (e) {}
  try {
    const out = new FormData(f);
    out.delete('_next');
    const r = await timed(f.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', body: out, headers: { Accept: 'application/json' } });
    const d = await r.json().catch(() => ({}));
    if (r.ok && String(d.success) === 'true') return true;
  } catch (e) {}
  return false;
}

document.querySelectorAll('form[action^="https://formsubmit.co"]').forEach(f => {
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const btn = f.querySelector('button[type=submit]');
    const note = f.querySelector('.form-note');
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sending...';
    if (note) note.textContent = '';
    const ok = await sendForm(f);
    if (ok) {
      const box = document.createElement('div');
      box.className = 'sent';
      box.setAttribute('role', 'status');
      box.innerHTML = '<h2>Thank you</h2><p>Your message has been sent to Cerok Publishing. We will reply by email.</p>';
      if (f.closest('dialog')) Array.from(f.parentElement.children).forEach(c => { if (c.tagName !== 'BUTTON') c.hidden = true; });
      f.parentElement.appendChild(box);
      f.hidden = true;
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      const d = new FormData(f);
      const lines = []; d.forEach((v, k) => { if (k.charAt(0) !== '_' && !(v instanceof File) && String(v).trim()) lines.push(pretty(k) + ': ' + v); });
      const href = 'mailto:cerokpublishing@gmail.com?subject=' + encodeURIComponent(d.get('_subject') || 'Website enquiry') + '&body=' + encodeURIComponent(lines.join('\n'));
      if (note) note.innerHTML = 'We could not send this just now. Please try again in a moment, or <a href="' + href + '">email us directly</a> (attach your files to that email). Your details are still here.';
      btn.disabled = false; btn.textContent = label;
    }
  });
});

// Buttons that open the free two-chapter review pop-up
document.querySelectorAll('[data-open-promo]').forEach(b => b.addEventListener('click', () => {
  const p = document.getElementById('promo-dialog');
  if (!p) return;
  p.querySelector('.promo-card').hidden = true;
  p.querySelector('.promo-form').hidden = false;
  p.showModal();
  p.querySelector('input[name=name]').focus();
}));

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
