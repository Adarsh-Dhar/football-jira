import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ScoutAccountsRepository,
  toScoutAccount,
} from "../repositories/scout-accounts.repository.ts";
import { invalidInput } from "../errors/index.ts";
import { paginatedResult } from "../utils/index.ts";

export interface ScoutsListQuery {
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

/**
 * Scout account links connect an hr_staff record to the authenticated
 * user so assignment/report ownership can be resolved server-side.
 * Linking is an administrative action. linkSelf exists for the
 * service layer but its route is manager-only: otherwise any scout
 * could claim any staff record.
 */
export class ScoutsService {
  private readonly repo: ScoutAccountsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutAccountsRepository(db);
  }

  async list(clubId: string, query: ScoutsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.repo.list(clubId, { page, limit });
    return paginatedResult(rows.map(toScoutAccount), total, page, limit);
  }

  /** The caller's own scout account, or null when unlinked. */
  async me(clubId: string, userId: string | undefined) {
    if (!userId) return null;
    const row = await this.repo.findByUser(clubId, userId);
    return row ? toScoutAccount(row) : null;
  }

  private async assertStaffExists(clubId: string, staffId: string) {
    const result = await this.db.query<{ id: string }>(
      `SELECT * FROM hr_staff WHERE club_id = $1 AND id = $2`,
      [clubId, staffId],
    );
    if (!result.rows[0]) {
      throw invalidInput("The staff member does not belong to this club");
    }
  }

  private async assertUserNotLinked(
    clubId: string,
    staffId: string,
    userId: string,
  ) {
    const byUser = await this.repo.findByUser(clubId, userId);
    if (byUser && byUser.staff_id !== staffId) {
      throw invalidInput(
        "This user account is already linked to another staff member",
      );
    }
    const byStaff = await this.repo.findByStaff(clubId, staffId);
    if (byStaff && byStaff.user_id !== userId) {
      throw invalidInput(
        "This staff member is already linked to another user account",
      );
    }
  }

  private async linkRecord(
    clubId: string,
    staffId: string,
    userId: string,
  ) {
    await this.assertStaffExists(clubId, staffId);
    await this.assertUserNotLinked(clubId, staffId, userId);

    const existing = await this.repo.findByUser(clubId, userId);
    if (existing?.staff_id === staffId) {
      // Idempotent: linking the same pair again returns the record.
      const staff = await this.repo.findByStaff(clubId, staffId);
      return toScoutAccount(staff ?? existing);
    }

    return withTransaction(this.db, async (tx) => {
      const repo = new ScoutAccountsRepository(tx);
      const row = await repo.create({ clubId, staffId, userId });
      return toScoutAccount(row);
    });
  }

  /** Manager links a staff record to a user account. */
  async link(
    clubId: string,
    staffId: string,
    userId: string,
  ) {
    return this.linkRecord(clubId, staffId, userId);
  }

  /**
   * Active club members (login accounts) that a staff record can be
   * linked to, flagged when they already have a scout link.
   */
  async listMembers(clubId: string) {
    const result = await this.db.query<{
      user_id: string;
      atlassian_account_id: string | null;
      roles: string[] | null;
    }>(
      `SELECT DISTINCT ON (internal_user_id)
              internal_user_id AS user_id,
              atlassian_account_id,
              roles
         FROM platform_forge_user_access
        WHERE club_ref = $1 AND is_active
        ORDER BY internal_user_id, updated_at DESC`,
      [clubId],
    );
    const linked = await this.repo.list(clubId, { page: 1, limit: 1000 });
    const linkedUsers = new Set(linked.rows.map((row) => row.user_id));
    return result.rows.map((row) => ({
      userId: String(row.user_id),
      accountId: row.atlassian_account_id ?? null,
      roles: row.roles ?? [],
      linked: linkedUsers.has(String(row.user_id)),
    }));
  }

  /** A scout links their own login to their staff record. */
  async linkSelf(clubId: string, userId: string | undefined, staffId: string) {
    if (!userId) {
      throw invalidInput("Authenticated user context is required");
    }
    return this.linkRecord(clubId, staffId, userId);
  }
}

export async function getScoutsService(): Promise<ScoutsService> {
  return new ScoutsService(await getDatabaseClient());
}
