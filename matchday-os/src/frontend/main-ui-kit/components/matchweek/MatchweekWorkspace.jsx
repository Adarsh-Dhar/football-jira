import React, { useMemo, useState } from "react";
import {
  Box,
  Heading,
  Inline,
  ProgressBar,
  SectionMessage,
  Select,
  Stack,
  Text,
} from "@forge/react";

import { toQueryString } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const FIXTURES_PATH = "/modules/fixture-matchweek-manager/fixtures";
const SQUADS_PATH = "/modules/fixture-matchweek-manager/matchday-squads";
const MATCHWEEKS_PATH = "/modules/fixture-matchweek-manager/matchweeks";
const TASKS_PATH = "/modules/fixture-matchweek-manager/matchweek-tasks";
const APPROVALS_PATH = "/shared/approvals";

/**
 * MatchweekWorkspace is the match-preparation command view: pick a
 * fixture and see readiness at a glance - squad approval progress,
 * provisional (unverified) selections, open preparation tasks for
 * the fixture's matchweek and outstanding approvals relevant to it.
 */
export default function MatchweekWorkspace({ roles = [] }) {
  const fixtures = useApiList(FIXTURES_PATH, { pageSize: 100 });
  const matchweeks = useApiList(MATCHWEEKS_PATH, { pageSize: 100 });
  const [fixtureId, setFixtureId] = useState("");

  const fixtureOptions = useMemo(
    () =>
      fixtures.items
        .filter((f) => ["scheduled", "postponed"].includes(f.status))
        .map((f) => ({
          label: `${safeText(f.opponent, 40)} · ${formatDate(f.kickoffAt)}`,
          value: f.id,
        })),
    [fixtures.items],
  );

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
            value={fixtureId}
            onChange={(e) => setFixtureId(e.target.value)}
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
    const active = rows.filter((r) => r.status !== "excluded");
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
          <Box xcss={softPanelStyles} style={{ flex: 1, minWidth: 140 }}>
            <Text size="small" color="color.text.subtle">Pending approval</Text>
            <Heading as="h4">{stats.pending}</Heading>
          </Box>
          <Box xcss={softPanelStyles} style={{ flex: 1, minWidth: 140 }}>
            <Text size="small" color="color.text.subtle">Provisional (unverified)</Text>
            <Heading as="h4">{stats.provisional}</Heading>
          </Box>
          <Box xcss={softPanelStyles} style={{ flex: 1, minWidth: 140 }}>
            <Text size="small" color="color.text.subtle">Cannot finalise</Text>
            <Heading as="h4">{stats.unverified}</Heading>
          </Box>
          <Box xcss={softPanelStyles} style={{ flex: 1, minWidth: 140 }}>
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

/**
 * Pending approvals relevant to the selected fixture/matchweek.
 * Approvals carry their origin in sourceModule/sourceRef and an
 * optional payload snapshot, so relevance is decided by matching
 * the fixture or matchweek id against those fields - club-wide
 * approvals for unrelated work are deliberately hidden here.
 */
function approvalRelevant(a, fixtureId, matchweekId) {
  if (a.sourceModule === "fixture-matchweek-manager") return true;
  const refs = [a.sourceRef, a.payload?.fixtureId, a.payload?.matchweekId];
  return refs.some((ref) => ref === fixtureId || ref === matchweekId);
}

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
