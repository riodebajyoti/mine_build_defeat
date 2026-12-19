import { createApp } from './server.mjs';
import { openAIProvider } from './openai-provider.mjs';

const origin = new URL(process.env.APP_ORIGIN ?? 'http://127.0.0.1:8787');
if (!['127.0.0.1', 'localhost'].includes(origin.hostname) || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password || origin.protocol !== 'http:') {
  throw Error('This draft only runs as a local test server. Do not expose it to the public.');
}
const provider = process.env.OPENAI_CLIENT_ID ? await openAIProvider({
  clientId: process.env.OPENAI_CLIENT_ID,
  clientSecret: process.env.OPENAI_CLIENT_SECRET,
  authMethod: process.env.OPENAI_CLIENT_AUTH ?? 'none',
  enablePlan: process.env.OPENAI_APPROVED_PLAN_USE === 'yes',
  callback: new URL('/callback', origin).href
}) : null;
const port = Number(origin.port || 80);
createApp({ origin: origin.origin, provider }).listen(port, origin.hostname, () => {
  console.log(`Mine Build Defeat sign-in test: ${origin.origin}`);
});
