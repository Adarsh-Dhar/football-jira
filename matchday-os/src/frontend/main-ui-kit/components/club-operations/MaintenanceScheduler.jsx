import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, formatDate, safeText, useApiList } from "../shared/ui";

const FACIL = "/modules/facilities-infrastructure-maintenance";

/**
 * MaintenanceScheduler shows upcoming maintenance tasks, recent
 * inspections and vehicle service dates in one operations view.
 */
export default function MaintenanceScheduler() {
  const schedules = useApiList(`${FACIL}/maintenance-schedules`, { pageSize: 100 });
  const inspections = useApiList(`${FACIL}/inspections`, { pageSize: 100 });
  const vehicles = useApiList(`${FACIL}/vehicles`, { pageSize: 100 });

  const due = schedules.items
    .filter((s) => ["scheduled", "overdue"].includes(s.status))
    .slice(0, 10);
  const recentInspections = inspections.items.slice(0, 6);
  const vehiclesDue = vehicles.items.filter(
    (v) => v.nextServiceOn && new Date(v.nextServiceOn) < new Date(),
  );

  return (
    <Panel title="Maintenance scheduler" subtitle="Upcoming work, inspections and vehicle services.">
      <Stack space="space.100">
        {vehiclesDue.length ? (
          <Text size="small" color="color.text.danger">
            {vehiclesDue.length} vehicle{vehiclesDue.length === 1 ? "" : "s"} overdue for service.
          </Text>
        ) : null}
        {due.map((s) => (
          <Inline key={s.id} space="space.100" alignBlock="center">
            <Text size="small">
              {safeText(s.task || "", 80)} · {safeText(s.status || "", 20)}
              {s.nextDueOn ? ` · due ${formatDate(s.nextDueOn)}` : ""}
            </Text>
          </Inline>
        ))}
        {due.length === 0 ? (
          <Text size="small" color="color.text.subtle">No maintenance due.</Text>
        ) : null}
        {recentInspections.map((i) => (
          <Text key={i.id} size="small" color="color.text.subtle">
            Inspection: {safeText(i.inspectionType || "", 60)} · {safeText(i.status || i.result || "", 20)}
            {i.inspectedOn ? ` · ${formatDate(i.inspectedOn)}` : ""}
          </Text>
        ))}
      </Stack>
    </Panel>
  );
}
