import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const FACIL = "/modules/facilities-infrastructure-maintenance";

/**
 * FacilitiesBoard is the facility status board: every facility with
 * its operational state, plus open repair requests and upcoming
 * maintenance.
 */
export default function FacilitiesBoard() {
  const facilities = useApiList(`${FACIL}/facilities`, { pageSize: 100 });
  const repairs = useApiList(`${FACIL}/repair-requests`, { pageSize: 100 });
  const schedules = useApiList(`${FACIL}/maintenance-schedules`, { pageSize: 100 });

  const openRepairs = repairs.items.filter((r) =>
    ["open", "reported", "new", "assigned", "in_progress"].includes(r.status),
  );
  const upcoming = schedules.items.filter((s) =>
    ["scheduled", "overdue"].includes(s.status),
  );

  return (
    <Panel title="Facilities board" subtitle="Operational status, repairs and maintenance.">
      <Stack space="space.100">
        <Inline shouldWrap space="space.200">
          <Metric label="Facilities" value={facilities.items.length} />
          <Metric label="Open repairs" value={openRepairs.length} />
          <Metric label="Maintenance due" value={upcoming.length} />
        </Inline>
        {facilities.items.slice(0, 10).map((facility) => (
          <Inline key={facility.id} space="space.100" alignBlock="center">
            <Text size="small">
              {safeText(facility.name || "", 50)} · {safeText(facility.facilityType || "", 30)}
            </Text>
            {facility.status ? <StatusBadge status={facility.status} /> : null}
          </Inline>
        ))}
        {openRepairs.slice(0, 4).map((r) => (
          <Text key={r.id} size="small" color="color.text.danger">
            Repair: {safeText(r.title || "", 80)} · {safeText(r.status || "", 20)}
            {r.priority ? ` · ${safeText(r.priority, 10)}` : ""}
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
