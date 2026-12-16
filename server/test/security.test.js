const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const aliceToken = 'a'.repeat(64);
const bobToken = 'b'.repeat(64);
const users = new Map([
  [crypto.createHash('sha256').update(aliceToken).digest('hex'), { id: 1, name: 'Alice', email: 'alice@example.com' }],
  [crypto.createHash('sha256').update(bobToken).digest('hex'), { id: 2, name: 'Bob', email: 'bob@example.com' }],
]);
const queries = [];
const pool = { async query(sql, values = []) {
  queries.push({ sql, values });
  if (sql.includes('FROM sessions')) return { rows: users.has(values[0]) ? [users.get(values[0])] : [] };
  if (sql.includes('UPDATE houses')) return { rows: values[14] === 1 ? [{ id: 7 }] : [] };
  if (sql.includes('DELETE FROM houses')) return { rows: values[1] === 1 ? [{ id: 7 }] : [] };
  if (sql.includes('FROM houses WHERE published = true')) return { rows: [{ id: 7, title: 'Public home', description: 'Sunny', price: 2000, beds: 1, baths: 1, address: 'Main St' }] };
  if (sql.includes('INSERT INTO houses')) return { rows: [{ id: 8, owner_id: values[0] }] };
  if (sql.includes('INSERT INTO reviews')) return { rows: [{ id: 3 }] };
  if (sql.includes('FROM users WHERE email')) return { rows: [] };
  if (sql.includes('FROM messages')) return { rows: [{ id: 4, sender_id: values[0], recipient_id: values[1], body: 'hello' }] };
  if (sql.includes('INSERT INTO messages')) return { rows: [{ id: 5, sender_id: values[0], recipient_id: values[1], body: values[2] }] };
  return { rows: [] };
} };
const dbPath = require.resolve('../db');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: pool };
const app = require('../index');
const nativeFetch = global.fetch;

test('authorization, rate limiting, and AI retrieval', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(path, method = 'GET', token = null, body = null, origin = 'http://localhost:5173') {
    return nativeFetch(base + path, {
      method,
      headers: {
        ...(token ? { Cookie: `nestmate_session=${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        Origin: origin,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }
  const listing = { title: 'Home', address: '123 Main', price: 1200, beds: 1, baths: 1,
    latitude: 37.87, longitude: -122.27, description: '' };

  try {
    assert.equal((await request('/api/houses/7', 'PATCH', null, listing)).status, 401);
    assert.equal((await request('/api/houses/7', 'PATCH', bobToken, listing)).status, 404);
    assert.equal((await request('/api/houses/7', 'DELETE', bobToken)).status, 404);
    assert.equal((await request('/api/houses/7', 'PATCH', aliceToken, listing)).status, 200);
    assert.equal((await request('/api/houses/7', 'GET', bobToken)).status, 404);
    assert.ok(queries.some(q => q.sql.includes('h.visibility = \'public\' OR h.owner_id = $2') && q.values[1] === 2));
    assert.equal((await request('/api/houses', 'POST', aliceToken, { ...listing, owner_id: 2 })).status, 201);
    assert.ok(queries.some(q => q.sql.includes('INSERT INTO houses') && q.values[0] === 1));
    assert.equal((await request('/api/houses/7/reviews', 'POST', bobToken, { rating: 5, text: 'Nice home' })).status, 201);
    assert.ok(queries.some(q => q.sql.includes('INSERT INTO reviews') && q.values[1] === 2 && q.sql.includes('owner_id IS DISTINCT FROM $2')));
    assert.equal((await request('/api/houses/7', 'PATCH', aliceToken, listing, 'https://evil.example')).status, 403);
    assert.ok(queries.some(q => q.sql.includes('UPDATE houses') && q.sql.includes('owner_id=$15')));

    const thread = await request('/api/messages/thread/2', 'GET', aliceToken);
    assert.equal(thread.status, 200);
    assert.ok(queries.some(q => q.sql.includes('FROM messages') && q.sql.includes('sender_id = $1 AND recipient_id = $2')));
    assert.equal((await request('/api/messages', 'POST', aliceToken, { recipientId: 2, body: 'Hi' })).status, 201);
    assert.ok(queries.some(q => q.sql.includes('INSERT INTO messages') && q.values[0] === 1));

    let providerBody;
    global.fetch = async (_url, options) => {
      providerBody = JSON.parse(options.body);
      return { ok: true, json: async () => ({ choices: [{ message: { content: 'Public home is available.' } }] }) };
    };
    process.env.OPENAI_API_KEY = 'test-key';
    const chat = await request('/api/chat', 'POST', aliceToken, {
      messages: [{ role: 'user', content: 'Find a home' }],
      listingsContext: 'PRIVATE LISTING SENT BY CLIENT',
    });
    assert.equal(chat.status, 200);
    assert.ok(providerBody.messages[0].content.includes('Public home'));
    assert.ok(!providerBody.messages[0].content.includes('PRIVATE LISTING SENT BY CLIENT'));
    assert.ok(queries.some(q => q.sql.includes('visibility = \'public\'') && q.values[0] === 1));
    global.fetch = nativeFetch;

    for (let i = 0; i < 10; i++) assert.equal((await request('/api/auth/login', 'POST', null, { email: 'x@example.com', password: 'bad' })).status, 401);
    assert.equal((await request('/api/auth/login', 'POST', null, { email: 'x@example.com', password: 'bad' })).status, 429);
  } finally {
    global.fetch = nativeFetch;
    delete process.env.OPENAI_API_KEY;
    await new Promise(resolve => server.close(resolve));
  }
});

test('API rate limits block session database work after the request budget is used', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/houses`;
  try {
    let response;
    // The earlier test uses the same client IP and may have spent some budget.
    for (let i = 0; i <= 120; i++) {
      response = await nativeFetch(url, { headers: { Cookie: `nestmate_session=${aliceToken}` } });
      if (response.status === 429) break;
      assert.equal(response.status, 200);
    }
    assert.equal(response.status, 429);
    assert.ok(Number(response.headers.get('retry-after')) > 0);
    assert.ok(response.headers.has('ratelimit'));
    const queryCount = queries.length;
    const denied = await nativeFetch(url, { headers: { Cookie: `nestmate_session=${aliceToken}` } });
    assert.equal(denied.status, 429);
    assert.equal(queries.length, queryCount, 'denied requests must not query sessions or listings');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
