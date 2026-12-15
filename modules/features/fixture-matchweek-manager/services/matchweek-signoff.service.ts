import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  MatchweekSignoffRepository,
  toMatchweekSignoff,
} from "../repositories/matchweek-signoff.repository.ts";
import { MatchweekRepository } from "../repositories/matchweek.repository.ts";
import {
  invalidInput,
  matchweekNotFound,
} from "../errors/index.ts";
import {
  MATCHWEEK_SIGNOFF_DEPARTMENTS,
  MATCHWEEK_SIGNOFF_STATUSES,
} from "../utils/index.ts";
import { accessDenied } from "../errors/index.ts";
import { permissionMatches } from "../../../shared/permissions/matcher.ts";

export interface MatchweekSignoffListQuery {
  matchweekId?: string;
}

export interface UpsertMatchweekSignoffInput {
  matchweekId: string;
  department: string;
  status: string;
  notes?: string;
}

export class MatchweekSignoffService {
  private readonly signoffs: MatchweekSignoffRepository;
  private readonly matchweeks: MatchweekRepository;

  constructor(private readonly db: SqlClient) {
    this.signoffs = new MatchweekSignoffRepository(db);
    this.matchweeks = new MatchweekRepository(db);
  }

  /**
   * Lists stored sign-offs for a matchweek. Departments that have
   * never been attested are NOT materialised here - the frontend
   * renders the full department list from
   * MATCHWEEK_SIGNOFF_DEPARTMENTS and treats missing rows as
   * pending, so reads stay side-effect free.
   */
  async list(clubId: string, query: MatchweekSignoffListQuery) {
    if (!query.matchweekId) {
      throw invalidInput("matchweekId is required");
    }
    const matchweek = await this.matchweeks.findById(
      clubId,
      query.matchweekId,
    );
    if (!matchweek) {
      throw matchweekNotFound(query.matchweekId);
    }

    const rows = await this.signoffs.list(clubId, query.matchweekId);
    return {
      departments: MATCHWEEK_SIGNOFF_DEPARTMENTS,
      items: rows.map(toMatchweekSignoff),
    };
  }

  /**
   * Creates or updates the sign-off for one department. The route
   * admits holders of the operations manage grant or any
   * department-scoped grant; here we narrow that to the specific
   * department being attested so a medical grant cannot sign
   * "operations". Reopening (status back to "pending") clears the
   * decision audit fields; signing or declining stamps the acting
   * user and time.
   */
  async upsert(
    clubId: string,
    actorId: string | undefined,
    permissions: readonly string[] | undefined,
    input: UpsertMatchweekSignoffInput,
  ) {
    if (
      !MATCHWEEK_SIGNOFF_DEPARTMENTS.includes(
        input.department as never,
      )
    ) {
      throw invalidInput(
        `Unknown sign-off department: ${input.department}`,
      );
    }
    if (
      !MATCHWEEK_SIGNOFF_STATUSES.includes(input.status as never)
    ) {
      throw invalidInput(
        `Unknown sign-off status: ${input.status}`,
      );
    }

    const grants = permissions ?? [];
    const departmentGrant = `fixt.matchweek-signoffs.${input.department}.manage`;
    const allowed = grants.some(
      (grant) =>
        permissionMatches(grant, "fixt.matchweek-signoffs.manage") ||
        permissionMatches(grant, departmentGrant),
    );
    if (!allowed) {
      throw accessDenied(
        `Missing sign-off permission for department "${input.department}"`,
      );
    }

    const matchweek = await this.matchweeks.findById(
      clubId,
      input.matchweekId,
    );
    if (!matchweek) {
      throw matchweekNotFound(input.matchweekId);
    }
    if (matchweek.status === "completed") {
      throw invalidInput(
        `Matchweek ${input.matchweekId} is completed`,
      );
    }

    const decided = input.status !== "pending";
    const fields = {
      status: input.status,
      notes: input.notes ?? null,
      decidedBy: decided ? (actorId ?? null) : null,
      decidedAt: decided ? new Date().toISOString() : null,
    };

    const existing = await this.signoffs.findByDepartment(
      clubId,
      input.matchweekId,
      input.department,
    );

    const row = existing
      ? await this.signoffs.update(clubId, existing.id, fields)
      : await this.signoffs.create({
          clubId,
          matchweekId: input.matchweekId,
          department: input.department,
          status: input.status,
          notes: input.notes,
          decidedBy: fields.decidedBy ?? undefined,
        });

    if (!row) {
      throw invalidInput("Failed to save matchweek sign-off");
    }
    return toMatchweekSignoff(row);
  }
}

export async function getMatchweekSignoffService(): Promise<MatchweekSignoffService> {
  return new MatchweekSignoffService(await getDatabaseClient());
}
