import { categories, deviceInfo, maxBytes, notice } from './options.mjs';

function response(status, result) {
  return Response.json(result, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function notify(env, row) {
  const text = [
    '접수 번호 ' + row.id, row.device, row.email ? '회신 주소 ' + row.email : '회신 주소 없음',
    row.screenshot && '비공개 첨부파일 · sanbal-contact-files/' + row.screenshot,
    '\n' + row.message,
  ].filter(Boolean).join('\n');
  const mail = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json',
      'Idempotency-Key': 'contact/' + row.id },
    body: JSON.stringify({
      from: 'Sanbal Support <support@sanbal.me>', to: ['contact@sanbal.me'],
      reply_to: row.email || undefined,
      subject: '[' + row.app + '] ' + categories[row.category][0] + ' · ' + row.id.slice(0, 8),
      text,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!mail.ok) throw new Error('Mail provider rejected notification');
  await env.DB.prepare('UPDATE inquiries SET notified_at=unixepoch() WHERE id=?').bind(row.id).run();
}

async function accept(request, env, ctx) {
  if (new URL(request.url).pathname !== '/api/contact') return response(404, {});
  if (request.method !== 'POST') return response(405, {});
  if (request.headers.get('Origin') !== 'https://sanbal.me') return response(403, {});
  const length = Number(request.headers.get('Content-Length'));
  if (!Number.isSafeInteger(length) || length <= 0 || length > maxBytes + 32768) return response(413, {});
  if (!request.headers.get('Content-Type')?.startsWith('multipart/form-data;')) return response(415, {});
  const form = await request.formData().catch(() => null);
  if (!form) return response(400, {});
  const field = name => typeof form.get(name) === 'string' ? form.get(name).trim() : '';
  const id = field('id'), app = field('app'), category = field('category');
  const email = field('email'), message = field('message'), token = field('cf-turnstile-response');
  const file = form.get('screenshot');
  const version = field('notice');
  // Older open tabs still submit the consent fields shown in their version.
  const validNotice = (version === notice && !form.has('consent') && !form.has('transfer')) ||
    (version === 'contact-2026-12-22-buttons' && field('consent') === 'submit' && field('transfer') === 'confirm') ||
    (version === 'contact-2026-12-22' && field('consent') === 'yes' && field('transfer') === 'yes');
  if (form.has('email') && typeof form.get('email') !== 'string') return response(400, {});
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id) ||
      !/^[a-z0-9-]{1,64}$/.test(app) || !Object.hasOwn(categories, category) || !message || message.length > 3000 ||
      email.length > 254 || (email && !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) ||
      !validNotice) return response(400, {});
  if (file) {
    if (!(file instanceof File) || file.type !== 'image/jpeg' || !file.size || file.size > maxBytes) return response(415, {});
    const bytes = new Uint8Array(await file.slice(0, 3).arrayBuffer());
    const end = new Uint8Array(await file.slice(-2).arrayBuffer());
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 || end[0] !== 255 || end[1] !== 217) return response(415, {});
  }
  if (!token || token.length > 2048) return response(403, {});
  const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token }),
    signal: AbortSignal.timeout(10000),
  });
  if (!verification.ok) return response(503, {});
  const check = await verification.json();
  if (check.success !== true || check.hostname !== 'sanbal.me' || check.action !== 'contact') return response(403, {});
  if (app !== 'general') {
    const catalog = await fetch('https://sanbal.me/api/apps.json', { signal: AbortSignal.timeout(5000) });
    if (!catalog.ok) return response(503, {});
    if (!(await catalog.json()).apps.some(item => item.slug === app)) return response(400, {});
  }
  const device = app === 'general' ? null : deviceInfo(form) || null;
  const screenshot = file ? crypto.randomUUID() + '.jpg' : null;
  if (file) await env.FILES.put(screenshot, await file.arrayBuffer(), { httpMetadata: { contentType: 'image/jpeg', contentDisposition: 'attachment' } });
  const insert = await env.DB.prepare(
    'INSERT INTO inquiries (id,app,category,message,email,device,screenshot,notice) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING'
  ).bind(id, app, category, message, email || null, device, screenshot, version).run();
  if (!insert.meta.changes) {
    if (screenshot) await env.FILES.delete(screenshot);
    return response(200, { id });
  }
  ctx.waitUntil(notify(env, { id, app, category, message, email, device, screenshot })
    .catch(() => console.error('Contact notification pending')));
  return response(201, { id });
}

export default {
  async fetch(request, env, ctx) {
    try { return await accept(request, env, ctx); }
    catch { return response(503, {}); }
  },
  async scheduled(_, env) {
    await env.DB.prepare("DELETE FROM inquiries WHERE created_at <= unixepoch('now','-365 days')").run();
    const pending = await env.DB.prepare(
      "SELECT * FROM inquiries WHERE notified_at IS NULL AND created_at BETWEEN unixepoch('now','-23 hours') AND unixepoch('now','-1 minute') ORDER BY created_at LIMIT 10"
    ).all();
    for (const row of pending.results) {
      try { await notify(env, row); } catch { console.error('Contact notification retry failed'); }
    }
  },
};
