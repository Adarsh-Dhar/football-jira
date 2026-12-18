import React, { useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Heading, Inline, ProgressBar, SectionMessage, Select, Stack, Text } from "@forge/react";

import { apiRequest, toQueryString } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const FIXTURES_PATH = "/modules/fixture-matchweek-manager/fixtures";
const SQUADS_PATH = "/modules/fixture-matchweek-manager/matchday-squads";
const MATCHWEEKS_PATH = "/modules/fixture-matchweek-manager/matchweeks";
const TASKS_PATH = "/modules/fixture-matchweek-manager/matchweek-tasks";
const SIGNOFFS_PATH = "/modules/fixture-matchweek-manager/matchweek-signoffs";
const APPROVALS_PATH = "/shared/approvals";

// Mirrors MATCHWEEK_SIGNOFF_DEPARTMENTS in the backend. The API
// also returns the authoritative list; this constant is only the
// fallback while the request is in flight.
const SIGNOFF_DEPARTMENTS = [
  "medical",
  "tactical",
  "travel",
  "security",
  "operations",
];

/**
 * MatchweekWorkspace is the match-preparation command view: pick a
 * fixture and see readiness at a glance - squad approval progress,
 * provisional (unverified) selections, open preparation tasks for
 * the fixture's matchweek and outstanding approvals relevant to it.
 */
export default function MatchweekWorkspace({ roles = [], fixtureId: controlledFixtureId, onFixtureChange }) {
  const fixtures = useApiList(FIXTURES_PATH, { pageSize: 100 });
  const matchweeks = useApiList(MATCHWEEKS_PATH, { pageSize: 100 });
  // Fixture Centre owns the selection when it embeds this workspace;
  // standalone use keeps the internal picker state.
  const [internalFixtureId, setInternalFixtureId] = useState("");
  const fixtureId = controlledFixtureId ?? internalFixtureId;
  const setFixtureId = (value) => {
    if (onFixtureChange) onFixtureChange(value);
    else setInternalFixtureId(value);
  };
  const autoSelected = useRef(false);

  // This is a match-PREPARATION view: upcoming fixtures come first
  // (soonest kickoff first) and fixtures whose kickoff has already
  // passed but were never marked played/postponed sink to the bottom
  // so they don't mask the next game.
  const fixtureOptions = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const kickoffDay = (f) => String(f.kickoffAt ?? "").slice(0, 10);
    const decorate = fixtures.items
      .filter((f) => ["scheduled", "postponed"].includes(f.status))
      .map((f) => ({
        fixture: f,
        label: `${safeText(f.opponent, 40)} · ${formatDate(f.kickoffAt)}`,
        value: f.id,
      }));
    const upcoming = decorate
      .filter((o) => kickoffDay(o.fixture) >= today)
      .sort((a, b) =>
        String(a.fixture.kickoffAt).localeCompare(String(b.fixture.kickoffAt)),
      );
    const past = decorate
      .filter((o) => kickoffDay(o.fixture) < today)
      .sort((a, b) =>
        String(b.fixture.kickoffAt).localeCompare(String(a.fixture.kickoffAt)),
      );
    return [...upcoming, ...past].map(({ label, value }) => ({ label, value }));
  }, [fixtures.items]);

  // Default to the soonest upcoming fixture once the list loads so
  // the readiness dashboard is useful without manual selection. A
  // ref guards against re-selecting after the user clears the field.
  useEffect(() => {
    if (autoSelected.current || fixtureId || !fixtureOptions.length) return;
    autoSelected.current = true;
    setFixtureId(fixtureOptions[0].value);
  }, [fixtureOptions, fixtureId]);

  const fixture = fixtures.items.find((f) => f.id === fixtureId);

  /**
   * A fixture has no matchweek_id column; its matchweek is the one
   * whose startsOn..endsOn date range contains the kickoff date.
   * Returns null when no matchweek covers the fixture.
   */
  const matchweek = useMemo(() => {
    if (!fixture?.kickoffAt) return null;
    const kickoffDate = String(fixture.kickoffAt).slice(0, 10);
    return (
      matchweeks.items.find(
        (m) =>
          m.startsOn &&
          m.endsOn &&
          m.startsOn <= kickoffDate &&
          kickoffDate <= m.endsOn,
      ) ?? null
    );
  }, [fixture, matchweeks.items]);

  return (
    <Stack space="space.200">
      <Panel
        title="Matchweek workspace"
        subtitle="Readiness dashboard for the selected fixture."
      >
        <Field label="Fixture">
          <Select
            options={[{ label: "Select a fixture…", value: "" }, ...fixtureOptions]}
            value={optionValue([{ label: "Select a fixture…", value: "" }, ...fixtureOptions], fixtureId)}
            onChange={(e) => setFixtureId((e?.value ?? ""))}
          />
        </Field>
        <LoadingOrError loading={fixtures.loading} error={fixtures.error} />
        {fixture ? (
          <Inline shouldWrap space="space.300" alignBlock="start">
            <Field label="Opponent">
              <Text weight="semibold">{safeText(fixture.opponent)}</Text>
            </Field>
            <Field label="Kickoff">
              <Text>{formatDate(fixture.kickoffAt)}</Text>
            </Field>
            <Field label="Venue">
              <Text>{safeText(fixture.venue)}</Text>
            </Field>
            <Field label="Status">
              <StatusBadge status={fixture.status} />
            </Field>
            <Field label="Matchweek">
              {matchweeks.loading ? (
                <Text color="color.text.subtle" size="small">Loading…</Text>
              ) : matchweek ? (
                <Text>{safeText(matchweek.label)}</Text>
              ) : (
                <Text color="color.text.subtle" size="small">
                  No matchweek covers this fixture
                </Text>
              )}
            </Field>
          </Inline>
        ) : null}
      </Panel>

      {fixtureId ? (
        <>
          <SquadReadiness fixtureId={fixtureId} />
          <DepartmentSignoffs matchweekId={matchweek?.id} />
          <PreparationTasks matchweekId={matchweek?.id} />
          <OutstandingApprovals
            fixtureId={fixtureId}
            matchweekId={matchweek?.id}
          />
        </>
      ) : (
        <Box xcss={softPanelStyles}>
          <Text color="color.text.subtle" size="small">
            Select a fixture to see its readiness dashboard.
          </Text>
        </Box>
      )}
    </Stack>
  );
}

