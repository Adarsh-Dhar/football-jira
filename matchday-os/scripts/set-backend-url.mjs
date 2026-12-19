// Usage: npm run set-backend-url -- https://api.example.com [--allow-tunnel]
// Rewrites remotes[].baseUrl in manifest.yml so a tunnel or placeholder
// URL can never ship by accident.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const allowTunnel = args.includes("--allow-tunnel");
const url = args.find((a) => !a.startsWith("--"));

if (!url) {
  console.error("Usage: npm run set-backend-url -- https://<host> [--allow-tunnel]");
  process.exit(1);
}
let parsed;
try {
  parsed = new URL(url);
} catch {
  console.error(`Not a valid URL: ${url}`);
  process.exit(1);
}
if (parsed.protocol !== "https:") {
  console.error("The backend URL must use https://");
  process.exit(1);
}
const tunnel = /ngrok|localtunnel|loca\.lt|trycloudflare|localhost|127\.0\.0\.1|\.invalid$/i;
if (tunnel.test(parsed.hostname) && !allowTunnel) {
  console.error(
    `${parsed.hostname} looks like a tunnel or placeholder. Re-run with --allow-tunnel for development.`,
  );
  process.exit(1);
}

const manifest = resolve(dirname(fileURLToPath(import.meta.url)), "../manifest.yml");
const text = readFileSync(manifest, "utf8");
const next = text.replace(/(baseUrl:\s*)\S+/g, `$1${parsed.origin}`);
if (next === text) {
  console.log("manifest.yml already uses that URL (or has no baseUrl).");
} else {
  writeFileSync(manifest, next);
  console.log(`remotes baseUrl set to ${parsed.origin}`);
}
