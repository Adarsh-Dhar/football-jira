import { randomUUID } from "node:crypto";

import { getDatabaseClient } from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  consentRequired,
  guardianNotFound,
  playerNotFound,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createConsentEvent } from "../events/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  ConsentRepository,
  toConsent,
  toConsentHistoryEntry,
} from "../repositories/consent.repository.ts";
import type { GuardianConsentRow } from "../repositories/consent.repository.ts";
import { GuardianRepository } from "../repositories/guardian.repository.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";

function eventMeta(
  clubId: string,
  actorId: string | undefined,
  consentId: string,
) {
  return {
    clubId,
    aggregateType: "consent",
    aggregateId: consentId,
    correlationId: randomUUID(),
    actorId,
  };
}

function consentPayload(row: GuardianConsentRow) {
  return {
    consentId: row.id,
    playerId: row.player_id,
    guardianId: row.guardian_id,
    consentType: row.consent_type,
    status: row.status,
  };
}

export class ConsentService {
  private readonly consents: ConsentRepository;
  private readonly players: PlayerRepository;
  private readonly guardians: GuardianRepository;

  constructor(private readonly db: SqlClient) {
    this.consents = new ConsentRepository(db);
    this.players = new PlayerRepository(db);
    this.guardians = new GuardianRepository(db);
  }

  async createRequest(
    clubId: string,
    actorId: string | undefined,
    input: {
      playerId: string;
      guardianId: string;
      consentType: string;
      purpose: string;
      version?: string;
      validUntil?: string;
    },
  ) {
    const [player, guardian] = await Promise.all([
      this.players.findById(clubId, input.playerId),
      this.guardians.findById(clubId, input.guardianId),
    ]);

    if (!player) {
      throw playerNotFound(input.playerId);
    }
    if (!guardian) {
      throw guardianNotFound(input.guardianId);
    }

    const relationship = await this.guardians.getRelationship({
      clubId,
      playerId: input.playerId,
      guardianId: input.guardianId,
      activeOnly: true,
    });

    if (!relationship) {
      throw consentRequired({
        playerId: input.playerId,
        guardianId: input.guardianId,
        reason: "no_active_guardian_relationship",
      });
    }

    const consent = await this.consents.create({
      clubId,
      playerId: input.playerId,
      guardianId: input.guardianId,
      consentType: input.consentType,
      purpose: input.purpose,
      version: input.version,
      validUntil: input.validUntil,
    });

    await this.consents.recordHistory({
      clubId,
      consent,
      action: "requested",
      actorId,
    });

    await new EventOutboxWriter(this.db).append(
      createConsentEvent(
        "requested",
        consentPayload(consent),
        eventMeta(clubId, actorId, consent.id),
      ),
    );

    return toConsent(consent);
  }