function SquadReadiness({ fixtureId }) {
  const squads = useApiList(
    `${SQUADS_PATH}${toQueryString({ fixtureId })}`,
  );

  const stats = useMemo(() => {
    const rows = squads.items;
    // Matchday squad = starters + substitutes only; reserves and
    // excluded players are not part of the submitted team sheet.
    const active = rows.filter(isMatchdaySquadMember);
    const approved = active.filter((r) => r.approvalStatus === "approved");
    const pending = active.filter((r) => r.approvalStatus === "pending");
    const rejected = active.filter((r) => r.approvalStatus === "rejected");
    const provisional = active.filter(
      (r) => r.eligibility?.provisional === true,
    );
    const unverified = active.filter(
      (r) => r.eligibility && r.eligibility.canFinalize === false,
    );
    return {
      total: active.length,
      approved: approved.length,
      pending: pending.length,
      rejected: rejected.length,
      provisional: provisional.length,
      unverified: unverified.length,
      pct: active.length ? Math.round((approved.length / active.length) * 100) : 0,
    };
  }, [squads.items]);

  return (
    <Panel
      title="Squad readiness"
      subtitle="Team-sheet approval progress and eligibility verification."
    >
      <LoadingOrError loading={squads.loading} error={squads.error} />
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Text size="small">
            {stats.approved}/{stats.total} selections approved
          </Text>
          <Text size="small" color="color.text.subtle">
            {stats.pct}%
          </Text>
        </Inline>
        <ProgressBar progress={stats.pct} />
        <Inline shouldWrap space="space.200" alignBlock="start">
          <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "140px" }}>
            <Text size="small" color="color.text.subtle">Pending approval</Text>
            <Heading as="h4">{stats.pending}</Heading>
          </Box>
          <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "140px" }}>
            <Text size="small" color="color.text.subtle">Provisional (unverified)</Text>
            <Heading as="h4">{stats.provisional}</Heading>
          </Box>
          <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "140px" }}>
            <Text size="small" color="color.text.subtle">Cannot finalise</Text>
            <Heading as="h4">{stats.unverified}</Heading>
          </Box>
          <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "140px" }}>
            <Text size="small" color="color.text.subtle">Rejected</Text>
            <Heading as="h4">{stats.rejected}</Heading>
          </Box>
        </Inline>
        {stats.unverified > 0 ? (
          <SectionMessage appearance="warning">
            {stats.unverified} player(s) have incomplete eligibility
            verification. They can be proposed but cannot be approved
            until every mandatory check completes.
          </SectionMessage>
        ) : null}
      </Stack>
    </Panel>
  );
}

