import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Heading, Inline, Lozenge, SectionMessage, Select, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import MatchweekWorkspace from "../matchweek/MatchweekWorkspace";
import FixtureImpactReview from "./FixtureImpactReview";
import { LoadingOrError, Panel, formatDate, normaliseError, safeText, softPanelStyles, useApiList } from "../shared/ui";
import { apiRequest, extractCollection } from "../../api";
import { canSeePage } from "../../workflows/permissions";

const FIXTURES = "/modules/fixture-matchweek-manager/fixtures";
const MATCHWEEKS = "/modules/fixture-matchweek-manager/matchweeks";
const MATCHWEEK_TASKS = "/modules/fixture-matchweek-manager/matchweek-tasks";
const SIGNOFFS = "/modules/fixture-matchweek-manager/matchweek-signoffs";
const CHANGE_EVENTS = "/modules/change-impact-engine/change-events";
const ASSESSMENTS = "/modules/change-impact-engine/impact-assessments";
const ACTION_PLANS = "/modules/change-impact-engine/action-plans";

export const TABS = [
  { id: "overview", label: "Overview" },
  { id: "runbook", label: "Runbook" },
  { id: "changes", label: "Changes" },
];

// Departmental sign-off departments mirror MATCHWEEK_SIGNOFF_DEPARTMENTS
// in the backend; used only to summarise status on the Overview tab.
const SIGNOFF_DEPARTMENTS = ["medical", "tactical", "travel", "security", "operations"];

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

const CLOSED_TASK = ["done", "completed", "cancelled"];
const BLOCKED_TASK = ["blocked"];

function taskStatus(task) {
  return String(task?.status || "").toLowerCase();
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
  const [result, setResult] = useState({ items: [], loading: false, error: "" });

  useEffect(() => {
    if (!enabled || !fixtureId || !events.items.length) {
      setResult({ items: [], loading: false, error: "" });
      return undefined;
    }
    let alive = true;
    setResult((prev) => ({ ...prev, loading: true, error: "" }));
    (async () => {
      const collected = [];
      for (const event of events.items) {
        const assessmentPayload = await apiRequest(
          `${ASSESSMENTS}?changeEventId=${encodeURIComponent(event.id)}&pageSize=100`,
        );
        for (const assessment of extractCollection(assessmentPayload).items) {
          const planPayload = await apiRequest(
            `${ACTION_PLANS}?assessmentId=${encodeURIComponent(assessment.id)}&pageSize=100`,
          );
          for (const plan of extractCollection(planPayload).items) {
            collected.push({ ...plan, changeEventId: event.id });
          }
        }
      }
      if (alive) setResult({ items: collected, loading: false, error: "" });
    })().catch((err) => {
      if (alive) {
        setResult({ items: [], loading: false, error: normaliseError(err) });
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.items, enabled, fixtureId]);

  return { events, ...result };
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
  const remainingActions = totalActions - completedActions;

  const readiness = useMemo(() => {
    if (blockedActions > 0) return { label: "At risk", appearance: "danger" };
    if (totalActions > 0 && remainingActions === 0) return { label: "Ready", appearance: "success" };
    return { label: "In progress", appearance: "inprogress" };
  }, [blockedActions, totalActions, remainingActions]);

  const signedCount = signoffs.items.filter((s) => s.status === "signed").length;
  const declinedCount = signoffs.items.filter((s) => s.status === "declined").length;

  const openChangePlans = impacts.items.filter(
    (p) => !["done", "cancelled", "completed"].includes(String(p.status || "").toLowerCase()),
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
              <Panel title="Readiness" subtitle="Match actions for this fixture's matchweek.">
                <Inline shouldWrap space="space.150">
                  <CountTile label="Total actions" value={totalActions} loading={tasks.loading} />
                  <CountTile label="Completed" value={completedActions} loading={tasks.loading} />
                  <CountTile label="Blocked" value={blockedActions} loading={tasks.loading} />
                  <CountTile label="Remaining" value={remainingActions} loading={tasks.loading} />
                </Inline>
                <Inline spread="space-between" alignBlock="center">
                  <Lozenge appearance={readiness.appearance}>{readiness.label}</Lozenge>
                  <Text size="small" color="color.text.subtle">
                    {matchweek ? `Matchweek: ${safeText(matchweek.label, 40)}` : "No matchweek covers this fixture"}
                  </Text>
                </Inline>
              </Panel>
              <Panel title="Department status" subtitle="Matchweek sign-off progress.">
                <LoadingOrError loading={signoffs.loading} error={signoffs.error} />
                {!matchweek ? (
                  <Text color="color.text.subtle" size="small">
                    No matchweek covers this fixture, so departmental sign-offs cannot be shown.
                  </Text>
                ) : !signoffs.loading && !signoffs.items.length ? (
                  <Text color="color.text.subtle" size="small">
                    No departments have signed off yet ({SIGNOFF_DEPARTMENTS.length} expected).
                  </Text>
                ) : (
                  <Stack space="space.050">
                    {signoffs.items.slice(0, SIGNOFF_DEPARTMENTS.length).map((s) => (
                      <Inline key={s.id || s.department} spread="space-between" alignBlock="center">
                        <Text size="small">{safeText(s.department, 40)}</Text>
                        <StatusBadge status={s.status} />
                      </Inline>
                    ))}
                    {declinedCount > 0 ? (
                      <Text size="small" color="color.text.subtle">
                        {declinedCount} department{declinedCount > 1 ? "s have" : " has"} declined.
                      </Text>
                    ) : null}
                    <Text size="small" color="color.text.subtle">
                      {signedCount}/{SIGNOFF_DEPARTMENTS.length} signed
                    </Text>
                  </Stack>
                )}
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
                            {plan.dueOn ? `Due ${formatDate(plan.dueOn)}` : "No due date"}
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
