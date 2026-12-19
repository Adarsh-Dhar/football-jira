import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Heading, Inline, Lozenge, SectionMessage, Select, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import MatchweekWorkspace from "../matchweek/MatchweekWorkspace";
import FixtureImpactReview from "./FixtureImpactReview";
import { computeFixtureReadiness } from "./fixture-readiness";
import { LoadingOrError, Panel, formatDate, normaliseError, safeText, softPanelStyles, useApiList } from "../shared/ui";
import { departmentLabel, moduleLabel } from "../shared/departments";
import { apiRequest, extractCollection } from "../../api";
import { canSeePage } from "../../workflows/permissions";

const FIXTURES = "/modules/fixture-matchweek-manager/fixtures";
const MATCHWEEKS = "/modules/fixture-matchweek-manager/matchweeks";
const MATCHWEEK_TASKS = "/modules/fixture-matchweek-manager/matchweek-tasks";
const SIGNOFFS = "/modules/fixture-matchweek-manager/matchweek-signoffs";
const CHANGE_EVENTS = "/modules/change-impact-engine/change-events";
const ASSESSMENTS = "/modules/change-impact-engine/impact-assessments";
const AFFECTED_MODULES = "/modules/change-impact-engine/affected-modules";
const ACTION_PLANS = "/modules/change-impact-engine/action-plans";

export const TABS = [
  { id: "overview", label: "Overview" },
  { id: "runbook", label: "Runbook" },
  { id: "changes", label: "Changes" },
];

// Task statuses that count as finished for readiness. Impact
// action plans reuse the same closed set plus "waiting" (parked
// until a postponed fixture gets a new date - still unresolved).
const CLOSED_TASK = ["done", "completed", "cancelled"];
const BLOCKED_TASK = ["blocked"];
const RESOLVED_PLAN = ["done", "cancelled", "completed"];

/** Normalise whatever id shape arrives (string, uuid object, number). */
function normId(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

function fixtureOptions(fixtures) {
  const today = new Date().toISOString().slice(0, 10);
  const kickoffDay = (f) => String(f.kickoffAt ?? "").slice(0, 10);
  const decorate = fixtures
    .filter((f) => ["scheduled", "postponed"].includes(f.status))
    .map((f) => ({
      fixture: f,
      label: `${safeText(f.opponent || f.competitionName || "Fixture", 40)} · ${formatDate(f.kickoffAt)}`,
      value: f.id,
    }));
  const upcoming = decorate
    .filter((o) => kickoffDay(o.fixture) >= today)
    .sort((a, b) => String(a.fixture.kickoffAt).localeCompare(String(b.fixture.kickoffAt)));
  const past = decorate
    .filter((o) => kickoffDay(o.fixture) < today)
    .sort((a, b) => String(b.fixture.kickoffAt).localeCompare(String(a.fixture.kickoffAt)));
  return [...upcoming, ...past].map(({ label, value }) => ({ label, value }));
}

/** Small count tile used on the Overview tab. */
function CountTile({ label, value, loading }) {
  return (
    <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "120px" }}>
      <Text size="small" color="color.text.subtle">{label}</Text>
      <Heading as="h4">{loading ? "…" : value}</Heading>
    </Box>
  );
}

function taskStatus(task) {
  return String(task?.status || "").toLowerCase();
}

function planStatus(plan) {
  return String(plan?.status || "").toLowerCase();
}

/** True when a YYYY-MM-DD due date is already past. */
function isOverdue(dateValue) {
  if (!dateValue) return false;
  const time = new Date(dateValue).getTime();
  if (Number.isNaN(time)) return false;
  return time < Date.now();
}

/**
 * Loads every change-impact artefact that belongs to ONE fixture:
 * its change events (filtered by sourceEntityId), each event's
 * assessments and each assessment's action plans. Used by the
 * Runbook tab so approved fixture-change actions appear alongside
 * the matchweek tasks.
 */
