import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Per-request tenant context.
 *
 * requireClubContext() runs the rest of the request inside
 * runWithClubContext(). The pg adapter reads it and issues
 * set_config('app.club_id', ...) on the connection it uses, which is
 * what the row-level-security policies check.
 *
 * The optional actorUserId is the internal user id
 * (platform_forge_user_access.internal_user_id) of the caller. The
 * adapter exposes it to Postgres as app.actor_user_id so
 * database-enforced policies (e.g. the Forge access-audit read
 * policy) can verify club authorisation without trusting the app
 * layer.
 *
 * Background workers have no request: wrap each unit of work in
 * runWithClubContext(event.clubId, ...) instead.
 */
interface ClubStore {
  clubId: string;
  actorUserId?: string;
}

const storage = new AsyncLocalStorage<ClubStore>();

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function runWithClubContext<T>(
  clubId: string,
  fn: () => T,
  actorUserId?: string,
): T {
  if (!isUuid(clubId)) {
    throw new Error(
      `Invalid club id for database context: ${JSON.stringify(clubId)}`,
    );
  }
  // The actor id is cast to uuid inside Postgres; a non-uuid value
  // could never match a membership row anyway, so it is dropped
  // rather than risking a cast error mid-request.
  const actor =
    actorUserId && isUuid(actorUserId) ? actorUserId : undefined;
  return storage.run({ clubId, actorUserId: actor }, fn);
}

export function getClubId(): string | undefined {
  return storage.getStore()?.clubId;
}

export function getActorUserId(): string | undefined {
  return storage.getStore()?.actorUserId;
}
