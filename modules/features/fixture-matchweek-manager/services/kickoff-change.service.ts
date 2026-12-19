import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  FixtureRepository,
  toFixture,
} from "../repositories/fixture.repository.ts";
import {
  KickoffChangeRepository,
  toKickoffChange,
} from "../repositories/kickoff-change.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  fixtureNotFound,
  kickoffChangeNotFound,
  kickoffChangeInvalidTransition,
  kickoffChangeFixtureNotEditable,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import {
  createFixtureEvent,
  createKickoffChangeEvent,
} from "../events/index.ts";
import {
  KICKOFF_CHANGE_STATUSES,
  domainEventMeta,
  paginatedResult,
  sameInstant,
  toIsoString,
} from "../utils/index.ts";

export interface KickoffChangeListQuery {
  status?: string;
  fixtureId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateKickoffChangeInput {
  fixtureId: string;
  previousKickoff?: string;
  newKickoff: string;
  reason?: string;
}

export interface UpdateKickoffChangeInput {
  previousKickoff?: string;
  newKickoff?: string;
  reason?: string;
  status?: string;
}

/** Fixture statuses whose kickoff can still be changed. */
const EDITABLE_FIXTURE_STATUSES = ["scheduled", "postponed"];

export class KickoffChangeService {
  private readonly changes: KickoffChangeRepository;
  private readonly fixtures: FixtureRepository;

  constructor(private readonly db: SqlClient) {
    this.changes = new KickoffChangeRepository(db);
    this.fixtures = new FixtureRepository(db);
  }

