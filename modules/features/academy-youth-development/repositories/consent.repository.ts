import type { SqlClient } from "../database/database.types.ts";
import { databaseError } from "../errors/index.ts";

export interface GuardianConsentRow {
  id: string;
  club_id: string;
  player_id: string;
  guardian_id: string;
  consent_type: string;
  status: string;
  granted_at: string | Date | null;
  expires_at: string | Date | null;
  withdrawn_at: string | Date | null;
  purpose: string | null;
  version: string | null;
  valid_until: string | Date | null;
  metadata: unknown;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ConsentHistoryRow {
  id: string;
  club_id: string;
  consent_id: string;
  player_id: string;
  guardian_id: string;
  action: string;
  actor_id: string | null;
  notes: string | null;
  metadata: unknown;
  created_at: string | Date;
}

export interface ConsentListOptions {
  playerId?: string;
  guardianId?: string;
  consentType?: string;
  status?: string;
  page: number;
  limit: number;
}

function iso(value: string | Date | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return value instanceof Date
    ? value.toISOString()
    : String(value);
}

export function toConsent(row: GuardianConsentRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    playerId: row.player_id,
    guardianId: row.guardian_id,
    consentType: row.consent_type,
    status: row.status,
    grantedAt: iso(row.granted_at),
    expiresAt: iso(row.expires_at),
    withdrawnAt: iso(row.withdrawn_at),
    purpose: row.purpose ?? undefined,
    version: row.version ?? undefined,
    validUntil: iso(row.valid_until),
    metadata:
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : {},
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export type Consent = ReturnType<typeof toConsent>;

export function toConsentHistoryEntry(row: ConsentHistoryRow) {
  return {
    id: row.id,
    clubId: row.club_id,
    consentId: row.consent_id,
    playerId: row.player_id,
    guardianId: row.guardian_id,
    action: row.action,
    actorId: row.actor_id ?? undefined,
    notes: row.notes ?? undefined,
    metadata:
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : {},
    createdAt: iso(row.created_at),
  };
}

export type ConsentHistoryEntry = ReturnType<
  typeof toConsentHistoryEntry
>;

const CONSENT_STATUSES = new Set([
  "pending",
  "granted",
  "withdrawn",
  "expired",
  "rejected",
]);

export class ConsentRepository {
  constructor(private readonly db: SqlClient) {}

  async create(input: {
    clubId: string;
    playerId: string;
    guardianId: string;
    consentType: string;
    purpose?: string;
    version?: string;
    validUntil?: string;
    metadata?: Record<string, unknown>;
  }): Promise<GuardianConsentRow> {
    const result = await this.db.query<GuardianConsentRow>(
      `INSERT INTO guardian_consents
         (club_id, player_id, guardian_id, consent_type,
          purpose, version, valid_until, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
       RETURNING *`,
      [
        input.clubId,
        input.playerId,
        input.guardianId,
        input.consentType,
        input.purpose ?? null,
        input.version ?? null,
        input.validUntil ?? null,
        JSON.stringify(input.metadata ?? {}),
      ],
    );

    const row = result.rows[0];
    if (!row) {
      throw databaseError("Failed to create consent request");
    }
    return row;
  }

  async findById(
    clubId: string,
    consentId: string,
  ): Promise<GuardianConsentRow | null> {
    const result = await this.db.query<GuardianConsentRow>(
      `SELECT * FROM guardian_consents
       WHERE club_id = $1 AND id = $2`,
      [clubId, consentId],
    );
    return result.rows[0] ?? null;
  }

  async list(
    clubId: string,
    options: ConsentListOptions,
  ): Promise<{ rows: GuardianConsentRow[]; total: number }> {
    const conditions = ["club_id = $1"];
    const params: unknown[] = [clubId];

    const add = (clause: string, value: unknown) => {
      params.push(value);
      conditions.push(clause.replace("?", `$${params.length}`));
    };

    if (options.playerId) add("player_id = ?", options.playerId);
    if (options.guardianId) add("guardian_id = ?", options.guardianId);
    if (options.consentType) add("consent_type = ?", options.consentType);
    if (options.status) {
      if (!CONSENT_STATUSES.has(options.status)) {
        throw databaseError(`Unknown consent status: ${options.status}`);
      }
      add("status = ?", options.status);
    }

    const where = conditions.join(" AND ");
    const offset = (options.page - 1) * options.limit;

    const [rowsResult, countResult] = await Promise.all([
      this.db.query<GuardianConsentRow>(
        `SELECT * FROM guardian_consents
         WHERE ${where}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, options.limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM guardian_consents
         WHERE ${where}`,
        params,
      ),
    ]);

    return {
      rows: rowsResult.rows,
      total: Number(countResult.rows[0]?.count ?? 0),
    };
  }

  async update(
    clubId: string,
    consentId: string,
    fields: {
      purpose?: string;
      version?: string;
      validUntil?: string | null;
    },
  ): Promise<GuardianConsentRow | null> {
    const sets: string[] = [];
    const params: unknown[] = [clubId, consentId];

    if (fields.purpose !== undefined) {
      params.push(fields.purpose);
      sets.push(`purpose = $${params.length}`);
    }
    if (fields.version !== undefined) {
      params.push(fields.version);
      sets.push(`version = $${params.length}`);
    }
    if (fields.validUntil !== undefined) {
      params.push(fields.validUntil);
      sets.push(`valid_until = $${params.length}`);
    }

    if (sets.length === 0) {
      return this.findById(clubId, consentId);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);

    const result = await this.db.query<GuardianConsentRow>(
      `UPDATE guardian_consents
       SET ${sets.join(", ")}
       WHERE club_id = $1 AND id = $2
       RETURNING *`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /**
   * Transition a consent to a new status. Only pending rows can
   * be approved/rejected/withdrawn; terminal states are final.
   */
  async transitionStatus(input: {
    clubId: string;
    consentId: string;
    status: "granted" | "rejected" | "withdrawn" | "expired";
    actorId?: string;
    notes?: string;
  }): Promise<GuardianConsentRow | null> {
    const timestamps: Record<string, string> = {
      granted: "granted_at = now()",
      rejected: "withdrawn_at = NULL",
      withdrawn: "withdrawn_at = now()",
      expired: "withdrawn_at = NULL",
    };

    const result = await this.db.query<GuardianConsentRow>(
      `UPDATE guardian_consents
       SET status = $3,
           ${timestamps[input.status]},
           expires_at = CASE
             WHEN $3 = 'granted' AND valid_until IS NOT NULL
               THEN valid_until
             ELSE expires_at
           END,
           updated_at = now()
       WHERE club_id = $1
         AND id = $2
         AND status IN ('pending', 'granted')
       RETURNING *`,
      [input.clubId, input.consentId, input.status],
    );

    const row = result.rows[0] ?? null;

    if (row) {
      await this.recordHistory({
        clubId: input.clubId,
        consent: row,
        action:
          input.status === "granted"
            ? "approved"
            : input.status,
        actorId: input.actorId,
        notes: input.notes,
      });
    }

    return row;
  }

  async recordHistory(input: {
    clubId: string;
    consent: GuardianConsentRow;
    action:
      | "requested"
      | "approved"
      | "rejected"
      | "withdrawn"
      | "expired"
      | "updated";
    actorId?: string;
    notes?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await this.db.query(
      `INSERT INTO guardian_consent_history
         (club_id, consent_id, player_id, guardian_id,
          action, actor_id, notes, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
      [
        input.clubId,
        input.consent.id,
        input.consent.player_id,
        input.consent.guardian_id,
        input.action,
        input.actorId ?? null,
        input.notes ?? null,
        JSON.stringify(input.metadata ?? {}),
      ],
    );
  }

  async listHistory(
    clubId: string,
    consentId: string,
  ): Promise<ConsentHistoryRow[]> {
    const result = await this.db.query<ConsentHistoryRow>(
      `SELECT * FROM guardian_consent_history
       WHERE club_id = $1 AND consent_id = $2
       ORDER BY created_at ASC`,
      [clubId, consentId],
    );
    return result.rows;
  }

  /**
   * Find a currently-valid granted consent matching the
   * requested type/purpose/version. Purpose and version only
   * constrain the match when the caller supplies them.
   */
  async findValidConsent(input: {
    clubId: string;
    playerId: string;
    consentType: string;
    purpose?: string;
    version?: string;
  }): Promise<GuardianConsentRow | null> {
    const conditions = [
      "club_id = $1",
      "player_id = $2",
      "consent_type = $3",
      "status = 'granted'",
      "(expires_at IS NULL OR expires_at > now())",
      "(valid_until IS NULL OR valid_until > now())",
    ];
    const params: unknown[] = [
      input.clubId,
      input.playerId,
      input.consentType,
    ];

    if (input.purpose) {
      params.push(input.purpose);
      conditions.push(`purpose = $${params.length}`);
    }
    if (input.version) {
      params.push(input.version);
      conditions.push(`version = $${params.length}`);
    }

    const result = await this.db.query<GuardianConsentRow>(
      `SELECT * FROM guardian_consents
       WHERE ${conditions.join(" AND ")}
       ORDER BY granted_at DESC NULLS LAST
       LIMIT 1`,
      params,
    );
    return result.rows[0] ?? null;
  }

  /** Mark granted consents past their expiry as expired. */
  async expireOverdue(consentId?: string): Promise<number> {
    const result = await this.db.query<{ id: string }>(
      `UPDATE guardian_consents
       SET status = 'expired', updated_at = now()
       WHERE status = 'granted'
         AND (
           (expires_at IS NOT NULL AND expires_at <= now())
           OR (valid_until IS NOT NULL AND valid_until <= now())
         )
         ${consentId ? "AND id = $1" : ""}
       RETURNING id`,
      consentId ? [consentId] : [],
    );
    return result.rows.length;
  }
}
