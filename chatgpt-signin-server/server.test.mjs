import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { createApp } from './server.mjs';

const origin = 'http://127.0.0.1:8787';
const fake = {
  async begin() { return { url: 'https://example.test/signin', state: 'test-state', nonce: 'test-nonce', verifier: 'test-verifier' }; },
  async finish(url, checks) {
    assert.equal(checks.state, 'test-state');
    assert.equal(checks.nonce, 'test-nonce');
    assert.equal(checks.verifier, 'test-verifier');
    return { subject: 'fake-user', accessToken: 'fake-provider-token', planEnabled: url.searchParams.get('code') === 'yes', expiresIn: 2 };
  },
  async models(token) {
    assert.equal(token, 'fake-provider-token');
    return [
      { slug:'model-one', display_name:'Model One', visibility:'list' },
      { slug:'unlisted', display_name:'Unlisted', visibility:'hidden' }
    ];
  }
};

async function start(t, params = {}) {
  const server = createApp({ origin, provider: fake, ...params });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return (path, { cookie, method = 'GET', referrer, host = '127.0.0.1:8787' } = {}) =>
    new Promise((resolve, reject) => {
      const req = request({
        host: '127.0.0.1', port: server.address().port, path, method,
        headers: { host, ...(cookie ? { cookie } : {}), ...(referrer ? { origin: referrer } : {}) }
      }, res => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', chunk => text += chunk);
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
      });
      req.on('error', reject);
      req.end();
    });
}

const value = header => header.split(';')[0];
const begin = async agent => {
  const r = await agent('/signin');
  assert.equal(r.status, 303);
  assert.equal(r.headers.location, 'https://example.test/signin');
  assert.match(r.headers['set-cookie'][0], /HttpOnly; SameSite=Lax/);
  return value(r.headers['set-cookie'][0]);
};
const connect = async (agent, code = 'yes') => {
  const cookie = await begin(agent);
  const r = await agent('/callback?state=test-state&code=' + code, { cookie });
  assert.equal(r.status, 303);
  assert.equal(r.headers.location, '/');
  return { cookie, session: value(r.headers['set-cookie'][1]) };
};

test('guest world announcement and no account requests without approved setup', async t => {
  const agent = await start(t, { provider: null });
  assert.match((await agent('/')).text, /commands stay available to guests/);
  assert.equal((await agent('/signin')).status, 503);
  assert.equal((await agent('/models')).status, 401);
  assert.equal((await agent('/signin', { host:'example.test' })).status, 400);
});

test('sign-in binds state and cookie, then consumes the transaction once', async t => {
  const agent = await start(t);
  const cookie = await begin(agent);
  assert.equal((await agent('/callback?state=test-state&code=yes')).status, 400);
  assert.equal((await agent('/callback?state=wrong&code=yes', { cookie })).status, 400);
  assert.equal((await agent('/callback?state=test-state&code=yes', { cookie })).status, 303);
  assert.equal((await agent('/callback?state=test-state&code=yes', { cookie })).status, 400);
});

test('sends only visible account models and never returns provider credentials', async t => {
  const agent = await start(t);
  const { session } = await connect(agent);
  const r = await agent('/models', { cookie: session });
  assert.equal(r.status, 200);
  assert.equal(r.headers['cache-control'], 'no-store');
  assert.deepEqual(JSON.parse(r.text), { models:[{ id:'model-one', name:'Model One' }] });
  assert.doesNotMatch(r.text, /fake-provider-token|fake-user/);
});

test('sign-in without plan permission does not list models', async t => {
  const agent = await start(t);
  const { session } = await connect(agent, 'no');
  assert.equal((await agent('/models', { cookie:session })).status, 403);
});

test('sign-out must come from this origin and immediately ends the session', async t => {
  const agent = await start(t);
  const { session } = await connect(agent);
  assert.equal((await agent('/signout', { method:'POST', cookie:session, referrer:'https://example.test' })).status, 403);
  assert.equal((await agent('/signout', { method:'POST', cookie:session, referrer:origin })).status, 303);
  assert.equal((await agent('/models', { cookie:session })).status, 401);
});

test('account sessions and unfinished sign-in transactions expire', async t => {
  let clock = 0;
  const agent = await start(t, { now: () => clock });
  const { session } = await connect(agent);
  clock = 2001;
  assert.equal((await agent('/models', { cookie:session })).status, 401);
  const cookie = await begin(agent);
  clock += 600_001;
  assert.equal((await agent('/callback?state=test-state&code=yes', { cookie })).status, 400);
});