function useFixtureImpacts(fixtureId, enabled) {
  const events = useApiList(
    enabled && fixtureId
      ? `${CHANGE_EVENTS}?sourceModule=fixture-matchweek-manager&sourceEntityId=${encodeURIComponent(fixtureId)}&pageSize=100`
      : "",
    { enabled: Boolean(enabled && fixtureId) },
  );
  const [result, setResult] = useState({
    items: [],
    affected: [],
    loading: false,
    error: "",
  });

  useEffect(() => {
    if (!enabled || !fixtureId || !events.items.length) {
      setResult({ items: [], affected: [], loading: false, error: "" });
      return undefined;
    }
    let alive = true;
    setResult((prev) => ({ ...prev, loading: true, error: "" }));
    (async () => {
      const collected = [];
      const affected = [];
      for (const event of events.items) {
        const assessmentPayload = await apiRequest(
          `${ASSESSMENTS}?changeEventId=${encodeURIComponent(event.id)}&pageSize=100`,
        );
        for (const assessment of extractCollection(assessmentPayload).items) {
          const [planPayload, modulePayload] = await Promise.all([
            apiRequest(
              `${ACTION_PLANS}?assessmentId=${encodeURIComponent(assessment.id)}&pageSize=100`,
            ),
            apiRequest(
              `${AFFECTED_MODULES}?assessmentId=${encodeURIComponent(assessment.id)}&pageSize=100`,
            ),
          ]);
          for (const plan of extractCollection(planPayload).items) {
            collected.push({ ...plan, changeEventId: event.id });
          }
          for (const mod of extractCollection(modulePayload).items) {
            affected.push({ ...mod, changeEventId: event.id });
          }
        }
      }
      if (alive) {
        setResult({ items: collected, affected, loading: false, error: "" });
      }
    })().catch((err) => {
      if (alive) {
        setResult({ items: [], affected: [], loading: false, error: normaliseError(err) });
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.items, enabled, fixtureId]);

  // The combined state reflects BOTH requests: the change-event
  // list and the per-event plan/module fan-out. A failed event
  // request must never look like an empty change history.
  return {
    events,
    ...result,
    loading: events.loading || result.loading,
    error: events.error || result.error,
  };
}

/**
 * Fixture Centre is the integrated match workspace: pick ONE
 * fixture and work through Overview, Runbook and Changes without
 * losing the fixture context. Overview reports real readiness from
 * the fixture's matchweek tasks; Runbook keeps the match-prep
 * workspace plus fixture-change actions; Changes reviews the
 * impact-engine record and its Jira-linked approvals.
 */
export default function FixtureCentre({ initialFixtureId, roles = [], clubEpochRef, onNavigate }) {
  const fixtures = useApiList(FIXTURES, { pageSize: 100 });
  // Fixture ids are normalised to strings everywhere so a uuid from
  // search/context and a uuid from the list always compare equal.
  const [fixtureId, setFixtureId] = useState(normId(initialFixtureId));
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    const next = normId(initialFixtureId);
    if (next && next !== fixtureId) {
      setFixtureId(next);
      setTab("overview");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFixtureId]);

  const options = useMemo(() => fixtureOptions(fixtures.items), [fixtures.items]);
  const fixture = fixtures.items.find((f) => normId(f.id) === fixtureId);

  const matchweeks = useApiList(MATCHWEEKS, {
    enabled: Boolean(fixtureId) && canSeePage("matchweek", roles),
    pageSize: 100,
  });
  // Tasks key on matchweekId, not fixtureId: resolve the fixture's
  // matchweek from its kickoff date (same rule as MatchweekWorkspace).
  const matchweek = useMemo(() => {
    if (!fixture?.kickoffAt) return null;
    const kickoffDate = String(fixture.kickoffAt).slice(0, 10);
    return (
      matchweeks.items.find(
        (m) => m.startsOn && m.endsOn && m.startsOn <= kickoffDate && kickoffDate <= m.endsOn,
      ) ?? null
    );
  }, [fixture, matchweeks.items]);
  // All matchweek tasks (open AND closed) feed the readiness counts.
  const tasks = useApiList(
    matchweek ? `${MATCHWEEK_TASKS}?matchweekId=${encodeURIComponent(matchweek.id)}` : "",
    { enabled: Boolean(matchweek) && canSeePage("matchweek", roles) },
  );
  const signoffs = useApiList(
    matchweek ? `${SIGNOFFS}?matchweekId=${encodeURIComponent(matchweek.id)}` : "",
    { enabled: Boolean(matchweek) && canSeePage("matchweek", roles) },
  );

  const impacts = useFixtureImpacts(fixtureId, canSeePage("matchweek", roles));

  const taskRows = tasks.items;
  const totalActions = taskRows.length;
  const completedActions = taskRows.filter((t) => CLOSED_TASK.includes(taskStatus(t))).length;
  const blockedActions = taskRows.filter((t) => BLOCKED_TASK.includes(taskStatus(t))).length;
  const overdueActions = taskRows.filter(
    (t) => !CLOSED_TASK.includes(taskStatus(t)) && isOverdue(t.dueAt),
  ).length;
  const remainingActions = totalActions - completedActions;

  const changePlans = impacts.items;
  const openChangePlans = changePlans.filter(
    (p) => !RESOLVED_PLAN.includes(planStatus(p)),
  );
  const overdueChangePlans = openChangePlans.filter((p) => isOverdue(p.dueOn)).length;

  const declinedCount = signoffs.items.filter((s) => s.status === "declined").length;

  // ONE readiness calculation across every operational input:
  // matchweek tasks, fixture-change action plans and departmental
  // sign-offs. Open impact work can never leave the fixture
  // looking "Ready".
  const readiness = useMemo(
    () =>
      computeFixtureReadiness({
        loading: tasks.loading || impacts.loading,
        blockedCount: blockedActions,
        overdueCount: overdueActions + overdueChangePlans,
        declinedSignoffs: declinedCount,
        hasOperationalPlan: Boolean(matchweek) || taskRows.length > 0 || changePlans.length > 0,
        hasWorkItems: totalActions > 0 || changePlans.length > 0,
        incompleteCount: remainingActions + openChangePlans.length,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      tasks.loading,
      impacts.loading,
      blockedActions,
      overdueActions,
      overdueChangePlans,
      declinedCount,
      matchweek,
      taskRows.length,
      changePlans.length,
      totalActions,
      remainingActions,
      openChangePlans.length,
    ],
  );

  const tabs = TABS.filter((t) => {
    if (t.id === "overview" || t.id === "runbook" || t.id === "changes") {
      return canSeePage("matchweek", roles);
    }
    return true;
  });
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "overview";

  return (
    <Stack space="space.200">
      <Panel title="Match workspace" subtitle="One fixture: readiness, runbook and change impact.">
        <LoadingOrError loading={fixtures.loading} error={fixtures.error} />
        <Select
          id="fixture-centre-select"
          placeholder="Choose a fixture"
          options={options}
          value={options.find((o) => normId(o.value) === fixtureId) || undefined}
          onChange={(option) => {
            setFixtureId(normId(option?.value));
            setTab("overview");
          }}
        />
      </Panel>

      {!fixtureId ? (
        <SectionMessage appearance="information">Choose a fixture to open its match workspace.</SectionMessage>
      ) : (
        <>
          {fixture ? (
            <Box xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Stack space="space.025">
                  <Text weight="semibold">
                    {safeText(fixture.opponent || "Fixture", 60)} {fixture.homeAway ? `(${fixture.homeAway})` : ""}
                  </Text>
                  <Text color="color.text.subtle" size="small">
                    {formatDate(fixture.kickoffAt)}
                    {fixture.venue ? ` · ${fixture.venue}` : ""}
                    {fixture.competitionName ? ` · ${safeText(fixture.competitionName, 40)}` : ""}
                  </Text>
                </Stack>
                <StatusBadge status={fixture.status} />
              </Inline>
            </Box>
          ) : null}

          <Inline space="space.100" shouldWrap>
            {tabs.map((t) => (
              <Button
                key={t.id}
                appearance={t.id === activeTab ? "primary" : "subtle"}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </Inline>

          {activeTab === "overview" ? (
            <Stack space="space.200">
              <Panel
                title="Readiness"
                subtitle="Matchweek tasks plus fixture-change actions for this fixture."
              >
                <Inline shouldWrap space="space.150">
                  <CountTile label="Total actions" value={totalActions} loading={tasks.loading} />
                  <CountTile label="Completed" value={completedActions} loading={tasks.loading} />
                  <CountTile label="Blocked" value={blockedActions + overdueActions} loading={tasks.loading || impacts.loading} />
                  <CountTile label="Change actions open" value={openChangePlans.length} loading={impacts.loading} />
                </Inline>
                <Inline spread="space-between" alignBlock="center">
                  <Lozenge appearance={readiness.appearance}>{readiness.label}</Lozenge>
                  <Text size="small" color="color.text.subtle">
                    {matchweek ? `Matchweek: ${safeText(matchweek.label, 40)}` : "No matchweek covers this fixture"}
                    {declinedCount > 0 ? ` · ${declinedCount} sign-off${declinedCount > 1 ? "s" : ""} declined` : ""}
                  </Text>
                </Inline>
              </Panel>
              <Panel
                title="Affected departments"
                subtitle="Departments flagged by fixture changes, with their required follow-up."
                action={
                  impacts.affected.length ? (
                    <Button appearance="subtle" onClick={() => setTab("changes")}>
                      Review in Changes
                    </Button>
                  ) : null
                }
              >
                <LoadingOrError loading={impacts.loading} error={impacts.error} />
                {!impacts.loading && !impacts.affected.length ? (
                  <Text color="color.text.subtle" size="small">
                    No fixture changes recorded for this fixture, so no departments are affected yet.
                  </Text>
                ) : null}
                <Stack space="space.050">
                  {impacts.affected.slice(0, 8).map((mod) => (
                    <Inline key={`${mod.changeEventId}-${mod.id}`} spread="space-between" alignBlock="center">
                      <Text size="small">{moduleLabel(mod.moduleKey) || safeText(mod.moduleKey, 40)}</Text>
                      <StatusBadge status={mod.status} />
                    </Inline>
                  ))}
                  {impacts.affected.length > 8 ? (
                    <Text size="small" color="color.text.subtle">
                      +{impacts.affected.length - 8} more under Changes.
                    </Text>
                  ) : null}
                </Stack>
              </Panel>
            </Stack>
          ) : null}

          {activeTab === "runbook" ? (
            <Stack space="space.200">
              <MatchweekWorkspace
                roles={roles}
                fixtureId={fixtureId}
                onFixtureChange={(value) => setFixtureId(normId(value))}
              />
              <Panel
                title="Fixture change actions"
                subtitle="Operational actions generated by fixture changes, with owners and deadlines."
              >
                <LoadingOrError loading={impacts.loading} error={impacts.error} />
                {!impacts.loading && !impacts.items.length ? (
                  <Text color="color.text.subtle" size="small">
                    No fixture-change actions yet. Reschedule or postpone this fixture to generate them.
                  </Text>
                ) : null}
                <Stack space="space.100">
                  {impacts.items.map((plan) => (
                    <Box key={`${plan.changeEventId}-${plan.id}`} xcss={softPanelStyles}>
                      <Inline spread="space-between" alignBlock="center">
                        <Stack space="space.025">
                          <Text size="small" weight="semibold">{safeText(plan.title, 90)}</Text>
                          <Text size="small" color="color.text.subtle">
                            {departmentLabel(plan.departmentKey) ? `${departmentLabel(plan.departmentKey)} · ` : ""}
                            {plan.status === "waiting"
                              ? "Waiting for a new fixture date"
                              : plan.dueOn
                                ? `Due ${formatDate(plan.dueOn)}`
                                : "No due date"}
                            {plan.ownerId ? ` · Owner ${safeText(plan.ownerId, 24)}` : ""}
                            {plan.jiraIssueKey ? ` · ${plan.jiraIssueKey}` : ""}
                          </Text>
                        </Stack>
                        <StatusBadge status={plan.status} />
                      </Inline>
                    </Box>
                  ))}
                </Stack>
                {openChangePlans.length ? (
                  <Text size="small" color="color.text.subtle">
                    {openChangePlans.length} fixture-change action{openChangePlans.length > 1 ? "s" : ""} still open - review them under Changes.
                  </Text>
                ) : null}
              </Panel>
            </Stack>
          ) : null}

          {activeTab === "changes" ? (
            <FixtureImpactReview fixture={fixture} fixtureId={fixtureId} roles={roles} />
          ) : null}
        </>
      )}
    </Stack>
  );
}
