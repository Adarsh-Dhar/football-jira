import React, { useMemo } from "react";
import { Box, Button, Heading, Inline, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import { LoadingOrError, Panel, formatDate, safeText, softPanelStyles, useApiList } from "../shared/ui";
import { canSeePage } from "../../workflows/permissions";
import { summariseScouting } from "./scout-dashboard-utils";
import ScoutIntelligenceAssistant from "../recruitment/ScoutIntelligenceAssistant";
import { dashboardIntelligencePrompts } from "../recruitment/scout-intelligence-prompts";

const RECRUIT = "/modules/recruitment-scouting-talent-identification";
const STAGE_LABELS = [
  ["discovered", "Discovered"],
  ["monitoring", "Monitoring"],
  ["shortlisted", "Shortlisted"],
  ["signed", "Signed"],
  ["rejected", "Rejected"],
];

function Metric({ label, value, note, onClick }) {
  return (
    <Box xcss={softPanelStyles}>
      <Stack space="space.050">
        <Text color="color.text.subtle" size="small" weight="semibold">{label}</Text>
        <Heading as="h4">{value}</Heading>
        {note ? <Text color="color.text.subtle" size="small">{note}</Text> : null}
        {onClick ? (
          <Inline>
            <Button appearance="subtle" spacing="compact" onClick={onClick}>Open</Button>
          </Inline>
        ) : null}
      </Stack>
    </Box>
  );
}

/**
 * ScoutDashboard is the scouting department overview. It reads the
 * existing recruitment lists (players, assignments, reports,
 * shortlists) and summarises them; it writes nothing.
 */
export default function ScoutDashboard({ onNavigate, roles = [] }) {
  // The recruitment director reviews players, reports and
  // shortlists but holds no scouting-assignments grant, so the
  // assignments list (and its metrics) is only requested when the
  // caller's role can actually read it.
  const canViewAssignments = canSeePage("assignments", roles);
  const targets = useApiList(`${RECRUIT}/targets`, { pageSize: 500 });
  const assignments = useApiList(`${RECRUIT}/scouting-assignments`, {
    pageSize: 500,
    enabled: canViewAssignments,
  });
  const reports = useApiList(`${RECRUIT}/scouting-reports`, { pageSize: 500 });
  const shortlists = useApiList(`${RECRUIT}/shortlists`, { pageSize: 200 });

  const summary = useMemo(
    () =>
      summariseScouting({
        targets: targets.items,
        assignments: assignments.items,
        reports: reports.items,
        shortlists: shortlists.items,
      }),
    [targets.items, assignments.items, reports.items, shortlists.items],
  );

  const go = (areaId) => (onNavigate ? () => onNavigate(areaId, undefined) : undefined);
  const loading = targets.loading || reports.loading || shortlists.loading || (canViewAssignments && assignments.loading);
  const error = targets.error || reports.error || shortlists.error || (canViewAssignments ? assignments.error : "");

  return (
    <Stack space="space.200">
      <LoadingOrError loading={loading} error={error} />

      <Panel title="Scouting overview" subtitle="Players, observation work, evaluations and recruitment targets.">
        <Inline shouldWrap space="space.150">
          <Metric label="Players" value={summary.players.total} note="In the player database" onClick={go("players")} />
          {canViewAssignments ? (
            <Metric
              label="Open assignments"
              value={summary.assignments.assigned}
              note={summary.assignments.overdue ? `${summary.assignments.overdue} overdue` : "None overdue"}
              onClick={go("assignments")}
            />
          ) : null}
          <Metric
            label="Reports submitted"
            value={summary.reports.submitted}
            note={`${summary.reports.draft} draft`}
            onClick={go("reports")}
          />
          <Metric label="Open shortlists" value={summary.shortlists.open} note={`${summary.shortlists.total} in total`} onClick={go("shortlists")} />
        </Inline>
      </Panel>

      <ScoutIntelligenceAssistant prompts={dashboardIntelligencePrompts()} />

      <Panel title="Recruitment pipeline" subtitle="Players by recorded recruitment status.">
        <Inline shouldWrap space="space.150">
          {STAGE_LABELS.map(([id, label]) => (
            <Metric key={id} label={label} value={summary.players.byStage[id]} />
          ))}
        </Inline>
      </Panel>

      {canViewAssignments ? (
        <Panel title="Next observation deadlines" subtitle="Open assignments due soonest.">
          {summary.assignments.upcoming.length === 0 ? (
            <Text color="color.text.subtle">No upcoming assignments with a due date.</Text>
          ) : (
            <Stack space="space.100">
              {summary.assignments.upcoming.map((a) => (
                <Inline key={a.id} spread="space-between" alignBlock="center">
                  <Stack space="space.025">
                    <Text weight="semibold">{safeText(a.title || "Assignment", 80)}</Text>
                    <Text color="color.text.subtle" size="small">
                      {safeText(a.scoutName || "Unassigned", 60)} · due {formatDate(a.dueOn)}
                    </Text>
                  </Stack>
                  <StatusBadge status={a.status} />
                </Inline>
              ))}
            </Stack>
          )}
        </Panel>
      ) : null}
    </Stack>
  );
}
