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
const TASKS_PATH = "/modules/fixture-matchweek-manager/matchweek-tasks";
const APPROVALS_PATH = "/shared/approvals";

/**
 * MatchweekWorkspace is the match-preparation command view: pick a
 * fixture and see readiness at a glance - squad approval progress,
 * provisional (unverified) selections, open preparation tasks and
 * outstanding club approvals.
 */
export default function MatchweekWorkspace({ roles = [] }) {
  const fixtures = useApiList(FIXTURES_PATH, { pageSize: 100 });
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
          </Inline>
        ) : null}
      </Panel>

      {fixtureId ? (
        <>
          <SquadReadiness fixtureId={fixtureId} />
          <PreparationTasks />
          <OutstandingApprovals />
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
    `${SQUADS_PATH}${toQueryString({ fixtureId, pageSize: 100 })}`,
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

function PreparationTasks() {
  const tasks = useApiList(`${TASKS_PATH}?status=open&pageSize=50`);
  const blocked = useApiList(`${TASKS_PATH}?status=blocked&pageSize=50`);
  const rows = [...tasks.items, ...blocked.items];

  return (
    <Panel
      title="Preparation tasks"
      subtitle="Open and blocked matchweek tasks across departments."
    >
      <LoadingOrError loading={tasks.loading} error={tasks.error} />
      {rows.length === 0 && !tasks.loading ? (
        <Text color="color.text.subtle" size="small">
          No open preparation tasks.
        </Text>
      ) : (
        <Stack space="space.100">
          {rows.slice(0, 10).map((t) => (
            <Box key={t.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small">{safeText(t.title, 80)}</Text>
                <StatusBadge status={t.status} />
              </Inline>
              {t.dueOn ? (
                <Text size="small" color="color.text.subtle">
                  Due {formatDate(t.dueOn)}
                  {t.priority && t.priority !== "normal" ? ` · ${t.priority}` : ""}
                </Text>
              ) : null}
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

function OutstandingApprovals() {
  const approvals = useApiList(`${APPROVALS_PATH}?status=pending&pageSize=50`);

  return (
    <Panel
      title="Outstanding approvals"
      subtitle="Club-wide pending decisions that may gate matchday readiness."
    >
      <LoadingOrError loading={approvals.loading} error={approvals.error} />
      {approvals.items.length === 0 && !approvals.loading ? (
        <Text color="color.text.subtle" size="small">
          No pending approvals.
        </Text>
      ) : (
        <Stack space="space.100">
          {approvals.items.slice(0, 10).map((a) => (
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
