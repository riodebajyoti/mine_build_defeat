import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';

const key = () => randomBytes(32).toString('base64url');
const jar = req => new Map((req.headers.cookie ?? '').split(';').map(x => {
  const i = x.indexOf('=');
  return i > 0 ? [x.slice(0, i).trim(), x.slice(i + 1).trim()] : ['', ''];
}));
const txMs = 10 * 60_000;
const maxSessionMs = 60 * 60_000;

export function createApp({ origin, provider, now = Date.now }) {
  const base = new URL(origin);
  const secure = base.protocol === 'https:';
  const prefix = secure ? '__Host-' : '';
  const txCookie = prefix + 'mbd_auth';
  const accountCookie = prefix + 'mbd_session';
  const transactions = new Map();
  const sessions = new Map();
  const cookie = (name, value, ms) => [
    `${name}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax',
    `Max-Age=${Math.floor(ms / 1000)}`, ...(secure ? ['Secure'] : [])
  ].join('; ');

  const reply = (res, status, content, type = 'text/plain; charset=utf-8', extra = {}) => {
    res.writeHead(status, {
      'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      ...extra
    });
    res.end(content);
  };
  const json = (res, status, value) => reply(res, status, JSON.stringify(value), 'application/json; charset=utf-8');
  const redirect = (res, location, cookies = []) =>
    reply(res, 303, '', 'text/plain; charset=utf-8', { Location: location, 'Set-Cookie': cookies });

  return createServer(async (req, res) => {
    try {
      const path = new URL(req.url, base);
      if (path.origin !== base.origin || req.headers.host !== base.host) return reply(res, 400, 'Invalid host.');
      const cookies = jar(req);
      const time = now();
      for (const records of [transactions, sessions]) {
        for (const [id, value] of records) if (value.until <= time) records.delete(id);
      }
      const current = sessions.get(cookies.get(accountCookie));

      if (req.method === 'GET' && path.pathname === '/') {
        const page = current
          ? '<p>Signed in.</p><p><a href="/models">Check AI models</a></p><form method="post" action="/signout"><button>Sign out</button></form>'
          : '<p>Game worlds and built-in commands stay available to guests.</p><p><a href="/signin">Sign in with ChatGPT</a></p>';
        return reply(res, 200, '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mine Build Defeat | Sign-in test</title><h1>Mine Build Defeat</h1>' + page + '</html>', 'text/html; charset=utf-8');
      }

      if (req.method === 'GET' && path.pathname === '/signin') {
        if (!provider) return reply(res, 503, 'Live ChatGPT sign-in is not configured.');
        if (transactions.size >= 500) return reply(res, 429, 'Too many pending sign-ins. Try again later.');
        const previous = cookies.get(txCookie);
        if (previous) transactions.delete(previous);
        const id = key();
        const { url, state, ...checks } = await provider.begin();
        transactions.set(id, { state, checks, until: time + txMs });
        return redirect(res, url, [cookie(txCookie, id, txMs)]);
      }

      if (req.method === 'GET' && path.pathname === '/callback') {
        const id = cookies.get(txCookie);
        const tx = transactions.get(id);
        if (!provider || !tx || path.searchParams.get('state') !== tx.state) {
          return reply(res, 400, 'This sign-in isn’t valid or has expired. Start again.');
        }
        transactions.delete(id);
        let grant;
        try { grant = await provider.finish(path, { ...tx.checks, state: tx.state }); }
        catch { return reply(res, 401, 'Sign-in was not completed. Start again.'); }
        if (!grant?.subject || sessions.size >= 1000) return reply(res, 503, 'Sign-in unavailable.');
        sessions.delete(cookies.get(accountCookie));
        const session = key();
        const remaining = typeof grant.expiresIn === 'number' && Number.isFinite(grant.expiresIn)
          ? Math.max(0, grant.expiresIn * 1000) : maxSessionMs;
        const duration = Math.min(maxSessionMs, remaining);
        if (duration < 1000) return reply(res, 401, 'Sign-in expired. Start again.');
        sessions.set(session, { ...grant, until: now() + duration });
        return redirect(res, '/', [cookie(txCookie, '', 0), cookie(accountCookie, session, duration)]);
      }

      if (req.method === 'GET' && path.pathname === '/models') {
        if (!current) return json(res, 401, { error: 'Sign in first.' });
        if (!current.planEnabled) return json(res, 403, { error: 'This app or account has not approved ChatGPT plan use.' });
        try {
          const models = await provider.models(current.accessToken);
          return json(res, 200, { models: models
            .filter(m => m?.visibility === 'list' && typeof m.slug === 'string' && typeof m.display_name === 'string')
            .slice(0, 100).map(m => ({ id: m.slug, name: m.display_name })) });
        } catch { return json(res, 502, { error: 'Could not load the account model list.' }); }
      }

      if (req.method === 'POST' && path.pathname === '/signout') {
        if (req.headers.origin !== base.origin) return reply(res, 403, 'Invalid origin.');
        sessions.delete(cookies.get(accountCookie));
        transactions.delete(cookies.get(txCookie));
        return redirect(res, '/', [cookie(accountCookie, '', 0), cookie(txCookie, '', 0)]);
      }

      return reply(res, 404, 'Not found.');
    } catch { return reply(res, 500, 'The sign-in test server could not complete that request.'); }
  });
}
