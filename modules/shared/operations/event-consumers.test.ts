import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createDomainEvent } from "../events/envelope.ts";
import {
  SharedConsumerRegistry,
  dispatchDomainEvent,
} from "../events/consumer.ts";
import {
  registerSharedOpsConsumers,
  registerSharedCalendarConsumers,
} from "./event-consumers.ts";
import {
  CLUB_ROLE_NAMES,
  permissionsForRoles,
} from "../permissions/roles.ts";
import { hasPermission } from "../permissions/matcher.ts";

const CLUB = "11111111-1111-1111-1111-111111111111";

interface CalRow {
  club_id: string;
  title: string;
  event_type: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  status: string;
  source_module: string;
  source_ref: string;
}

interface TaskRow {
  club_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assignee_user_id: string | null;
  due_on: string | null;
  source_module: string;
  source_ref: string;
}

/** Minimal SqlClient fake for the ops projectors + dispatch. */
class FakeOpsDb {
  calendar = new Map<string, CalRow>();
  tasks = new Map<string, TaskRow>();
  notifications: Array<Record<string, unknown>> = [];
  processed = new Set<string>();

  private key(r: {
    club_id: string;
    source_module: string;
    source_ref: string;
    event_type?: string;
  }) {
    return `${r.club_id}|${r.source_module}|${r.source_ref}|${r.event_type ?? ""}`;
  }

  private taskKey(clubId: string, module: string, ref: string) {
    return `${clubId}|${module}|${ref}|`;
  }

  async query<TRow = Record<string, unknown>>(
    text: string,
    params: unknown[] = [],
  ): Promise<{ rows: TRow[] }> {
    if (text.includes("INSERT INTO processed_events")) {
      const key = `${params[0]}:${params[1]}`;
      if (this.processed.has(key)) return { rows: [] };
      this.processed.add(key);
      return { rows: [{ event_id: params[1] }] as TRow[] };
    }
    if (text.includes("DELETE FROM processed_events")) {
      this.processed.delete(`${params[0]}:${params[1]}`);
      return { rows: [] };
    }
    if (text.includes("UPDATE shared_calendar_events")) {
      const [
        clubId,
        title,
        eventType,
        startsAt,
        endsAt,
        allDay,
        location,
        status,
        sourceModule,
        sourceRef,
      ] = params as Array<string | boolean | null>;
      const key = this.key({
        club_id: clubId as string,
        source_module: sourceModule as string,
        source_ref: sourceRef as string,
        event_type: eventType as string,
      });
      const existing = this.calendar.get(key);
      if (!existing) return { rows: [] };
      Object.assign(existing, {
        title,
        event_type: eventType,
        starts_at: startsAt,
        ends_at: endsAt,
        location,
        status,
      });
      void allDay;
      return { rows: [{ id: key }] as TRow[] };
    }
    if (text.includes("INSERT INTO shared_calendar_events")) {
      const [
        clubId,
        title,
        eventType,
        startsAt,
        endsAt,
        allDay,
        location,
        sourceModule,
        sourceRef,
        status,
      ] = params as Array<string | boolean | null>;
      const row: CalRow = {
        club_id: clubId as string,
        title: title as string,
        event_type: eventType as string,
        starts_at: startsAt as string,
        ends_at: endsAt as string | null,
        location: location as string | null,
        status: status as string,
        source_module: sourceModule as string,
        source_ref: sourceRef as string,
      };
      void allDay;
      this.calendar.set(this.key(row), row);
      return { rows: [] };
    }
    if (text.includes("UPDATE shared_tasks")) {
      const [
        clubId,
        title,
        description,
        priority,
        dueOn,
        assignee,
        syncStatus,
        status,
        sourceModule,
        sourceRef,
      ] = params as Array<string | boolean | null>;
      const key = this.taskKey(
        clubId as string,
        sourceModule as string,
        sourceRef as string,
      );
      const existing = this.tasks.get(key);
      if (!existing) return { rows: [] };
      existing.title = title as string;
      existing.description = description as string | null;
      existing.priority = priority as string;
      existing.due_on = dueOn as string | null;
      existing.assignee_user_id = assignee as string | null;
      if (syncStatus) existing.status = status as string;
      return { rows: [{ id: key }] as TRow[] };
    }
    if (text.includes("INSERT INTO shared_tasks")) {
      const [
        clubId,
        title,
        description,
        status,
        priority,
        assignee,
        dueOn,
        sourceModule,
        sourceRef,
      ] = params as Array<string | null>;
      const row: TaskRow = {
        club_id: clubId as string,
        title: title as string,
        description: description as string | null,
        status: status as string,
        priority: priority as string,
        assignee_user_id: assignee as string | null,
        due_on: dueOn as string | null,
        source_module: sourceModule as string,
        source_ref: sourceRef as string,
      };
      this.tasks.set(this.taskKey(row.club_id, row.source_module, row.source_ref), row);
      return { rows: [] };
    }
    if (text.includes("INSERT INTO shared_notifications")) {
      this.notifications.push({
        club_id: params[0],
        type: params[1],
        title: params[2],
        body: params[3],
        source_module: params[4],
        source_ref: params[5],
      });
      return { rows: [] };
    }
    throw new Error(`FakeOpsDb: unhandled query: ${text}`);
  }
}

