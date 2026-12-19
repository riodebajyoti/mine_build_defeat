import * as oidc from 'openid-client';

const issuer = new URL('https://auth.openai.com/');
const catalog = 'https://api.openai.com/v1/models';
const requiredPlan = ['resource.invoke', 'chatgpt.tokens.use.direct'];

export async function openAIProvider({
  clientId, clientSecret, callback, authMethod = 'none', enablePlan = false
}) {
  if (!clientId) throw Error('An approved OpenAI client ID is required.');
  let clientAuth;
  if (authMethod === 'none' && !clientSecret) clientAuth = oidc.None();
  else if (authMethod === 'client_secret_basic' && clientSecret) clientAuth = oidc.ClientSecretBasic(clientSecret);
  else if (authMethod === 'client_secret_post' && clientSecret) clientAuth = oidc.ClientSecretPost(clientSecret);
  else throw Error('Configure the client authentication method issued by OpenAI.');
  const cfg = await oidc.discovery(issuer, clientId, { token_endpoint_auth_method: authMethod }, clientAuth);
  oidc.enableNonRepudiationChecks(cfg);
  // This switch is for a registered client explicitly approved for hosted plan use.
  const scopes = ['openid', ...(enablePlan ? requiredPlan : [])];
  const tokenParams = enablePlan ? { resource: 'https://api.openai.com/v1' } : {};

  return {
    async begin() {
      const state = oidc.randomState();
      const nonce = oidc.randomNonce();
      const verifier = oidc.randomPKCECodeVerifier();
      const url = oidc.buildAuthorizationUrl(cfg, {
        scope: scopes.join(' '), redirect_uri: callback, response_type: 'code',
        state, nonce, code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
        code_challenge_method: 'S256', ...tokenParams
      });
      return { url: url.href, state, nonce, verifier };
    },
    async finish(url, { state, nonce, verifier }) {
      const result = await oidc.authorizationCodeGrant(cfg, url, {
        expectedState: state, expectedNonce: nonce, pkceCodeVerifier: verifier, idTokenExpected: true
      }, tokenParams);
      const subject = result.claims()?.sub;
      if (!subject) throw Error('No verified subject.');
      const granted = new Set(result.scope?.split(/\s+/) ?? []);
      const planEnabled = enablePlan && requiredPlan.every(scope => granted.has(scope));
      return {
        subject, planEnabled, expiresIn: result.expires_in,
        ...(planEnabled ? { accessToken: result.access_token } : {})
      };
    },
    async models(accessToken) {
      if (!accessToken) throw Error('No authorized account.');
      const response = await fetch(catalog, {
        headers: { Authorization: `Bearer ${accessToken}` },
        redirect: 'error', signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw Error('Model catalog unavailable.');
      const data = await response.json();
      if (!Array.isArray(data.models)) throw Error('Unexpected model catalog.');
      return data.models;
    }
  };
}
