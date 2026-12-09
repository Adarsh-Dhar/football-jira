import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Per-request tenant context.
 *
 * requireClubContext() runs the rest of the request inside
 * runWithClubContext(). The pg adapter reads it and issues
 * set_config('app.club_id', ...) on the connection it uses, which is
 * what the row-level-security policies check.
 *
 * Background workers have no request: wrap each unit of work in
 * runWithClubContext(event.clubId, ...) instead.
 */
interface ClubStore {
  clubId: string;
}

const storage = new AsyncLocalStorage<ClubStore>();

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function runWithClubContext<T>(clubId: string, fn: () => T): T {
  if (!isUuid(clubId)) {
    throw new Error(
      `Invalid club id for database context: ${JSON.stringify(clubId)}`,
    );
  }
  return storage.run({ clubId }, fn);
}

export function getClubId(): string | undefined {
  return storage.getStore()?.clubId;
}