function fixtureEvent(
  name: string,
  fixture: Record<string, unknown>,
) {
  return createDomainEvent(name, fixture, {
    clubId: CLUB,
    aggregateType: "fixture",
    aggregateId: String(fixture.id ?? "fx-1"),
  });
}

const SENIOR_FIXTURE = {
  id: "fx-1",
  clubId: CLUB,
  opponent: "Rovers",
  kickoffAt: "2026-03-01T15:00:00.000Z",
  venue: "Home Park",
  homeAway: "home",
  status: "scheduled",
};

describe("shared calendar consumers", () => {
  it("projects a scheduled senior fixture into the shared calendar", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedCalendarConsumers(registry, db as never);

    const outcome = await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.scheduled", SENIOR_FIXTURE),
      { db: db as never },
    );
    assert.equal(outcome.delivered, 1);
    assert.equal(db.calendar.size, 1);
    const row = [...db.calendar.values()][0]!;
    assert.equal(row.title, "Match: vs Rovers");
    assert.equal(row.event_type, "fixture");
    assert.equal(row.starts_at, SENIOR_FIXTURE.kickoffAt);
    assert.equal(row.location, "Home Park");
    assert.equal(row.status, "scheduled");
    assert.equal(row.source_module, "fixture-matchweek-manager");
    assert.equal(row.source_ref, "fx-1");
  });

  it("updates the same calendar row on reschedule and cancels on postponement", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedCalendarConsumers(registry, db as never);

    await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.scheduled", SENIOR_FIXTURE),
      { db: db as never },
    );
    await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.rescheduled", {
        ...SENIOR_FIXTURE,
        kickoffAt: "2026-03-02T15:00:00.000Z",
      }),
      { db: db as never },
    );
    assert.equal(db.calendar.size, 1);
    assert.equal(
      [...db.calendar.values()][0]!.starts_at,
      "2026-03-02T15:00:00.000Z",
    );

    await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.postponed", SENIOR_FIXTURE),
      { db: db as never },
    );
    assert.equal([...db.calendar.values()][0]!.status, "cancelled");
    assert.equal(db.calendar.size, 1);
  });

  it("marks played fixtures completed", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedCalendarConsumers(registry, db as never);
    await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.scheduled", SENIOR_FIXTURE),
      { db: db as never },
    );
    await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.played", SENIOR_FIXTURE),
      { db: db as never },
    );
    assert.equal([...db.calendar.values()][0]!.status, "completed");
  });

  it("projects academy fixtures and comms meetings", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedCalendarConsumers(registry, db as never);

    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "academy.fixture.scheduled",
        {
          id: "afx-1",
          opponentName: "City U12",
          isHome: true,
          scheduledAt: "2026-03-05T10:00:00.000Z",
          venue: "Academy Ground",
        },
        {
          clubId: CLUB,
          aggregateType: "fixture",
          aggregateId: "afx-1",
        },
      ),
      { db: db as never },
    );
    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "comms.meetings.scheduled",
        {
          id: "mtg-1",
          title: "Weekly staff meeting",
          startsAt: "2026-03-06T09:00:00.000Z",
          endsAt: "2026-03-06T10:00:00.000Z",
          location: "Boardroom",
        },
        {
          clubId: CLUB,
          aggregateType: "meeting",
          aggregateId: "mtg-1",
        },
      ),
      { db: db as never },
    );

    assert.equal(db.calendar.size, 2);
    const academy = [...db.calendar.values()].find(
      (r) => r.event_type === "academy_fixture",
    )!;
    assert.equal(academy.title, "Academy vs City U12");
    const meeting = [...db.calendar.values()].find(
      (r) => r.event_type === "meeting",
    )!;
    assert.equal(meeting.title, "Weekly staff meeting");
    assert.equal(meeting.ends_at, "2026-03-06T10:00:00.000Z");
  });

  it("skips payloads without a usable date but still delivers", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedCalendarConsumers(registry, db as never);
    const outcome = await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.scheduled", { id: "fx-2" }),
      { db: db as never },
    );
    assert.equal(outcome.delivered, 1);
    assert.equal(db.calendar.size, 0);
  });

  it("projects governance and maintenance schedules as all-day entries", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedOpsConsumers(registry, db as never);

    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "gov.governance_calendar.upcoming",
        { id: "gov-1", title: "Board meeting", dueOn: "2026-04-01", status: "open" },
        { clubId: CLUB, aggregateType: "governance_calendar", aggregateId: "gov-1" },
      ),
      { db: db as never },
    );
    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "fac.maintenance_schedules.scheduled",
        { id: "fac-1", task: "Boiler service", nextDueOn: "2026-04-10", status: "scheduled" },
        { clubId: CLUB, aggregateType: "maintenance_schedule", aggregateId: "fac-1" },
      ),
      { db: db as never },
    );

    const gov = [...db.calendar.values()].find((r) => r.source_ref === "gov-1")!;
    assert.equal(gov.event_type, "governance");
    assert.equal(gov.starts_at, "2026-04-01T00:00:00.000Z");
    const fac = [...db.calendar.values()].find((r) => r.source_ref === "fac-1")!;
    assert.equal(fac.title, "Maintenance: Boiler service");
    assert.equal(fac.event_type, "maintenance");
  });
});

