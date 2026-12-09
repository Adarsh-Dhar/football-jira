import {
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";

export function sha256(
  value: string | Buffer,
): string {
  return createHash("sha256")
    .update(value)
    .digest("hex");
}

export function hmacSha256(
  value: string | Buffer,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(value)
    .digest("hex");
}

export function safeEqualHex(
  first: string,
  second: string,
): boolean {
  if (
    !/^[a-f0-9]+$/i.test(first) ||
    !/^[a-f0-9]+$/i.test(second) ||
    first.length % 2 !== 0 ||
    second.length % 2 !== 0
  ) {
    return false;
  }

  const a = Buffer.from(first, "hex");
  const b = Buffer.from(second, "hex");

  return (
    a.length === b.length &&
    timingSafeEqual(a, b)
  );
}
