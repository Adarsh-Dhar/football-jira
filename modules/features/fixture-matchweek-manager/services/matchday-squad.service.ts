import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { withTransaction } from "../../academy-youth-development/database/index.ts";
import {
  FixtureRepository,
} from "../repositories/fixture.repository.ts";
import {
  MatchdaySquadRepository,
  toMatchdaySquad,
} from "../repositories/matchday-squad.repository.ts";
import {
  TeamSheetRepository,
  toTeamSheet,
} from "../repositories/team-sheet.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fixtureNotFound,
  databaseError,
  matchdaySquadNotFound,
  matchdaySquadInvalidTransition,
  matchdaySquadFixtureNotSelectable,
  matchdaySquadPlayerIneligible,
} from "../errors/index.ts";
import {
  DbMatchdayEligibilityChecker,
  acquireEligibilityCompetitionLocks,
  acquireEligibilityLock,
  acquireEligibilityLocks,
  resolveEligibilityCompetition,
  squadSizeLimits,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import type {
  MatchdayEligibilityChecker,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchdaySquadEvent } from "../events/index.ts";
import {
  MATCHDAY_SQUAD_STATUSES,
  domainEventMeta,
  nowIso,
  paginatedResult,
} from "../utils/index.ts";

export interface MatchdaySquadListQuery {
  status?: string;
  fixtureId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchdaySquadInput {
  fixtureId: string;
  playerId: string;
  role?: string;
  status?: string;
}

export interface UpdateMatchdaySquadInput {
  role?: string;
  status?: string;
}

export interface SaveTeamSheetInput {
  fixtureId: string;
  formation: string;
  starterCount?: number;
}

/** Fixture statuses for which squad selection is allowed. */
const SELECTABLE_FIXTURE_STATUSES = ["scheduled", "postponed"];

export class MatchdaySquadService {
  private readonly squads: MatchdaySquadRepository;
  private readonly fixtures: FixtureRepository;
  private readonly teamSheets: TeamSheetRepository;

  constructor(
    private readonly db: SqlClient,
    private readonly eligibility: MatchdayEligibilityChecker = new DbMatchdayEligibilityChecker(
      db,
    ),
  ) {
    this.squads = new MatchdaySquadRepository(db);
    this.fixtures = new FixtureRepository(db);
    this.teamSheets = new TeamSheetRepository(db);
  }

  /** Checker bound to the transaction when the default DB checker is in use. */
  private txEligibility(tx: SqlClient): MatchdayEligibilityChecker {
    return this.eligibility instanceof DbMatchdayEligibilityChecker
      ? new DbMatchdayEligibilityChecker(tx)
      : this.eligibility;
  }

  /**
   * Once a team sheet is locked the matchday squad is frozen: no
   * selection may be added, moved or re-approved until the sheet is
   * explicitly unlocked by re-opening selection (a future workflow -
   * for now locking is one-way for the fixture's current status).
   */
  private async assertTeamSheetNotLocked(
    db: SqlClient,
    clubId: string,
    fixtureId: string,
  ): Promise<void> {
    const sheet = await new TeamSheetRepository(db).findByFixture(
      clubId,
      fixtureId,
    );
    if (sheet?.status === "locked") {
      throw matchdaySquadInvalidTransition({
        reason: "Team sheet is locked for this fixture",
        fixtureId,
      });
    }
  }

  async list(clubId: string, query: MatchdaySquadListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !MATCHDAY_SQUAD_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown squad status: ${query.status}`);
    }

    const { rows, total } = await this.squads.list(clubId, {
      status: query.status,
      fixtureId: query.fixtureId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toMatchdaySquad), total, page, limit);
  }

  async get(clubId: string, selectionId: string) {
    const row = await this.squads.findById(clubId, selectionId);
    if (!row) {
      throw matchdaySquadNotFound(selectionId);
    }
    return toMatchdaySquad(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateMatchdaySquadInput,
    correlationId?: string,
  ) {
    // Eligibility evaluation, the per-player advisory lock and the
    // insert share one transaction so a player cannot become
    // ineligible between validation and the write without the lock
    // serialising the competing update.
    return withTransaction(this.db, async (tx) => {
      const fixtures = new FixtureRepository(tx);
      const squads = new MatchdaySquadRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      let eligibilitySnapshot: unknown;

      const fixture = await fixtures.findById(clubId, input.fixtureId);
      if (!fixture) {
        throw fixtureNotFound(input.fixtureId);
      }
      if (!SELECTABLE_FIXTURE_STATUSES.includes(fixture.status)) {
        throw matchdaySquadFixtureNotSelectable({
          fixtureId: input.fixtureId,
          status: fixture.status,
        });
      }
      await this.assertTeamSheetNotLocked(tx, clubId, input.fixtureId);

      if (input.status && !MATCHDAY_SQUAD_STATUSES.includes(input.status as never)) {
        throw invalidInput(`Unknown squad status: ${input.status}`);
      }

      if (input.status !== "excluded") {
        // Competition lock first, then the per-player lock, so a
        // competition-rule change cannot race this selection.
        const competition = await resolveEligibilityCompetition(tx, clubId, {
          fixtureId: input.fixtureId,
        });
        await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
        await acquireEligibilityLock(tx, clubId, input.playerId);
        const result = await eligibility.evaluate(
          clubId,
          input.playerId,
          { fixtureId: input.fixtureId },
        );
        if (!result.eligible) {
          throw matchdaySquadPlayerIneligible({
            playerId: input.playerId,
            blockers: result.blockers,
            warnings: result.warnings,
            unchecked: result.unchecked,
          });
        }
        eligibilitySnapshot = result;
      }

      const duplicate = await squads.findByFixtureAndPlayer(
        clubId,
        input.fixtureId,
        input.playerId,
      );
      if (duplicate) {
        throw invalidInput(
          "Player already has a squad selection for this fixture",
          { fixtureId: input.fixtureId, playerId: input.playerId },
        );
      }

      const selection = await squads.create({
        clubId,
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        role: input.role,
        status: input.status,
        eligibilitySnapshot,
      });

      await outbox.append(
        createMatchdaySquadEvent(
          "selected",
          toMatchdaySquad(selection),
          domainEventMeta(clubId, actorId, "matchday_squad", selection.id, correlationId),
        ),
      );

      return toMatchdaySquad(selection);
    });
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    fields: UpdateMatchdaySquadInput,
  ) {
    return withTransaction(this.db, async (tx) => {
      const squads = new MatchdaySquadRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      const existing = await squads.findById(clubId, selectionId);
      if (!existing) {
        throw matchdaySquadNotFound(selectionId);
      }
      await this.assertTeamSheetNotLocked(tx, clubId, existing.fixture_id);

      if (existing.approval_status !== "pending") {
        throw matchdaySquadInvalidTransition({
          reason: `Squad selection is ${existing.approval_status}`,
        });
      }

      if (fields.status && !MATCHDAY_SQUAD_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown squad status: ${fields.status}`);
      }

      // Moving a player INTO the matchday squad (status 'selected')
      // re-opens selection, so it must pass the same eligibility
      // rules as a new selection. Bench and excluded rows are not
      // playing, so they never need an eligibility verdict.
      let eligibilitySnapshot: unknown;
      if (fields.status === "selected") {
        const competition = await resolveEligibilityCompetition(tx, clubId, {
          fixtureId: existing.fixture_id,
        });
        await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
        await acquireEligibilityLock(tx, clubId, existing.player_id);
        const result = await eligibility.evaluate(
          clubId,
          existing.player_id,
          { fixtureId: existing.fixture_id },
        );
        if (!result.eligible) {
          throw matchdaySquadPlayerIneligible({
            playerId: existing.player_id,
            blockers: result.blockers,
            warnings: result.warnings,
            unchecked: result.unchecked,
          });
        }
        eligibilitySnapshot = result;
      }

      const updated = await squads.update(clubId, selectionId, {
        role: fields.role,
        status: fields.status,
        eligibilitySnapshot,
      });
      if (!updated) {
        throw matchdaySquadNotFound(selectionId);
      }

      await outbox.append(
        createMatchdaySquadEvent(
          "updated",
          { selectionId, changes: Object.keys(fields) },
          domainEventMeta(clubId, actorId, "matchday_squad", selectionId),
        ),
      );

      return toMatchdaySquad(updated);
    });
  }

  async approve(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const squads = new MatchdaySquadRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      const existing = await squads.findById(clubId, selectionId);
      if (!existing) {
        throw matchdaySquadNotFound(selectionId);
      }
      await this.assertTeamSheetNotLocked(tx, clubId, existing.fixture_id);
      if (existing.approval_status !== "pending") {
        throw matchdaySquadInvalidTransition({
          from: existing.approval_status,
          to: "approved",
        });
      }

      let eligibilitySnapshot: unknown;

      // Re-check at approval (finalisation) time under the lock:
      // the player may have been injured, suspended, deregistered
      // or had a contract lapse since selection. Excluded rows are
      // not being played, so they need no check.
      if (existing.status !== "excluded") {
        const competition = await resolveEligibilityCompetition(tx, clubId, {
          fixtureId: existing.fixture_id,
        });
        await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
        await acquireEligibilityLock(tx, clubId, existing.player_id);
        const result = await eligibility.evaluate(
          clubId,
          existing.player_id,
          { fixtureId: existing.fixture_id },
        );
        // Approval is the FINAL selection step: it requires verified
        // eligibility, not merely the absence of blockers. A player
        // whose mandatory checks could not be completed must not be
        // approved even when nothing has blocked them yet.
        if (!result.canFinalize) {
          throw matchdaySquadPlayerIneligible({
            playerId: existing.player_id,
            blockers: result.blockers,
            warnings: result.warnings,
            unchecked: result.unchecked,
          });
        }
        eligibilitySnapshot = result;
      }

      const updated = await squads.update(clubId, selectionId, {
        approvalStatus: "approved",
        reviewedBy: actorId ?? null,
        reviewedAt: nowIso(),
        eligibilitySnapshot,
      });
      if (!updated) {
        throw matchdaySquadNotFound(selectionId);
      }

      await outbox.append(
        createMatchdaySquadEvent(
          "approved",
          toMatchdaySquad(updated),
          domainEventMeta(clubId, actorId, "matchday_squad", selectionId, correlationId),
        ),
      );

      return toMatchdaySquad(updated);
    });
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    selectionId: string,
    correlationId?: string,
  ) {
    const existing = await this.squads.findById(clubId, selectionId);
    if (!existing) {
      throw matchdaySquadNotFound(selectionId);
    }
    await this.assertTeamSheetNotLocked(this.db, clubId, existing.fixture_id);
    if (existing.approval_status !== "pending") {
      throw matchdaySquadInvalidTransition({
        from: existing.approval_status,
        to: "rejected",
      });
    }

    const updated = await this.squads.update(clubId, selectionId, {
      approvalStatus: "rejected",
      status: "excluded",
      reviewedBy: actorId ?? null,
      reviewedAt: nowIso(),
    });
    if (!updated) {
      throw matchdaySquadNotFound(selectionId);
    }

    await new EventOutboxWriter(this.db).append(
      createMatchdaySquadEvent(
        "rejected",
        toMatchdaySquad(updated),
        domainEventMeta(clubId, actorId, "matchday_squad", selectionId, correlationId),
      ),
    );

    return toMatchdaySquad(updated);
  }

  // ------------------------------------------------ team sheet --

  /** Current team sheet for a fixture, or null when none exists. */
  async getTeamSheet(clubId: string, fixtureId: string) {
    const sheet = await this.teamSheets.findByFixture(clubId, fixtureId);
    return sheet ? toTeamSheet(sheet) : null;
  }

  /**
   * Persists the chosen formation (and expected starter count) for
   * a fixture. Draft sheets can be re-saved freely; a locked sheet
   * rejects further changes.
   */
  async saveTeamSheet(
    clubId: string,
    actorId: string | undefined,
    input: SaveTeamSheetInput,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const fixtures = new FixtureRepository(tx);
      const teamSheets = new TeamSheetRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const fixture = await fixtures.findById(clubId, input.fixtureId);
      if (!fixture) {
        throw fixtureNotFound(input.fixtureId);
      }

      const existing = await teamSheets.findByFixture(
        clubId,
        input.fixtureId,
      );
      if (existing?.status === "locked") {
        throw matchdaySquadInvalidTransition({
          reason: "Team sheet is locked for this fixture",
          fixtureId: input.fixtureId,
        });
      }

      const row = existing
        ? await teamSheets.update(clubId, existing.id, {
            formation: input.formation,
            starterCount: input.starterCount ?? null,
          })
        : await teamSheets.create({
            clubId,
            fixtureId: input.fixtureId,
            formation: input.formation,
            starterCount: input.starterCount,
          });
      if (!row) {
        throw matchdaySquadNotFound(input.fixtureId);
      }

      await outbox.append(
        createMatchdaySquadEvent(
          "sheetUpdated",
          toTeamSheet(row),
          domainEventMeta(
            clubId,
            actorId,
            "matchday_team_sheet",
            row.id,
            correlationId,
          ),
        ),
      );

      return toTeamSheet(row);
    });
  }

  /**
   * Final team-sheet approval: validates the complete formation and
   * substitute list, re-checks eligibility for every matchday player
   * and approves all pending selections atomically, then locks the
   * sheet so the squad cannot change afterwards.
   *
   * Squad semantics: rows with status 'selected' are the matchday
   * squad (pitch starters carry a `role`; substitutes do not),
   * 'bench' rows are reserves outside the matchday squad and
   * 'excluded' rows are ignored entirely.
   */
  async finalizeTeamSheet(
    clubId: string,
    actorId: string | undefined,
    fixtureId: string,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const fixtures = new FixtureRepository(tx);
      const squads = new MatchdaySquadRepository(tx);
      const teamSheets = new TeamSheetRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

      const fixture = await fixtures.findById(clubId, fixtureId);
      if (!fixture) {
        throw fixtureNotFound(fixtureId);
      }
      if (!SELECTABLE_FIXTURE_STATUSES.includes(fixture.status)) {
        throw matchdaySquadFixtureNotSelectable({
          fixtureId,
          status: fixture.status,
        });
      }

      const sheet = await teamSheets.findByFixture(clubId, fixtureId);
      if (!sheet) {
        throw invalidInput(
          "No team sheet exists for this fixture - save a formation first",
          { fixtureId },
        );
      }
      if (sheet.status === "locked") {
        throw matchdaySquadInvalidTransition({
          reason: "Team sheet is already locked",
          fixtureId,
        });
      }
      if (!sheet.formation) {
        throw invalidInput(
          "Team sheet has no formation - save a formation before finalising",
          { fixtureId },
        );
      }

      const allRows = await squads.listByFixture(clubId, fixtureId);
      const matchdayRows = allRows.filter((r) => r.status === "selected");
      if (matchdayRows.length === 0) {
        throw invalidInput(
          "No players are selected for this fixture's matchday squad",
          { fixtureId },
        );
      }

      // Formation completeness: every pitch slot must be filled by a
      // distinct starter (a starter is a selected row carrying a
      // role). Duplicate roles mean two players share one slot.
      const starters = matchdayRows.filter((r) => r.role);
      const roles = starters.map((r) => r.role as string);
      if (new Set(roles).size !== roles.length) {
        throw invalidInput(
          "Two or more players are assigned to the same team-sheet slot",
          { fixtureId, roles },
        );
      }
      if (sheet.starter_count != null && starters.length !== sheet.starter_count) {
        throw invalidInput(
          `Team sheet is incomplete: ${starters.length} of ${sheet.starter_count} formation slots are filled`,
          {
            fixtureId,
            formation: sheet.formation,
            filled: starters.length,
            required: sheet.starter_count,
          },
        );
      }

      // Competition squad-size validation. Limits come from the
      // competition's active rules with football defaults as the
      // fallback - see squadSizeLimits for the rule keys.
      const competition = await resolveEligibilityCompetition(tx, clubId, {
        fixtureId,
      });
      const limits = await squadSizeLimits(
        tx,
        clubId,
        competition.competitionId,
        competition.competitionName,
      );
      if (matchdayRows.length < limits.min) {
        throw invalidInput(
          `Matchday squad has ${matchdayRows.length} player(s); the competition minimum is ${limits.min}`,
          { fixtureId, squadSize: matchdayRows.length, min: limits.min },
        );
      }
      if (limits.max !== null && matchdayRows.length > limits.max) {
        throw invalidInput(
          `Matchday squad has ${matchdayRows.length} player(s); the competition maximum is ${limits.max}`,
          { fixtureId, squadSize: matchdayRows.length, max: limits.max },
        );
      }

      // Re-check eligibility for EVERY matchday player at final
      // approval time - the same bar as a single approve() - under
      // the competition and per-player locks so a restriction
      // cannot land between check and write.
      await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
      await acquireEligibilityLocks(
        tx,
        clubId,
        matchdayRows.map((r) => r.player_id),
      );

      let approvedCount = 0;
      for (const row of matchdayRows) {
        const result = await eligibility.evaluate(clubId, row.player_id, {
          fixtureId,
        });
        if (!result.canFinalize) {
          throw matchdaySquadPlayerIneligible({
            playerId: row.player_id,
            blockers: result.blockers,
            warnings: result.warnings,
            unchecked: result.unchecked,
          });
        }
        const updated = await squads.update(clubId, row.id, {
          approvalStatus: "approved",
          reviewedBy: actorId ?? null,
          reviewedAt: nowIso(),
          eligibilitySnapshot: result,
        });
        if (!updated) {
          throw matchdaySquadNotFound(row.id);
        }
        approvedCount += 1;
        await outbox.append(
          createMatchdaySquadEvent(
            "approved",
            toMatchdaySquad(updated),
            domainEventMeta(
              clubId,
              actorId,
              "matchday_squad",
              row.id,
              correlationId,
            ),
          ),
        );
      }

      const locked = await teamSheets.update(clubId, sheet.id, {
        status: "locked",
        submittedBy: actorId ?? null,
        submittedAt: nowIso(),
      });
      if (!locked) {
        throw databaseError("Failed to lock matchday team sheet");
      }

      await outbox.append(
        createMatchdaySquadEvent(
          "sheetFinalised",
          {
            teamSheet: toTeamSheet(locked),
            fixtureId,
            squadSize: matchdayRows.length,
            approved: approvedCount,
          },
          domainEventMeta(
            clubId,
            actorId,
            "matchday_team_sheet",
            locked.id,
            correlationId,
          ),
        ),
      );

      return {
        teamSheet: toTeamSheet(locked),
        fixtureId,
        squadSize: matchdayRows.length,
        approved: approvedCount,
      };
    });
  }
}

export async function getMatchdaySquadService(): Promise<MatchdaySquadService> {
  return new MatchdaySquadService(await getDatabaseClient());
}
