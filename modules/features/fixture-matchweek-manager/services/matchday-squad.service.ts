import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { withTransaction } from "../../academy-youth-development/database/index.ts";
import {
  FixtureRepository,
} from "../repositories/fixture.repository.ts";
import {
  MatchdaySquadRepository,
  matchdaySquadClassification,
  toMatchdaySquad,
} from "../repositories/matchday-squad.repository.ts";
import type { MatchdaySquadRow } from "../repositories/matchday-squad.repository.ts";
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
  squadSubstituteLimit,
  isUndefinedTable,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import type {
  MatchdayEligibilityChecker,
} from "../../../shared/eligibility/matchday-eligibility.ts";
import { summarizeEligibilitySnapshot } from "../../../shared/eligibility/matchday-eligibility.ts";
import { invalidInput } from "../errors/index.ts";
import { createMatchdaySquadEvent } from "../events/index.ts";
import {
  MATCHDAY_SQUAD_STATUSES,
  FORMATION_CATALOGUE,
  domainEventMeta,
  nowIso,
  paginatedResult,
  slotAcceptsPosition,
} from "../utils/index.ts";
import type { FormationDefinition } from "../utils/index.ts";

/** Explicit matchday squad classifications. */
export const MATCHDAY_CLASSIFICATIONS = [
  "starter",
  "substitute",
  "reserve",
  "excluded",
] as const;
export type MatchdayClassification =
  (typeof MATCHDAY_CLASSIFICATIONS)[number];

/** Legacy `status` values still accepted on the API surface. */
const LEGACY_STATUS_TO_CLASSIFICATION: Record<
  string,
  MatchdayClassification
> = {
  selected: "substitute",
  bench: "reserve",
  excluded: "excluded",
};

/** Classification -> the legacy status column value. */
function statusForClassification(
  classification: MatchdayClassification,
): string {
  switch (classification) {
    case "starter":
    case "substitute":
      return "selected";
    case "reserve":
      return "bench";
    case "excluded":
      return "excluded";
  }
}

function isClassification(value: string): value is MatchdayClassification {
  return (MATCHDAY_CLASSIFICATIONS as readonly string[]).includes(value);
}

/**
 * Resolve the explicit classification for a write. `classification`
 * wins when supplied; otherwise the legacy status (+ role) pair is
 * mapped: selected+role -> starter, selected without role ->
 * substitute, bench -> reserve, excluded -> excluded.
 */
function resolveClassification(input: {
  classification?: string;
  status?: string;
  role?: string | null;
  fallback?: MatchdayClassification;
}): MatchdayClassification {
  if (input.classification !== undefined) {
    if (!isClassification(input.classification)) {
      throw invalidInput(
        `Unknown squad classification: ${input.classification}`,
      );
    }
    return input.classification;
  }
  if (input.status !== undefined) {
    if (input.status === "selected") {
      return input.role ? "starter" : "substitute";
    }
    const mapped = LEGACY_STATUS_TO_CLASSIFICATION[input.status];
    if (mapped) return mapped;
    throw invalidInput(`Unknown squad status: ${input.status}`);
  }
  if (input.role !== undefined) {
    return input.role ? "starter" : (input.fallback ?? "substitute");
  }
  return input.fallback ?? "substitute";
}

export interface MatchdaySquadListQuery {
  status?: string;
  classification?: string;
  fixtureId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateMatchdaySquadInput {
  fixtureId: string;
  playerId: string;
  role?: string;
  status?: string;
  classification?: string;
}

export interface UpdateMatchdaySquadInput {
  role?: string;
  status?: string;
  classification?: string;
}

export interface SaveTeamSheetInput {
  fixtureId: string;
  formation: string;
}

export interface AssignTeamSheetSlotInput {
  fixtureId: string;
  /** Existing squad row to place in the slot; omit to clear. */
  squadRowId?: string | null;
  /** Convenience: resolve the fixture's squad row by player id. */
  playerId?: string;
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
    /**
     * Formation catalogue. Defaults to the built-in football
     * formations; tests may inject a smaller catalogue. The server
     * - never the client - decides which formations and slot roles
     * are valid.
     */
    private readonly formations: readonly FormationDefinition[] =
      FORMATION_CATALOGUE,
  ) {
    this.squads = new MatchdaySquadRepository(db);
    this.fixtures = new FixtureRepository(db);
    this.teamSheets = new TeamSheetRepository(db);
  }

