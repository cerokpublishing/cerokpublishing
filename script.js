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

// Contact form (only on contact.html)
const form = document.getElementById('quote-form');
if (form) {
  const SERVICES = {"Editorial": ["Beta Reading", "Complete Editing", "Proofreading", "Book Formatting"], "Book Design": ["Book Cover Design", "Book Mockup Design", "Author Media Kit Design"], "Book Publishing Support": ["Self-Publishing", "Traditional Publishing", "Hybrid Publishing", "Web-Novel Publishing"], "Positioning & Optimization": ["Complete SEO", "Book SEO", "Amazon Listing Optimization", "Metadata, Keywords and Categories"], "Reader Engagement": ["Goodreads", "BookFunnel", "Author Spotlight", "Social Media Content", "Book Trailer Production"], "Marketing": ["Amazon Ads", "Meta Ads", "Book Promotion and Marketing Strategies"], "Author Branding": ["Author Website", "Landing Page", "Sales Funnel", "Author Branding"]};
  const division = document.getElementById('division');
  const service = document.getElementById('service');
  const note = document.getElementById('form-note');

  function fillServices() {
    const list = SERVICES[division.value] || [];
    service.innerHTML = '';
    const first = document.createElement('option');
    first.value = '';
    first.textContent = list.length ? 'Not sure yet' : 'Select a division first';
    service.appendChild(first);
    list.forEach(s => { const o = document.createElement('option'); o.textContent = s; service.appendChild(o); });
    service.disabled = !list.length;
  }
  division.addEventListener('change', fillServices);

  // Prefill from links such as contact.html?division=Book+Design
  const wanted = new URLSearchParams(location.search).get('division');
  if (wanted && SERVICES[wanted]) { division.value = wanted; fillServices(); }

  // Opens the visitor's email app with the enquiry filled in
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    if (!d.get('name').trim() || !d.get('email').trim() || !d.get('division') || !d.get('message').trim()) {
      note.textContent = 'Please fill in your name, email, service division and project description.';
      return;
    }
    const lines = [
      ['Enquiry type', d.get('type')], ['Name', d.get('name')], ['Email', d.get('email')],
      ['Division', d.get('division')], ['Service', d.get('service')], ['Book title', d.get('title')],
      ['Genre', d.get('genre')], ['Word count', d.get('words')], ['Deadline', d.get('deadline')]
    ].filter(l => l[1]).map(l => l[0] + ': ' + l[1]);
    const body = lines.join('\n') + '\n\n' + d.get('message');
    const subject = d.get('type') + ': ' + d.get('division');
    window.location.href = 'mailto:cerokpublishing@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your email app should open with the enquiry ready to send.';
  });
}