describe("shared task consumers", () => {
  it("mirrors an approval request as an open shared task and closes it on approval", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedOpsConsumers(registry, db as never);

    const approval = {
      id: "ap-1",
      title: "Matchday poster",
      status: "pending",
    };
    const meta = {
      clubId: CLUB,
      aggregateType: "approval",
      aggregateId: "ap-1",
    };
    await dispatchDomainEvent(
      registry,
      createDomainEvent("mktg.approvals.created", approval, meta),
      { db: db as never },
    );
    assert.equal(db.tasks.size, 1);
    const task = [...db.tasks.values()][0]!;
    assert.equal(task.title, "Approval: Matchday poster");
    assert.equal(task.status, "open");
    assert.equal(task.source_module, "media-marketing-club-communications");

    await dispatchDomainEvent(
      registry,
      createDomainEvent("mktg.approvals.approved", { ...approval, status: "approved" }, meta),
      { db: db as never },
    );
    assert.equal(db.tasks.size, 1);
    assert.equal([...db.tasks.values()][0]!.status, "completed");
  });

  it("rejects map to cancelled and deadlines carry due_on", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedOpsConsumers(registry, db as never);

    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "recruit.approvals.created",
        { id: "ap-2", title: "Trialist shortlist", status: "pending" },
        { clubId: CLUB, aggregateType: "approval", aggregateId: "ap-2" },
      ),
      { db: db as never },
    );
    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "recruit.approvals.rejected",
        { id: "ap-2", title: "Trialist shortlist", status: "rejected" },
        { clubId: CLUB, aggregateType: "approval", aggregateId: "ap-2" },
      ),
      { db: db as never },
    );
    assert.equal([...db.tasks.values()][0]!.status, "cancelled");

    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "comp.deadlines.created",
        { id: "dl-1", title: "Registration deadline", dueOn: "2026-05-01", status: "open" },
        { clubId: CLUB, aggregateType: "deadline", aggregateId: "dl-1" },
      ),
      { db: db as never },
    );
    const deadline = [...db.tasks.values()].find((t) => t.source_ref === "dl-1")!;
    assert.equal(deadline.due_on, "2026-05-01");
    assert.equal(deadline.status, "open");
  });

  it("flags overdue maintenance as urgent and syncs task status changes", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedOpsConsumers(registry, db as never);

    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "fac.maintenance_schedules.overdue",
        { id: "fac-9", task: "Pitch lighting", nextDueOn: "2026-01-01", status: "overdue" },
        { clubId: CLUB, aggregateType: "maintenance_schedule", aggregateId: "fac-9" },
      ),
      { db: db as never },
    );
    const maint = [...db.tasks.values()].find((t) => t.source_ref === "fac-9")!;
    assert.equal(maint.priority, "urgent");
    assert.equal(maint.title, "Maintenance: Pitch lighting");

    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "fixt.matchweek_task.created",
        { id: "mwt-1", title: "Confirm team travel", dueAt: "2026-03-01T12:00:00.000Z", status: "open" },
        { clubId: CLUB, aggregateType: "matchweek_task", aggregateId: "mwt-1" },
      ),
      { db: db as never },
    );
    const mwt = [...db.tasks.values()].find((t) => t.source_ref === "mwt-1")!;
    assert.equal(mwt.due_on, "2026-03-01");

    await dispatchDomainEvent(
      registry,
      createDomainEvent(
        "fixt.matchweek_task.status_changed",
        { id: "mwt-1", title: "Confirm team travel", status: "done", dueAt: "2026-03-01T12:00:00.000Z" },
        { clubId: CLUB, aggregateType: "matchweek_task", aggregateId: "mwt-1" },
      ),
      { db: db as never },
    );
    assert.equal([...db.tasks.values()].find((t) => t.source_ref === "mwt-1")!.status, "completed");
  });

  it("keeps existing status when an update carries an unmappable status", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedOpsConsumers(registry, db as never);

    const meta = { clubId: CLUB, aggregateType: "matchweek_task", aggregateId: "mwt-2" };
    await dispatchDomainEvent(
      registry,
      createDomainEvent("fixt.matchweek_task.created", { id: "mwt-2", title: "Book referee", status: "open" }, meta),
      { db: db as never },
    );
    await dispatchDomainEvent(
      registry,
      createDomainEvent("fixt.matchweek_task.status_changed", { id: "mwt-2", title: "Book referee", status: "in_review", dueAt: "2026-03-02" }, meta),
      { db: db as never },
    );
    const task = [...db.tasks.values()][0]!;
    assert.equal(task.status, "open"); // unmappable payload status -> preserved
  });
});