  /** Look up a formation in the configured catalogue. */
  private formation(
    name: string | null | undefined,
  ): FormationDefinition | null {
    if (!name) return null;
    return this.formations.find((f) => f.name === name) ?? null;
  }

  /** Checker bound to the transaction when the default DB checker is in use. */
  private txEligibility(tx: SqlClient): MatchdayEligibilityChecker {
    return this.eligibility instanceof DbMatchdayEligibilityChecker
      ? new DbMatchdayEligibilityChecker(tx)
      : this.eligibility;
  }

  /**
   * Recorded positions for a set of players, read from the squad
   * module's squad_players table. The whole club roster is small
   * enough to fetch once and filter in memory; when the table is
   * not migrated every position stays unknown, which the slot
   * rules treat as "outfield only".
   */
  private async playerPositions(
    db: SqlClient,
    clubId: string,
    playerIds: readonly string[],
  ): Promise<Map<string, string | null>> {
    const positions = new Map<string, string | null>();
    if (playerIds.length === 0) return positions;
    try {
      const result = await db.query<{ id: string; position: string | null }>(
        `SELECT id, position FROM squad_players WHERE club_id = $1`,
        [clubId],
      );
      const wanted = new Set(playerIds);
      for (const row of result.rows) {
        if (wanted.has(String(row.id))) {
          positions.set(String(row.id), row.position ?? null);
        }
      }
    } catch (error) {
      if (!isUndefinedTable(error)) throw error;
    }
    return positions;
  }

  /**
   * Position gate for pitch-slot writes: a player whose recorded
   * position cannot play the slot (a striker in goal, a defender
   * in attack, ...) is rejected before any row is touched. Slot
   * labels come from the formation catalogue, never the client.
   */
  private async assertPlayerFitsSlot(
    db: SqlClient,
    clubId: string,
    formation: FormationDefinition,
    slotRole: string,
    playerId: string,
  ): Promise<void> {
    const slot = formation.slots.find((s) => s.role === slotRole);
    if (!slot) return;
    const positions = await this.playerPositions(db, clubId, [playerId]);
    const position = positions.get(playerId) ?? null;
    if (!slotAcceptsPosition(slot.label, position)) {
      throw invalidInput(
        `Player position '${position ?? "unknown"}' cannot play the ${slot.label} slot`,
        { playerId, slot: slotRole, position },
      );
    }
  }