/**
 * Departmental readiness sign-offs for the fixture's matchweek.
 * Each department head (or the matchweek operations manager)
 * attests their area as signed, declined or reopened. Missing rows
 * are pending. The backend enforces that a department-scoped grant
 * can only sign its own department.
 */
function DepartmentSignoffs({ matchweekId }) {
  const signoffs = useApiList(
    matchweekId
      ? `${SIGNOFFS_PATH}${toQueryString({ matchweekId })}`
      : "",
    { enabled: Boolean(matchweekId) },
  );
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");

  const byDepartment = useMemo(() => {
    const map = new Map();
    for (const s of signoffs.items) {
      map.set(s.department, s);
    }
    return map;
  }, [signoffs.items]);

  // The department list is fixed by the backend contract; rows that
  // were never attested simply have no entry in byDepartment.
  const departments = SIGNOFF_DEPARTMENTS;

  async function setStatus(department, status) {
    setBusy(`${department}:${status}`);
    setActionError("");
    try {
      await apiRequest(SIGNOFFS_PATH, {
        method: "PUT",
        body: {
          matchweekId,
          department,
          status,
        },
      });
      await signoffs.reload();
    } catch (err) {
      setActionError(err?.message ?? "Failed to update sign-off");
    } finally {
      setBusy("");
    }
  }

  const signed = departments.filter(
    (d) => byDepartment.get(d)?.status === "signed",
  ).length;
  const declined = departments.filter(
    (d) => byDepartment.get(d)?.status === "declined",
  ).length;

  return (
    <Panel
      title="Department sign-offs"
      subtitle={
        matchweekId
          ? "Medical, tactical, travel, security and operations readiness."
          : "Sign-offs appear once the fixture's matchweek is resolved."
      }
    >
      {!matchweekId ? (
        <Text color="color.text.subtle" size="small">
          No matchweek covers this fixture, so departmental sign-offs
          cannot be recorded.
        </Text>
      ) : (
        <>
          <LoadingOrError loading={signoffs.loading} error={signoffs.error} />
          {actionError ? (
            <SectionMessage appearance="error">{actionError}</SectionMessage>
          ) : null}
          <Inline spread="space-between" alignBlock="center">
            <Text size="small">
              {signed}/{departments.length} departments signed
              {declined > 0 ? ` · ${declined} declined` : ""}
            </Text>
          </Inline>
          <Stack space="space.100">
            {departments.map((dept) => {
              const row = byDepartment.get(dept);
              const status = row?.status ?? "pending";
              return (
                <Box key={dept} xcss={softPanelStyles}>
                  <Inline spread="space-between" alignBlock="center">
                    <Inline space="space.200" alignBlock="center">
                      <Text size="small" weight="semibold">
                        {safeText(dept)}
                      </Text>
                      <StatusBadge status={status} />
                    </Inline>
                    <Inline space="space.100">
                      <Button
                        appearance="primary"
                        isDisabled={busy !== "" || status === "signed"}
                        onClick={() => setStatus(dept, "signed")}
                      >
                        {busy === `${dept}:signed` ? "Signing…" : "Sign"}
                      </Button>
                      <Button
                        appearance="warning"
                        isDisabled={busy !== "" || status === "declined"}
                        onClick={() => setStatus(dept, "declined")}
                      >
                        {busy === `${dept}:declined` ? "Declining…" : "Decline"}
                      </Button>
                      <Button
                        isDisabled={busy !== "" || status === "pending"}
                        onClick={() => setStatus(dept, "pending")}
                      >
                        Reopen
                      </Button>
                    </Inline>
                  </Inline>
                  {row?.decidedAt && status !== "pending" ? (
                    <Text size="small" color="color.text.subtle">
                      {status === "signed" ? "Signed" : "Declined"}{" "}
                      {formatDate(row.decidedAt)}
                      {row.notes ? ` · ${safeText(row.notes, 80)}` : ""}
                    </Text>
                  ) : null}
                </Box>
              );
            })}
          </Stack>
        </>
      )}
    </Panel>
  );
}

