import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import handler from '../contact/worker.mjs';
import { deviceInfo, notice } from '../contact/options.mjs';

function fixture(t) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../contact/schema.sql', import.meta.url), 'utf8'));
  t.after(() => db.close());
  const files = new Map(), mails = [], tasks = [];
  const env = {
    DB: { prepare(sql) {
      const stmt = db.prepare(sql);
      const query = (...values) => ({
        run: () => ({ meta: stmt.run(...values) }),
        all: () => ({ results: stmt.all(...values) }),
      });
      return { ...query(), bind: query };
    } },
    FILES: { put: (key, file) => files.set(key, file), delete: key => files.delete(key) },
  };
  const verify = { success: true, hostname: 'sanbal.me', action: 'contact' };
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/siteverify')) return Response.json(verify);
    if (url.endsWith('/apps.json')) return Response.json({ apps: [{ slug: 'seureuk' }] });
    assert.equal(url, 'https://api.resend.com/emails');
    mails.push(JSON.parse(options.body));
    return Response.json({});
  });
  const data = new FormData();
  for (const [name, value] of Object.entries({
    id: crypto.randomUUID(), message: '문의 내용', app: 'seureuk', category: 'help',
    notice, 'cf-turnstile-response': 'test',
    platform: 'ios', version: '1.0.2', build: '8',
  })) data.set(name, value);
  async function submit(origin = 'https://sanbal.me') {
    const request = new Request('https://sanbal.me/api/contact', { method: 'POST', headers: { Origin: origin }, body: data });
    const bytes = await request.clone().arrayBuffer();
    request.headers.set('Content-Length', String(bytes.byteLength));
    const response = await handler.fetch(request, env, { waitUntil: task => tasks.push(task) });
    await Promise.all(tasks);
    return response.status;
  }
  return { db, data, verify, env, files, mails, mock, submit };
}

test('rejects invalid origins, notice, content, screenshot types and verification before storage', async t => {
  const { db, data, verify, files, mails, submit } = fixture(t);
  assert.equal(await submit('https://example.org'), 403);
  for (const [key, value] of Object.entries({ message: ' ', app: 'unknown', category: 'constructor', email: 'a@example.com\ncc:b@example.com', notice: 'expired' })) {
    const saved = data.get(key);
    data.set(key, value);
    assert.equal(await submit(), 400, key);
    data.set(key, saved ?? '');
  }
  data.set('screenshot', new File(['html'], 'bad.jpg', { type: 'image/jpeg' }));
  assert.equal(await submit(), 415);
  data.delete('screenshot');
  for (const [key, value] of Object.entries({ success: false, action: 'other', hostname: 'example.org' })) {
    const saved = verify[key];
    verify[key] = value;
    assert.equal(await submit(), 403);
    verify[key] = saved;
  }
  assert.equal(db.prepare('SELECT count(*) n FROM inquiries').get().n, 0);
  assert.equal(files.size + mails.length, 0);
});

test('records the current notice without treating submission as consent', async t => {
  const { db, data, submit } = fixture(t);
  for (const field of ['consent', 'transfer']) {
    data.set(field, 'yes');
    assert.equal(await submit(), 400);
    data.delete(field);
  }
  assert.equal(await submit(), 201);
  assert.equal(db.prepare('SELECT notice FROM inquiries').get().notice, 'contact-2026-12-22-notice');
});

for (const [version, consent, transfer] of [
  ['contact-2026-12-22', 'yes', 'yes'],
  ['contact-2026-12-22-buttons', 'submit', 'confirm'],
]) {
  test(`keeps the validation and notice of an open ${version} form`, async t => {
    const { db, data, submit } = fixture(t);
    data.set('notice', version);
    data.set('consent', consent);
    assert.equal(await submit(), 400);
    data.set('transfer', transfer);
    data.delete('consent');
    assert.equal(await submit(), 400);
    data.set('consent', consent);
    assert.equal(await submit(), 201);
    assert.equal(db.prepare('SELECT notice FROM inquiries').get().notice, version);
  });
}

test('saves once, uses private attachment keys, and sends only to support', async t => {
  const { db, files, mails, data, submit } = fixture(t);
  data.set('screenshot', new File([new Uint8Array([255,216,255,217])], 'private.jpg', { type: 'image/jpeg' }));
  data.set('email', 'reply@example.com');
  assert.equal(await submit(), 201);
  assert.equal(await submit(), 200);
  const rows = db.prepare('SELECT * FROM inquiries').all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].notice, notice);
  assert.equal(rows[0].device, 'iOS 1.0.2 (8)');
  assert.ok(rows[0].notified_at);
  assert.equal(files.size, 1);
  assert.ok(files.has(rows[0].screenshot));
  assert.equal(mails.length, 1);
  assert.deepEqual(mails[0].to, ['contact@sanbal.me']);
  assert.equal(mails[0].reply_to, 'reply@example.com');
  assert.ok(!mails[0].text.includes('private.jpg'));
});

test('general inquiry omits app information, retries pending mail, expires old inquiries', async t => {
  const { db, data, mock, mails, env, submit } = fixture(t);
  data.set('app', 'general');
  mock.mock.mockImplementationOnce(async () => Response.json({ success: true, hostname: 'sanbal.me', action: 'contact' }));
  mock.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }), 1);
  assert.equal(await submit(), 201);
  const row = db.prepare('SELECT * FROM inquiries').get();
  assert.equal(row.device, null);
  assert.equal(row.notified_at, null);
  db.exec("UPDATE inquiries SET created_at=unixepoch('now','-15 minutes')");
  await handler.scheduled(null, env);
  assert.equal(mails.length, 1);
  assert.ok(db.prepare('SELECT notified_at FROM inquiries').get().notified_at);
  db.exec("UPDATE inquiries SET created_at=unixepoch('now','-366 days')");
  await handler.scheduled(null, env);
  assert.equal(db.prepare('SELECT count(*) n FROM inquiries').get().n, 0);
  assert.equal(deviceInfo(new URLSearchParams('platform=constructor&version=bad&build=bad')), '');
});