describe("shared notification consumers", () => {
  it("broadcasts club-wide notifications for postponed fixtures", async () => {
    const db = new FakeOpsDb();
    const registry = new SharedConsumerRegistry();
    registerSharedOpsConsumers(registry, db as never);

    const outcome = await dispatchDomainEvent(
      registry,
      fixtureEvent("fixt.fixture.postponed", {
        ...SENIOR_FIXTURE,
        status: "postponed",
      }),
      { db: db as never },
    );
    // calendar + notification + derived-task projections all ran
    assert.equal(outcome.delivered, 3);
    assert.equal(db.notifications.length, 1);
    assert.equal(db.notifications[0]!.type, "match");
    assert.equal(db.notifications[0]!.title, "Fixture postponed");
    assert.equal(db.notifications[0]!.source_module, "fixture-matchweek-manager");
    // calendar row also flipped to cancelled
    assert.equal([...db.calendar.values()][0]!.status, "cancelled");
    // postponement fans out into dependent reschedule tasks
    const rescheduleTitles = [...db.tasks.values()]
      .map((t) => t.title)
      .filter((t) => t.startsWith("Reschedule") || t.startsWith("Rebook") || t.startsWith("Reconfirm"));
    assert.equal(rescheduleTitles.length, 4);
  });
});

describe("shared permissions", () => {
  it("grants every role at least read access to shared ops", () => {
    for (const role of CLUB_ROLE_NAMES) {
      const perms = permissionsForRoles([role]);
      assert.ok(
        hasPermission(perms, "shared.calendar.read"),
        `${role} cannot read the shared calendar`,
      );
      assert.ok(
        hasPermission(perms, "shared.notifications.read"),
        `${role} cannot read shared notifications`,
      );
    }
  });

  it("lets staff manage shared tasks and keeps manage away from viewers", () => {
    const staff = permissionsForRoles(["staff"]);
    assert.ok(hasPermission(staff, "shared.tasks.manage"));
    assert.ok(hasPermission(staff, "shared.calendar.manage"));
    assert.ok(hasPermission(staff, "shared.audit.read"));

    const viewer = permissionsForRoles(["viewer"]);
    assert.ok(hasPermission(viewer, "shared.tasks.read"));
    assert.ok(!hasPermission(viewer, "shared.tasks.manage"));
    assert.ok(!hasPermission(viewer, "shared.audit.read"));
  });

  it("keeps every router permission inside the vocabulary", () => {
    const required = [
      "shared.tasks.read",
      "shared.tasks.manage",
      "shared.calendar.read",
      "shared.calendar.manage",
      "shared.notifications.read",
      "shared.documents.read",
      "shared.audit.read",
    ];
    // admin "*" covers everything; staff covers all operational
    // permissions used by the router.
    const staff = permissionsForRoles(["staff"]);
    for (const p of required) {
      assert.ok(hasPermission(staff, p), `staff missing ${p}`);
    }
    assert.ok(
      hasPermission(permissionsForRoles(["admin"]), "shared.audit.read"),
    );
  });
});