  /** Club-wide consent list; playerId/guardianId filters optional. */
  async list(
    clubId: string,
    query: {
      playerId?: string;
      guardianId?: string;
      consentType?: string;
      status?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.consents.list(clubId, {
      playerId: query.playerId,
      guardianId: query.guardianId,
      consentType: query.consentType,
      status: query.status,
      page,
      limit,
    });
    return {
      data: rows.map(toConsent),
      meta: { total, page, limit },
    };
  }

  async listForPlayer(
    clubId: string,
    playerId: string,
    query: { page?: number; limit?: number },
  ) {
    const player = await this.players.findById(clubId, playerId);
    if (!player) {
      throw playerNotFound(playerId);
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const { rows, total } = await this.consents.list(clubId, {
      playerId,
      page,
      limit,
    });

    return {
      data: rows.map(toConsent),
      meta: { total, page, limit },
    };
  }

  async get(clubId: string, consentId: string) {
    const row = await this.consents.findById(clubId, consentId);
    if (!row) {
      throw consentNotFound(consentId);
    }
    return toConsent(row);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    consentId: string,
    fields: {
      purpose?: string;
      version?: string;
      validUntil?: string;
    },
  ) {
    const existing = await this.consents.findById(clubId, consentId);
    if (!existing) {
      throw consentNotFound(consentId);
    }
    if (existing.status !== "pending") {
      throw new HttpError(
        409,
        "Only pending consent requests can be updated",
        { code: "conflict" },
      );
    }

    const updated = await this.consents.update(
      clubId,
      consentId,
      fields,
    );
    if (!updated) {
      throw consentNotFound(consentId);
    }

    await this.consents.recordHistory({
      clubId,
      consent: updated,
      action: "updated",
      actorId,
      metadata: { changes: Object.keys(fields) },
    });

    return toConsent(updated);
  }

  /**
   * Record a grant. Only a guardian whose player_guardians
   * link has can_consent = true may grant consent; staff
   * recording on the guardian's behalf still requires that
   * permission flag on the relationship.
   */
  async approve(
    clubId: string,
    actorId: string | undefined,
    consentId: string,
    notes?: string,
  ) {
    const consent = await this.consents.findById(clubId, consentId);
    if (!consent) {
      throw consentNotFound(consentId);
    }
    if (consent.status !== "pending") {
      throw new HttpError(
        409,
        `Cannot approve a consent in status '${consent.status}'`,
        { code: "conflict" },
      );
    }

    const relationship = await this.guardians.getRelationship({
      clubId,
      playerId: consent.player_id,
      guardianId: consent.guardian_id,
      activeOnly: true,
    });

    if (!relationship?.can_consent) {
      throw new HttpError(
        403,
        "Guardian is not permitted to grant consent for this player",
        { code: "forbidden" },
      );
    }

    const updated = await this.consents.transitionStatus({
      clubId,
      consentId,
      status: "granted",
      actorId,
      notes,
    });
    if (!updated) {
      throw consentNotFound(consentId);
    }

    await new EventOutboxWriter(this.db).append(
      createConsentEvent(
        "granted",
        consentPayload(updated),
        eventMeta(clubId, actorId, consentId),
      ),
    );

    return toConsent(updated);
  }

  async withdraw(
    clubId: string,
    actorId: string | undefined,
    consentId: string,
    notes?: string,
  ) {
    const consent = await this.consents.findById(clubId, consentId);
    if (!consent) {
      throw consentNotFound(consentId);
    }
    if (!["pending", "granted"].includes(consent.status)) {
      throw new HttpError(
        409,
        `Cannot withdraw a consent in status '${consent.status}'`,
        { code: "conflict" },
      );
    }

    const updated = await this.consents.transitionStatus({
      clubId,
      consentId,
      status: "withdrawn",
      actorId,
      notes,
    });
    if (!updated) {
      throw consentNotFound(consentId);
    }

    await new EventOutboxWriter(this.db).append(
      createConsentEvent(
        "withdrawn",
        consentPayload(updated),
        eventMeta(clubId, actorId, consentId),
      ),
    );

    return toConsent(updated);
  }

  async getHistory(clubId: string, consentId: string) {
    const consent = await this.consents.findById(clubId, consentId);
    if (!consent) {
      throw consentNotFound(consentId);
    }

    const rows = await this.consents.listHistory(clubId, consentId);
    return rows.map(toConsentHistoryEntry);
  }

  /**
   * Validity check used by other routes (and the /check
   * endpoint). With a playerId, matches that player's granted
   * consent; without one, reports whether any granted consent
   * of the type/purpose exists in the club.
   */
  async checkValidity(
    clubId: string,
    input: {
      playerId?: string;
      consentType: string;
      purpose?: string;
      version?: string;
    },
  ) {
    if (input.playerId) {
      const player = await this.players.findById(
        clubId,
        input.playerId,
      );
      if (!player) {
        throw playerNotFound(input.playerId);
      }

      const consent = await this.consents.findValidConsent({
        clubId,
        playerId: input.playerId,
        consentType: input.consentType,
        purpose: input.purpose,
        version: input.version,
      });

      return {
        valid: consent !== null,
        consent: consent ? toConsent(consent) : null,
      };
    }

    const { rows } = await this.consents.list(clubId, {
      consentType: input.consentType,
      status: "granted",
      page: 1,
      limit: 1,
    });

    const consent = rows[0] ?? null;
    const valid =
      consent !== null &&
      (!input.purpose || consent.purpose === input.purpose) &&
      (!input.version || consent.version === input.version);

    return {
      valid,
      consent: valid && consent ? toConsent(consent) : null,
    };
  }
}

function consentNotFound(consentId: string) {
  return new HttpError(404, "Consent record not found", {
    code: "not_found",
    details: { consentId },
  });
}

export async function getConsentService(): Promise<ConsentService> {
  return new ConsentService(await getDatabaseClient());
}
