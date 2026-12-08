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

// Quote form: opens the visitor's email app with the details filled in
const form = document.getElementById('quote-form');
const note = document.getElementById('form-note');
form.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(form);
  if (!d.get('name').trim() || !d.get('email').trim() || !d.get('message').trim()) {
    note.textContent = 'Please fill in your name, email and project details.';
    return;
  }
  const subject = encodeURIComponent('Quote request: ' + d.get('service'));
  const body = encodeURIComponent('Name: ' + d.get('name') + '\nEmail: ' + d.get('email') + '\nService: ' + d.get('service') + '\n\n' + d.get('message'));
  window.location.href = 'mailto:cerokpublishing@gmail.com?subject=' + subject + '&body=' + body;
  note.textContent = 'Your email app should open with the request ready to send.';
});