  /**
   * Starter-role gate for squad writes that bypass the slot
   * endpoint (create/update): once the fixture has a team sheet, a
   * starter's role IS a formation slot, so it must be a catalogue
   * role and the player's position must be able to play it. Before
   * any sheet exists the legacy free-text role is left alone -
   * finalisation remains the authoritative check.
   */
  private async assertStarterRoleSlot(
    db: SqlClient,
    clubId: string,
    fixtureId: string,
    role: string,
    playerId: string,
  ): Promise<void> {
    const sheet = await new TeamSheetRepository(db).findByFixtureForUpdate(
      clubId,
      fixtureId,
    );
    const formation = this.formation(sheet?.formation);
    if (!formation) return;
    if (!formation.roles.includes(role)) {
      throw invalidInput(
        `Slot '${role}' is not part of the ${formation.name} formation`,
        { fixtureId, role },
      );
    }
    await this.assertPlayerFitsSlot(db, clubId, formation, role, playerId);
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
    // FOR UPDATE inside the caller's transaction: squad writes
    // serialise against finalisation so a sheet cannot lock while
    // a selection is mid-flight.
    const sheet = await new TeamSheetRepository(db).findByFixtureForUpdate(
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
    if (
      query.classification &&
      !isClassification(query.classification)
    ) {
      throw invalidInput(
        `Unknown squad classification: ${query.classification}`,
      );
    }

    const { rows, total } = await this.squads.list(clubId, {
      status: query.status,
      classification: query.classification,
      fixtureId: query.fixtureId,
      page,
      limit,
    });

    // Eligibility is evaluated live for every returned row rather than
    // trusting the stored snapshot: seeded rows and rows written
    // before eligibility persistence have no usable snapshot, and a
    // stored verdict goes stale when suspensions/injuries/contracts
    // change after selection. The approve endpoint re-checks anyway,
    // so a failed evaluation here just falls back to the snapshot.
    const evaluated = await Promise.all(
      rows.map(async (row) => {
        const squad = toMatchdaySquad(row);
        try {
          const result = await this.eligibility.evaluate(clubId, row.player_id, {
            fixtureId: row.fixture_id,
          });
          return { ...squad, eligibility: summarizeEligibilitySnapshot(result) };
        } catch {
          return squad;
        }
      }),
    );

    return paginatedResult(evaluated, total, page, limit);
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
      const classification = resolveClassification({
        classification: input.classification,
        status: input.status,
        role: input.role,
      });
      // status and classification are two views of one fact; a
      // caller supplying both must not contradict itself. Legacy
      // 'selected' covers both starter and substitute, so it can
      // never conflict.
      if (
        input.status !== undefined &&
        input.status !== "selected" &&
        input.classification !== undefined &&
        LEGACY_STATUS_TO_CLASSIFICATION[input.status] !==
          input.classification
      ) {
        throw invalidInput(
          `Conflicting squad status '${input.status}' and classification '${input.classification}'`,
        );
      }

      if (classification !== "excluded") {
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

      // A starter created with a role while a team sheet exists is
      // claiming a formation slot - apply the same slot gate as
      // update() so a misfit cannot be written directly.
      if (classification === "starter" && input.role) {
        await this.assertStarterRoleSlot(
          tx,
          clubId,
          input.fixtureId,
          input.role,
          input.playerId,
        );
      }

      const selection = await squads.create({
        clubId,
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        role: input.role,
        status: statusForClassification(classification),
        classification,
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

      // A rejected selection may be re-included: putting the player
      // back into the matchday squad resets the approval to pending
      // so it must be approved again. Approved selections stay
      // frozen - changing them goes through the team sheet.
      const reincluding =
        existing.approval_status === "rejected" &&
        (fields.classification === "starter" ||
          fields.classification === "substitute" ||
          (fields.classification === undefined &&
            fields.status === "selected"));
      if (existing.approval_status !== "pending" && !reincluding) {
        throw matchdaySquadInvalidTransition({
          reason: `Squad selection is ${existing.approval_status}`,
        });
      }

      if (fields.status && !MATCHDAY_SQUAD_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown squad status: ${fields.status}`);
      }

      // Resolve the target classification from whichever of the
      // three squad fields the caller supplied, keeping the legacy
      // status column in sync. An excluded player stays excluded:
      // re-inclusion must go through an explicit classification.
      const currentClassification = matchdaySquadClassification(existing);
      let classification: MatchdayClassification;
      if (fields.classification !== undefined || fields.status !== undefined) {
        classification = resolveClassification({
          classification: fields.classification,
          status: fields.status,
          role: fields.role ?? existing.role,
          fallback: currentClassification,
        });
      } else if (fields.role !== undefined) {
        if (currentClassification === "excluded") {
          classification = "excluded";
        } else {
          classification = fields.role
            ? "starter"
            : currentClassification === "starter"
              ? "substitute"
              : currentClassification;
        }
      } else {
        classification = currentClassification;
      }

      // Re-inclusion of a rejected row only resets the approval when
      // the resolved classification actually puts the player back
      // into the matchday squad.
      const reinsertingApproval =
        reincluding &&
        (classification === "starter" || classification === "substitute");

      // A pitch slot may only ever be held by one player; reject
      // role writes that would collide inside this fixture.
      const nextRole =
        fields.role !== undefined
          ? fields.role || null
          : existing.role;
      if (nextRole && classification === "starter") {
        const siblings = await squads.listByFixture(
          clubId,
          existing.fixture_id,
        );
        const clash = siblings.find(
          (r) =>
            r.id !== existing.id &&
            r.role === nextRole &&
            matchdaySquadClassification(r) === "starter",
        );
        if (clash) {
          throw invalidInput(
            "Another player already holds this team-sheet slot",
            { fixtureId: existing.fixture_id, role: nextRole },
          );
        }
      }
      // Non-starters never hold a pitch slot. When a team sheet
      // exists a starter's role must be a catalogue slot the
      // player's position can play - this closes the PATCH path
      // that would otherwise write any role string onto a starter.
      const role =
        classification === "starter" ? nextRole : null;
      if (role) {
        await this.assertStarterRoleSlot(
          tx,
          clubId,
          existing.fixture_id,
          role,
          existing.player_id,
        );
      }

      // Moving a player INTO the matchday squad (classification
      // 'starter' or 'substitute') re-opens selection, so it must
      // pass the same eligibility rules as a new selection. Reserve
      // and excluded rows are not playing, so they never need an
      // eligibility verdict.
      let eligibilitySnapshot: unknown;
      if (classification === "starter" || classification === "substitute") {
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
        role,
        status: statusForClassification(classification),
        classification,
        eligibilitySnapshot,
        // Re-including a rejected selection re-opens the approval.
        ...(reinsertingApproval
          ? {
              approvalStatus: "pending",
              reviewedBy: null,
              reviewedAt: null,
            }
          : {}),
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
      // or had a contract lapse since selection. Reserve and
      // excluded rows are not being played, so they need no check.
      if (matchdaySquadClassification(existing) !== "excluded") {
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

      // A starter holding a pitch slot may only be approved when
      // the position can actually play it - approval is a final
      // selection step, so a misfit (e.g. a striker in goal) is
      // blocked here, not just at team-sheet finalisation.
      if (
        matchdaySquadClassification(existing) === "starter" &&
        existing.role
      ) {
        await this.assertStarterRoleSlot(
          tx,
          clubId,
          existing.fixture_id,
          existing.role,
          existing.player_id,
        );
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
      classification: "excluded",
      role: null,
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
   * Persists the chosen formation for a fixture. The formation must
   * exist in the server-side catalogue; the starter count stored on
   * the sheet is DERIVED from that catalogue - the client never
   * supplies it. Draft sheets can be re-saved freely; a locked
   * sheet rejects further changes.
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

      const formation = this.formation(input.formation);
      if (!formation) {
        throw invalidInput(
          `Unknown formation '${input.formation}' - choose one of: ${this.formations
            .map((f) => f.name)
            .join(", ")}`,
          { fixtureId: input.fixtureId, formation: input.formation },
        );
      }

      // Locking read: serialises against slot assignment and
      // finalisation running concurrently on this fixture.
      const existing = await teamSheets.findByFixtureForUpdate(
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
            formation: formation.name,
            starterCount: formation.starterCount,
          })
        : await teamSheets.create({
            clubId,
            fixtureId: input.fixtureId,
            formation: formation.name,
            starterCount: formation.starterCount,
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
   * Atomically assign a squad player to a formation slot (or clear
   * the slot when no player is supplied). One transaction:
   *
   *   1. the fixture's team sheet row is locked FOR UPDATE,
   *   2. the sheet must exist, be a draft and name a catalogue
   *      formation containing this slot,
   *   3. the incoming player's eligibility is evaluated under the
   *      competition + per-player advisory locks,
   *   4. the previous slot occupant drops to the substitute pool,
   *   5. the target row takes the slot as a starter.
   *
   * The unique index on (club_id, fixture_id, role) is the final
   * arbiter - two players can never share a slot even under a race.
   */
  async assignTeamSheetSlot(
    clubId: string,
    actorId: string | undefined,
    slot: string,
    input: AssignTeamSheetSlotInput,
    correlationId?: string,
  ) {
    return withTransaction(this.db, async (tx) => {
      const fixtures = new FixtureRepository(tx);
      const squads = new MatchdaySquadRepository(tx);
      const teamSheets = new TeamSheetRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const eligibility = this.txEligibility(tx);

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

      const sheet = await teamSheets.findByFixtureForUpdate(
        clubId,
        input.fixtureId,
      );
      if (!sheet) {
        throw invalidInput(
          "No team sheet exists for this fixture - save a formation first",
          { fixtureId: input.fixtureId },
        );
      }
      if (sheet.status === "locked") {
        throw matchdaySquadInvalidTransition({
          reason: "Team sheet is locked for this fixture",
          fixtureId: input.fixtureId,
        });
      }
      const formation = this.formation(sheet.formation);
      if (!formation || !formation.roles.includes(slot)) {
        throw invalidInput(
          `Slot '${slot}' is not part of the ${sheet.formation ?? "current"} formation`,
          { fixtureId: input.fixtureId, slot, formation: sheet.formation },
        );
      }

      const allRows = await squads.listByFixture(clubId, input.fixtureId);
      // The unique slot index covers ANY row holding the role, so
      // the holder is found by role alone - a reserve or excluded
      // row with a stale role must be vacated too.
      const occupant = allRows.find((r) => r.role === slot);
      const vacate = async (row: MatchdaySquadRow) => {
        const cls = matchdaySquadClassification(row);
        const cleared = await squads.update(clubId, row.id, {
          role: null,
          status: statusForClassification(
            cls === "starter" ? "substitute" : (cls as MatchdayClassification),
          ),
          classification: cls === "starter" ? "substitute" : cls,
        });
        if (!cleared) {
          throw matchdaySquadNotFound(row.id);
        }
        await outbox.append(
          createMatchdaySquadEvent(
            "updated",
            { slot, squadRowId: cleared.id, displaced: true },
            domainEventMeta(
              clubId,
              actorId,
              "matchday_squad",
              cleared.id,
              correlationId,
            ),
          ),
        );
        return cleared;
      };

      // Resolve the target squad row: explicit row id wins, then
      // player id, then row creation for a player not yet on the
      // sheet. No target at all means "clear the slot".
      let target: MatchdaySquadRow | null = null;
      if (input.squadRowId) {
        target =
          allRows.find((r) => r.id === input.squadRowId) ??
          (await squads.findById(clubId, input.squadRowId));
        if (!target || target.fixture_id !== input.fixtureId) {
          throw matchdaySquadNotFound(input.squadRowId);
        }
      } else if (input.playerId) {
        target =
          allRows.find((r) => r.player_id === input.playerId) ?? null;
      }

      if (!target && !input.squadRowId && !input.playerId) {
        // Clear the slot: the occupant drops out of the pitch.
        if (!occupant) {
          return { slot, occupant: null, assigned: null };
        }
        const cleared = await vacate(occupant);
        return {
          slot,
          occupant: null,
          assigned: toMatchdaySquad(cleared),
        };
      }

      // Approval gate: only an approved selection may take a pitch
      // slot. Pending rows must be approved in the squad pool
      // first; rejected/excluded rows never reach this point with
      // a usable classification but are blocked here regardless.
      if (
        target &&
        target.approval_status !== "approved" &&
        !(target.role === slot &&
          matchdaySquadClassification(target) === "starter")
      ) {
        throw invalidInput(
          "Player must be approved before being assigned to a team-sheet slot",
          {
            fixtureId: input.fixtureId,
            squadRowId: target.id,
            approvalStatus: target.approval_status,
          },
        );
      }

      // Position gate: whoever is about to take the slot (existing
      // squad row or a player resolved by id) must be able to play
      // it. This runs before eligibility so a misfit is reported as
      // a position problem, not an eligibility one.
      const assigningPlayerId = target?.player_id ?? input.playerId;
      if (assigningPlayerId && formation) {
        await this.assertPlayerFitsSlot(
          tx,
          clubId,
          formation,
          slot,
          assigningPlayerId,
        );
      }

      if (input.playerId && !target) {
        // Player has no squad row for this fixture yet: create one
        // directly as the slot's starter (eligibility is checked
        // below before the insert commits).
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
        target = await squads.create({
          clubId,
          fixtureId: input.fixtureId,
          playerId: input.playerId,
          role: slot,
          status: "selected",
          classification: "starter",
          eligibilitySnapshot: result,
        });
        await outbox.append(
          createMatchdaySquadEvent(
            "selected",
            toMatchdaySquad(target),
            domainEventMeta(
              clubId,
              actorId,
              "matchday_squad",
              target.id,
              correlationId,
            ),
          ),
        );
      } else if (target) {
        // Existing row: a no-op re-assignment needs no work; any
        // real change re-checks eligibility before promoting to
        // starter - including formerly excluded players, who are
        // now named in the matchday squad.
        const alreadyThere =
          target.role === slot &&
          matchdaySquadClassification(target) === "starter";
        if (!alreadyThere) {
          const competition = await resolveEligibilityCompetition(tx, clubId, {
            fixtureId: input.fixtureId,
          });
          await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
          await acquireEligibilityLock(tx, clubId, target.player_id);
          const result = await eligibility.evaluate(
            clubId,
            target.player_id,
            { fixtureId: input.fixtureId },
          );
          if (!result.eligible) {
            throw matchdaySquadPlayerIneligible({
              playerId: target.player_id,
              blockers: result.blockers,
              warnings: result.warnings,
              unchecked: result.unchecked,
            });
          }
        }

        if (occupant && occupant.id !== target.id) {
          await vacate(occupant);
        }

        if (!alreadyThere) {
          const updated = await squads.update(clubId, target.id, {
            role: slot,
            status: "selected",
            classification: "starter",
          });
          if (!updated) {
            throw matchdaySquadNotFound(target.id);
          }
          target = updated;
          await outbox.append(
            createMatchdaySquadEvent(
              "updated",
              { slot, squadRowId: target.id },
              domainEventMeta(
                clubId,
                actorId,
                "matchday_squad",
                target.id,
                correlationId,
              ),
            ),
          );
        }
      }

      return {
        slot,
        occupant: occupant ? toMatchdaySquad(occupant) : null,
        assigned: target ? toMatchdaySquad(target) : null,
      };
    });
  }

  /**
   * Final team-sheet approval: validates the complete formation and
   * substitute list, re-checks eligibility for every matchday player
   * and approves all pending selections atomically, then locks the
   * sheet so the squad cannot change afterwards.
   *
   * Squad semantics (explicit `classification` column):
   *   starter    - occupies a formation slot (pitch XI)
   *   substitute - in the matchday squad, no slot assigned
   *   reserve    - outside the matchday squad entirely
   *   excluded   - ignored
   * The formation itself comes from the server-side catalogue - an
   * unknown formation or an arbitrary starter count cannot finalise.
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

      // Lock the sheet row for the rest of the transaction: slot
      // assignment, squad edits and a concurrent finalisation all
      // serialise on this row, and the squad is re-read below under
      // the same lock.
      const sheet = await teamSheets.findByFixtureForUpdate(
        clubId,
        fixtureId,
      );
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

      // The formation must resolve against the server catalogue;
      // starter count and valid slot roles are derived from it,
      // never trusted from the client.
      const formation = this.formation(sheet.formation);
      if (!formation) {
        throw invalidInput(
          `Team sheet references unknown formation '${sheet.formation}'`,
          { fixtureId, formation: sheet.formation },
        );
      }
      const requiredRoles = formation.roles;

      const allRows = await squads.listByFixture(clubId, fixtureId);
      const starters = allRows.filter(
        (r) => matchdaySquadClassification(r) === "starter",
      );
      const substitutes = allRows.filter(
        (r) => matchdaySquadClassification(r) === "substitute",
      );
      // Reserves and excluded players are outside the matchday
      // squad and take no part in finalisation.
      const matchdayRows = [...starters, ...substitutes];
      if (matchdayRows.length === 0) {
        throw invalidInput(
          "No players are selected for this fixture's matchday squad",
          { fixtureId },
        );
      }

      // Formation completeness: every catalogue slot must be filled
      // by exactly one starter, and no starter may hold a role
      // outside the formation.
      const assignedRoles = starters.map((r) => r.role);
      if (assignedRoles.some((r) => r === null || r === undefined)) {
        throw invalidInput(
          "Every starter must be assigned a formation slot",
          { fixtureId, formation: formation.name },
        );
      }
      const roleList = assignedRoles as string[];
      if (new Set(roleList).size !== roleList.length) {
        throw invalidInput(
          "Two or more players are assigned to the same team-sheet slot",
          { fixtureId, roles: roleList },
        );
      }
      const unknownRoles = roleList.filter(
        (r) => !requiredRoles.includes(r),
      );
      if (unknownRoles.length > 0) {
        throw invalidInput(
          `Starters hold slots that are not part of the ${formation.name} formation`,
          { fixtureId, formation: formation.name, roles: unknownRoles },
        );
      }
      const missingRoles = requiredRoles.filter(
        (r) => !roleList.includes(r),
      );
      if (missingRoles.length > 0) {
        throw invalidInput(
          `Team sheet is incomplete: ${missingRoles.length} of ${requiredRoles.length} formation slots are unfilled`,
          {
            fixtureId,
            formation: formation.name,
            missing: missingRoles,
            filled: roleList.length,
            required: requiredRoles.length,
          },
        );
      }

      // Position compatibility: every starter must be able to play
      // the slot they hold. This is the last line of defence for
      // sheets assembled before the slot endpoint enforced it (or
      // written through paths that bypass it).
      const labelByRole = new Map(
        formation.slots.map((s) => [s.role, s.label]),
      );
      const starterPositions = await this.playerPositions(
        tx,
        clubId,
        starters.map((r) => r.player_id),
      );
      const misfits = starters.filter((r) => {
        const label = labelByRole.get(r.role as string);
        return (
          label !== undefined &&
          !slotAcceptsPosition(
            label,
            starterPositions.get(r.player_id) ?? null,
          )
        );
      });
      if (misfits.length > 0) {
        throw invalidInput(
          "Starters are assigned to slots their position cannot play",
          {
            fixtureId,
            formation: formation.name,
            misfits: misfits.map((r) => ({
              playerId: r.player_id,
              slot: r.role,
              position: starterPositions.get(r.player_id) ?? null,
            })),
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

      // Substitute count is validated against the competition's
      // substitute rule when one exists ('squad.max_substitutes' /
      // 'squad.substitutes'); the squad-size maximum still bounds
      // the total sheet.
      const maxSubstitutes = await squadSubstituteLimit(
        tx,
        clubId,
        competition.competitionId,
        competition.competitionName,
      );
      if (maxSubstitutes !== null && substitutes.length > maxSubstitutes) {
        throw invalidInput(
          `Matchday squad has ${substitutes.length} substitute(s); the competition allows at most ${maxSubstitutes}`,
          {
            fixtureId,
            substitutes: substitutes.length,
            maxSubstitutes,
          },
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
