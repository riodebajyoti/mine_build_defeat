# Mine Build Defeat: ChatGPT sign-in test server

This is a **local test**, not a live game update. It has no Firebase dependency, API billing setup, or password form. It does not send AI chat requests. It prepares the sign-in and per-account model list needed for the Agent. The game, its worlds, and its built-in guest commands are unchanged.

## Run the draft

Requires Node.js 22 or later. Run `npm ci`, `npm test`, then `npm start` and open http://127.0.0.1:8787. The browser shows a simple status page. Without an approved OpenAI OAuth registration it returns “not configured” instead of attempting a real sign-in. The automated tests use an explicitly simulated account.

The server uses OpenID Connect and a maintained library for token verification. Its browser cookies hold only short-lived, random session identifiers. If plan use is granted, the server looks up that account's listed models; it never returns the OpenAI token to the browser. This draft stores sessions in memory and binds to localhost only.

## Before this can go live

- An adult project owner verifies eligibility with [OpenAI's hosted-integration process](https://openai.com/form/sign-in-with-chatgpt-interest/) and asks for both sign-in and plan usage. The [open-source examples](https://developers.openai.com/siwc/token-sharing-open-source) don't authorize using their local flow on a public website.
- Get a registered client ID, exact callback URLs, the issued authentication method, and confirmation of the approved plan scopes. For an approved local test, use `OPENAI_CLIENT_ID`, and, only if issued, set `OPENAI_CLIENT_AUTH` and `OPENAI_CLIENT_SECRET` privately in the environment; do not commit secrets. `OPENAI_APPROVED_PLAN_USE=yes` must be set only if the registration has that permission and the documented scope contract matches this adapter. Do not try to bypass registration or use players' passwords.
- Before any deployment, add a durable session store with atomic transaction consumption, an HTTPS callback and a staging host, abuse limits, a privacy review appropriate for the intended players, and a separately tested browser-to-server integration. Keep existing worlds and commands available to guests. Verify sign-in, per-account model changes, and sign-out using approved accounts before making the feature public.
