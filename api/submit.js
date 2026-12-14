// Vercel serverless function: emails website form submissions to Cerok Publishing through Resend.
// Needs one environment variable in Vercel: RESEND_API_KEY (optional: TO_EMAIL, FROM_EMAIL).
const MAX_BYTES = 3 * 1024 * 1024;           // Vercel limits request bodies to about 4.5 MB
const ALLOWED = /\.(docx|doc|pdf|rtf|jpg|jpeg|png|webp)$/i;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(503).json({ ok: false, error: 'not_configured' });

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  if (b._honey) return res.status(200).json({ ok: true });             // spam bots fill the hidden field

  const fields = b.fields && typeof b.fields === 'object' ? b.fields : {};
  const email = String(fields.Email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'bad_email' });

  const files = Array.isArray(b.attachments) ? b.attachments.slice(0, 5) : [];
  let bytes = 0;
  const attachments = [];
  for (const f of files) {
    const filename = String((f && f.filename) || '').replace(/[^\w.\- ()]/g, '_').slice(0, 120);
    const content = String((f && f.content) || '');
    if (!filename || !content || !ALLOWED.test(filename)) return res.status(400).json({ ok: false, error: 'bad_file' });
    bytes += Math.floor(content.length * 0.75);
    attachments.push({ filename, content });
  }
  if (bytes > MAX_BYTES) return res.status(413).json({ ok: false, error: 'too_large' });

  const rows = Object.keys(fields).slice(0, 30).map(k =>
    '<tr><td style="padding:6px 12px;border:1px solid #ddd;vertical-align:top"><b>' + esc(k) + '</b></td>' +
    '<td style="padding:6px 12px;border:1px solid #ddd">' + esc(fields[k]).replace(/\n/g, '<br>') + '</td></tr>').join('');
  const subject = String(b.subject || 'Website enquiry').replace(/[\r\n]+/g, ' ').slice(0, 150);

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || 'Cerok Publishing Website <onboarding@resend.dev>',
      to: [process.env.TO_EMAIL || 'cerokpublishing@gmail.com'],
      reply_to: email,
      subject,
      html: '<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:15px">' + rows + '</table>',
      attachments
    })
  });
  if (!r.ok) return res.status(502).json({ ok: false, error: 'send_failed' });
  return res.status(200).json({ ok: true });
};
