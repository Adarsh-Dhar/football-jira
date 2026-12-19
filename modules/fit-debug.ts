import { createServer } from "node:http";
import { generateKeyPair, exportJWK, SignJWT } from "jose";

const APP_ID = process.env.FORGE_APP_ID;
if (!APP_ID) {
  throw new Error("FORGE_APP_ID is required");
}
const INSTALLATION_ID = "ari:cloud:ecosystem::installation/904b752d-7ce0-4d03-856f-35cd30f621df";
const CLOUD_ID = "e69d1c59-1449-4998-b297-7e212a86980b";
const ACCOUNT_ID = "712020:fac3c607-5966-46dc-9313-670c25d0bc5d";
const JWKS_PORT = 4899;

const { publicKey, privateKey } = await generateKeyPair("ES256", { extractable: true });
const KEY_ID = `fit-test-key-${Date.now()}`;
const jwk = await exportJWK(publicKey);
jwk.kid = KEY_ID;
jwk.alg = "ES256";
jwk.use = "sig";

const jwksServer = createServer((_req, res) => {
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ keys: [jwk] }));
});
await new Promise<void>((resolve) => {
  jwksServer.listen(JWKS_PORT, resolve);
});

// Must be set BEFORE importing forge-principal: the remote JWKS is
// bound at module load time.
process.env.FORGE_JWKS_URL = `http://127.0.0.1:${JWKS_PORT}/jwks.json`;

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

const { verifyForgePrincipal } = await import("./forge/forge-principal.ts");
const { hasPermission } = await import("./shared/permissions/index.ts");

const principal = await verifyForgePrincipal(token);
console.log("principal:", JSON.stringify(principal, null, 2));
console.log(
  "hasPermission:",
  hasPermission(principal?.permissions, "impact.action-plans.read"),
);
jwksServer.close();
process.exit(0);
