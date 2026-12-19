// Temporary FIT test harness: serves a local JWKS, mints a Forge
// Invocation Token for the seeded admin account, and calls the
// /forge/rovo endpoints the Rovo agent actions use.
import { createServer } from "node:http";
import { generateKeyPair, exportJWK, SignJWT, createLocalJWKSet } from "jose";

const APP_ID = process.env.FORGE_APP_ID;
const INSTALLATION_ID = "ari:cloud:ecosystem::installation/904b752d-7ce0-4d03-856f-35cd30f621df";
const CLOUD_ID = "e69d1c59-1449-4998-b297-7e212a86980b";
const ACCOUNT_ID = "712020:fac3c607-5966-46dc-9313-670c25d0bc5d";
const BASE = process.env.TEST_BASE || "http://localhost:4100";
const JWKS_PORT = 4899;

const { publicKey, privateKey } = await generateKeyPair("ES256", { extractable: true });
const KEY_ID = `fit-test-key-${Date.now()}`;
const jwk = await exportJWK(publicKey);
jwk.kid = KEY_ID;
jwk.alg = "ES256";
jwk.use = "sig";

const jwksServer = createServer((req, res) => {
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ keys: [jwk] }));
});
await new Promise((r) => jwksServer.listen(JWKS_PORT, r));

const token = await new SignJWT({
  app: {
    id: APP_ID,
    installationId: INSTALLATION_ID,
    installation: { contexts: [{ name: "jira", cloudId: CLOUD_ID }] },
    environment: { type: "DEVELOPMENT" },
  },
  context: { cloudId: CLOUD_ID },
  principal: ACCOUNT_ID,
})
  .setProtectedHeader({ alg: "ES256", kid: KEY_ID, typ: "JWT" })
  .setIssuer("forge/invocation-token")
  .setAudience(APP_ID)
  .setIssuedAt()
  .setExpirationTime("5m")
  .sign(privateKey);

async function call(path, payload) {
  const res = await fetch(`${BASE}/forge${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ payload }),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status, body };
}

const fixtureId = "1adafc8d-4534-485d-9aee-cf7d9e11039f";

for (const [name, path, payload] of [
  ["list-fixtures", "/rovo/list-fixtures", {}],
  ["fixture-readiness", "/rovo/fixture-readiness", { fixtureId }],
  ["fixture-change-history", "/rovo/fixture-change-history", { fixtureId }],
  ["department-readiness", "/rovo/department-readiness", { fixtureId }],
  ["list-operational-actions", "/rovo/list-operational-actions", { fixtureId }],
]) {
  const { status, body } = await call(path, payload);
  console.log(`\n=== ${name} -> ${status}`);
  console.log(JSON.stringify(body, null, 2).slice(0, 3000));
}

const readiness = await call("/rovo/fixture-readiness", { fixtureId });
console.log("\n=== readiness summary ->", readiness.status);
console.log(JSON.stringify({
  readiness: readiness.body?.data?.readiness,
  signOffs: readiness.body?.data?.signOffs,
  matchweek: readiness.body?.data?.matchweek,
}, null, 2));

jwksServer.close();