  async list(clubId: string, query: KickoffChangeListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !KICKOFF_CHANGE_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown kickoff change status: ${query.status}`);
    }

    const { rows, total } = await this.changes.list(clubId, {
      status: query.status,
      fixtureId: query.fixtureId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toKickoffChange), total, page, limit);
  }

  async get(clubId: string, changeId: string) {
    const row = await this.changes.findById(clubId, changeId);
    if (!row) {
      throw kickoffChangeNotFound(changeId);
    }
    return toKickoffChange(row);
  }

  private async assertFixtureEditable(
    clubId: string,
    fixtureId: string,
  ) {
    const fixture = await this.fixtures.findById(clubId, fixtureId);
    if (!fixture) {
      throw fixtureNotFound(fixtureId);
    }
    if (!EDITABLE_FIXTURE_STATUSES.includes(fixture.status)) {
      throw kickoffChangeFixtureNotEditable({
        fixtureId,
        status: fixture.status,
      });
    }
    return fixture;
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateKickoffChangeInput,
    correlationId?: string,
  ) {
    const fixture = await this.assertFixtureEditable(
      clubId,
      input.fixtureId,
    );

    const previousKickoff =
      input.previousKickoff ??
      (fixture.kickoff_at instanceof Date
        ? fixture.kickoff_at.toISOString()
        : String(fixture.kickoff_at));

    if (sameInstant(previousKickoff, input.newKickoff)) {
      throw invalidInput(
        "newKickoff must differ from the current kickoff time",
      );
    }

    const existing = await this.changes.findProposedForFixture(
      clubId,
      input.fixtureId,
    );
    if (existing) {
      throw kickoffChangeInvalidTransition({
        reason: "A proposed kickoff change already exists for this fixture",
        existingChangeId: existing.id,
      });
    }

    const change = await this.changes.create({
      clubId,
      fixtureId: input.fixtureId,
      previousKickoff,
      newKickoff: input.newKickoff,
      reason: input.reason,
    });

    await new EventOutboxWriter(this.db).append(
      createKickoffChangeEvent(
        "proposed",
        toKickoffChange(change),
        domainEventMeta(clubId, actorId, "kickoff_change", change.id, correlationId),
      ),
    );

    return toKickoffChange(change);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    changeId: string,
    fields: UpdateKickoffChangeInput,
    correlationId?: string,
  ) {
    const existing = await this.changes.findById(clubId, changeId);
    if (!existing) {
      throw kickoffChangeNotFound(changeId);
    }

    const confirming = fields.status === "confirmed";
    const rejecting = fields.status === "rejected";

    if (existing.status !== "proposed" && !confirming) {
      throw kickoffChangeInvalidTransition({
        from: existing.status,
        reason: "Only proposed kickoff changes can be modified",
      });
    }

    // Rejecting retires a proposed change without touching the
    // fixture. Only proposed changes can be rejected - a confirmed
    // change already moved the kickoff and needs a new proposal to
    // undo it. Rejection frees the fixture for a fresh proposal.
    if (rejecting) {
      const updated = await this.changes.update(clubId, changeId, {
        status: "rejected",
      });
      if (!updated) {
        throw kickoffChangeNotFound(changeId);
      }

      await new EventOutboxWriter(this.db).append(
        createKickoffChangeEvent(
          "rejected",
          { changeId, fixtureId: existing.fixture_id },
          domainEventMeta(
            clubId,
            actorId,
            "kickoff_change",
            changeId,
            correlationId,
          ),
        ),
      );

      return toKickoffChange(updated);
    }

    // Confirming applies the new kickoff to the fixture inside
    // one transaction and emits the events downstream modules
    // (travel, nutrition, media, kit) consume.
    if (confirming) {
      if (existing.status !== "proposed") {
        throw kickoffChangeInvalidTransition({
          from: existing.status,
          to: "confirmed",
        });
      }

      const fixture = await this.assertFixtureEditable(
        clubId,
        existing.fixture_id,
      );
      if (sameInstant(fixture.kickoff_at, existing.new_kickoff)) {
        throw invalidInput(
          "Fixture already has the proposed kickoff time",
        );
      }

      const result = await withTransaction(this.db, async (tx) => {
        const changesRepo = new KickoffChangeRepository(tx);
        const fixturesRepo = new FixtureRepository(tx);
        const outbox = new EventOutboxWriter(tx);

        const updatedChange = await changesRepo.update(
          clubId,
          changeId,
          { status: "confirmed" },
        );
        if (!updatedChange) {
          throw kickoffChangeNotFound(changeId);
        }

        const updatedFixture = await fixturesRepo.update(
          clubId,
          existing.fixture_id,
          { kickoffAt: toIsoString(existing.new_kickoff) ?? undefined },
        );
        if (!updatedFixture) {
          throw fixtureNotFound(existing.fixture_id);
        }

        const meta = domainEventMeta(
          clubId,
          actorId,
          "kickoff_change",
          changeId,
          correlationId,
        );

        await outbox.append(
          createKickoffChangeEvent(
            "confirmed",
            {
              change: toKickoffChange(updatedChange),
              fixture: toFixture(updatedFixture),
            },
            meta,
          ),
        );
        await outbox.append(
          createFixtureEvent(
            "kickoffChanged",
            {
              fixture: toFixture(updatedFixture),
              previousKickoff: fixture.kickoff_at,
              newKickoff: existing.new_kickoff,
              kickoffChangeId: changeId,
            },
            domainEventMeta(
              clubId,
              actorId,
              "fixture",
              existing.fixture_id,
              correlationId,
            ),
          ),
        );

        return updatedChange;
      });

      return toKickoffChange(result);
    }

    // Plain edit of a proposed change.
    const newKickoff = fields.newKickoff;
    if (newKickoff && sameInstant(newKickoff, existing.new_kickoff) === false) {
      const fixture = await this.fixtures.findById(
        clubId,
        existing.fixture_id,
      );
      if (fixture && sameInstant(newKickoff, fixture.kickoff_at)) {
        throw invalidInput(
          "newKickoff must differ from the current kickoff time",
        );
      }
    }

    const updated = await this.changes.update(clubId, changeId, {
      newKickoff: fields.newKickoff,
      reason: fields.reason,
      previousKickoff: fields.previousKickoff,
    });
    if (!updated) {
      throw kickoffChangeNotFound(changeId);
    }

    await new EventOutboxWriter(this.db).append(
      createKickoffChangeEvent(
        "updated",
        { changeId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "kickoff_change", changeId, correlationId),
      ),
    );

    return toKickoffChange(updated);
  }
}

export async function getKickoffChangeService(): Promise<KickoffChangeService> {
  return new KickoffChangeService(await getDatabaseClient());
}
