import type { SqlClient } from "../database/database.types.ts";
import { getDatabaseClient } from "../database/index.ts";
import type { AuthPrincipal } from "../middleware/authenticate.ts";
import {
  configureAuditWriter,
} from "../middleware/audit-access.ts";
import {
  configureConsentService,
} from "../middleware/verify-guardian-consent.ts";
import {
  configureGuardianAccess,
} from "../middleware/check-guardian-access.ts";
import {
  configurePlayerAccess,
} from "../middleware/check-player-access.ts";
import { createDatabaseAuditWriter } from "../repositories/audit.repository.ts";
import { ConsentRepository } from "../repositories/consent.repository.ts";
import { GuardianRepository } from "../repositories/guardian.repository.ts";

function staffHas(
  principal: AuthPrincipal,
  prefixes: readonly string[],
): boolean {
  const permissions = principal.permissions ?? [];
  return prefixes.some((prefix) =>
    permissions.some((p) => p === prefix || p.startsWith(prefix)),
  );
}

/**
 * DB-backed player access:
 * - Guardian principals pass only for players they are
 *   actively linked to (or claimed via playerIds).
 * - Staff need an academy.players.* permission.
 */
async function checkPlayerAccess(
  db: SqlClient,
  principal: AuthPrincipal,
  playerId: string,
): Promise<boolean> {
  if (principal.guardianId) {
    if (principal.playerIds?.includes(playerId)) {
      return true;
    }
    const clubId = principal.clubId ?? principal.clubIds?.[0];
    if (!clubId) {
      return false;
    }
    const guardians = new GuardianRepository(db);
    const link = await guardians.getRelationship({
      clubId,
      playerId,
      guardianId: principal.guardianId,
      activeOnly: true,
    });
    return link !== null;
  }

  return staffHas(principal, ["academy.players."]);
}

/**
 * DB-backed guardian access:
 * - Guardian principals pass for their own guardian record,
 *   or for a player they are linked to.
 * - Staff need guardians/players permissions.
 */
async function checkGuardianAccess(
  db: SqlClient,
  principal: AuthPrincipal,
  context: { guardianId?: string; playerId?: string },
): Promise<boolean> {
  const staffAllowed = staffHas(principal, [
    "academy.guardians.",
    "academy.players.",
  ]);

  if (!principal.guardianId) {
    return staffAllowed;
  }

  if (context.guardianId === principal.guardianId) {
    return true;
  }

  if (principal.playerIds?.includes(context.playerId ?? "")) {
    return true;
  }

  const clubId = principal.clubId ?? principal.clubIds?.[0];
  if (!clubId || !context.playerId) {
    return false;
  }

  const guardians = new GuardianRepository(db);
  const link = await guardians.getRelationship({
    clubId,
    playerId: context.playerId,
    guardianId: principal.guardianId,
    activeOnly: true,
  });
  return link !== null;
}

/**
 * DB-backed consent checker for requireGuardianConsent:
 * a valid consent is a granted, unexpired record matching
 * type/purpose/version for the player.
 */
async function checkConsent(
  db: SqlClient,
  input: {
    playerId: string;
    consentType: string;
    purpose: string;
    version?: string;
    clubId?: string;
  },
): Promise<boolean> {
  if (!input.clubId) {
    return false;
  }
  const consents = new ConsentRepository(db);
  const consent = await consents.findValidConsent({
    clubId: input.clubId,
    playerId: input.playerId,
    consentType: input.consentType,
    purpose: input.purpose,
    version: input.version,
  });
  return consent !== null;
}

/**
 * Wires the module's data-backed access providers:
 * player scoping, guardian scoping, consent verification and
 * the audit writer. Call once at application startup after
 * configureDatabase() and configureAuthentication().
 *
 * Club membership and permission checks remain claim-based
 * (configureClubAccess / configureAuthorization) because the
 * identity provider owns role mapping.
 */
export function configureAcademyAccess(): void {
  const db = () => getDatabaseClient();

  configurePlayerAccess(async (principal, playerId) =>
    checkPlayerAccess(await db(), principal, playerId),
  );

  configureGuardianAccess(async (principal, context) =>
    checkGuardianAccess(await db(), principal, context),
  );

  configureConsentService(async (input) =>
    checkConsent(await db(), input),
  );

  configureAuditWriter(createDatabaseAuditWriter(db));
}

