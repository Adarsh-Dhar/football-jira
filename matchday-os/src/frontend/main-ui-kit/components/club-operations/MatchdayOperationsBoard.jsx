import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, formatDate, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const MATCHDAY = "/modules/matchday-operations-incident-centre";

/**
 * MatchdayOperationsBoard is the matchday command view: live and
 * upcoming matchday plans, checklist completion progress and open
 * incidents.
 */
export default function MatchdayOperationsBoard({ fixtureId = "" }) {
  const plans = useApiList(`${MATCHDAY}/matchday-plans`, { pageSize: 100 });
  const checklist = useApiList(`${MATCHDAY}/checklist-items`, { pageSize: 200 });
  const incidents = useApiList(`${MATCHDAY}/incidents`, { pageSize: 100 });

  // Fixture Centre passes the active fixture: fixture-linked records
  // are filtered to it; unfiltered views keep every record.
  const fid = fixtureId ? String(fixtureId) : "";
  const linkMatch = (item) =>
    !fid || String(item?.fixtureId ?? item?.fixture_id ?? "") === fid;
  const scopedPlans = plans.items.filter(linkMatch);
  const scopedIncidents = incidents.items.filter(linkMatch);

  const livePlans = scopedPlans.filter((p) =>
    ["approved", "live"].includes(p.status),
  );
  const openItems = checklist.items.filter((i) => i.status === "open");
  const doneItems = checklist.items.filter((i) => i.status === "complete" || i.status === "completed");
  const openIncidents = scopedIncidents.filter((i) =>
    ["reported", "triaged"].includes(i.status),
  );
  const completion =
    checklist.items.length > 0
      ? Math.round((doneItems.length / checklist.items.length) * 100)
      : 0;

  return (
    <Panel title="Matchday operations" subtitle="Plans, checklists and incidents.">
      <Stack space="space.150">
        <Inline shouldWrap space="space.200">
          <Metric label="Live plans" value={livePlans.length} />
          <Metric label="Checklist open" value={openItems.length} />
          <Metric label="Checklist done" value={`${completion}%`} />
          <Metric label="Open incidents" value={openIncidents.length} />
        </Inline>
        {livePlans.slice(0, 5).map((plan) => (
          <Inline key={plan.id} space="space.100" alignBlock="center">
            <Text size="small">
              {safeText(plan.title || "", 70)}
              {plan.startsAt ? ` · ${formatDate(plan.startsAt)}` : ""}
            </Text>
            {plan.status ? <StatusBadge status={plan.status} /> : null}
          </Inline>
        ))}
        {openIncidents.slice(0, 4).map((incident) => (
          <Text key={incident.id} size="small" color="color.text.danger">
            Incident: {safeText(incident.title || "", 80)} · {safeText(incident.severity || "", 10)} ·{" "}
            {safeText(incident.status || "", 20)}
          </Text>
        ))}
        {openItems.slice(0, 5).map((item) => (
          <Text key={item.id} size="small" color="color.text.subtle">
            Checklist: {safeText(item.title || "", 80)}
            {item.dueAt ? ` · due ${formatDate(item.dueAt)}` : ""}
          </Text>
        ))}
      </Stack>
    </Panel>
  );
}

function Metric({ label, value }) {
  return (
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle">{label}</Text>
      <Text weight="semibold">{value}</Text>
    </Stack>
  );
}