function PreparationTasks({ matchweekId }) {
  // Tasks are scoped to the fixture's matchweek - without a
  // resolved matchweek there is nothing match-specific to show.
  const tasks = useApiList(
    matchweekId
      ? `${TASKS_PATH}?status=open&matchweekId=${matchweekId}`
      : "",
    { enabled: Boolean(matchweekId) },
  );
  const blocked = useApiList(
    matchweekId
      ? `${TASKS_PATH}?status=blocked&matchweekId=${matchweekId}`
      : "",
    { enabled: Boolean(matchweekId) },
  );
  const rows = [...tasks.items, ...blocked.items];

  return (
    <Panel
      title="Preparation tasks"
      subtitle={
        matchweekId
          ? "Open and blocked tasks for this fixture's matchweek."
          : "Tasks appear once the fixture's matchweek is resolved."
      }
    >
      {!matchweekId ? (
        <Text color="color.text.subtle" size="small">
          No matchweek covers this fixture, so no matchweek tasks can
          be shown.
        </Text>
      ) : (
        <>
          <LoadingOrError loading={tasks.loading} error={tasks.error} />
          {rows.length === 0 && !tasks.loading ? (
            <Text color="color.text.subtle" size="small">
              No open preparation tasks for this matchweek.
            </Text>
          ) : (
            <Stack space="space.100">
              {rows.slice(0, 10).map((t) => (
                <Box key={t.id} xcss={softPanelStyles}>
                  <Inline spread="space-between" alignBlock="center">
                    <Text size="small">{safeText(t.title, 80)}</Text>
                    <StatusBadge status={t.status} />
                  </Inline>
                  {t.dueAt ? (
                    <Text size="small" color="color.text.subtle">
                      Due {formatDate(t.dueAt)}
                      {t.priority && t.priority !== "normal" ? ` · ${t.priority}` : ""}
                    </Text>
                  ) : null}
                </Box>
              ))}
            </Stack>
          )}
        </>
      )}
    </Panel>
  );
}

import { approvalRelevant, isMatchdaySquadMember } from "./matchweek-utils";

function OutstandingApprovals({ fixtureId, matchweekId }) {
  const approvals = useApiList(`${APPROVALS_PATH}?status=pending`);
  const relevant = useMemo(
    () => approvals.items.filter((a) => approvalRelevant(a, fixtureId, matchweekId)),
    [approvals.items, fixtureId, matchweekId],
  );

  return (
    <Panel
      title="Outstanding approvals"
      subtitle="Pending decisions linked to this fixture or its matchweek."
    >
      <LoadingOrError loading={approvals.loading} error={approvals.error} />
      {relevant.length === 0 && !approvals.loading ? (
        <Text color="color.text.subtle" size="small">
          No pending approvals for this fixture.
        </Text>
      ) : (
        <Stack space="space.100">
          {relevant.slice(0, 10).map((a) => (
            <Box key={a.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small">{safeText(a.title, 80)}</Text>
                <StatusBadge status={a.status} />
              </Inline>
              <Text size="small" color="color.text.subtle">
                {a.sourceModule ? `${a.sourceModule} · ` : ""}
                requested {formatDate(a.createdAt)}
              </Text>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
