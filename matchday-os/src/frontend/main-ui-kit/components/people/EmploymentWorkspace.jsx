import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, useApiList } from "../shared/ui";

const HR = "/modules/staff-management-human-resources";

/**
 * EmploymentWorkspace is the club-wide employment overview panel:
 * headcount by status, open onboarding/offboarding tasks, pending
 * leave and department transfers awaiting completion.
 */
export default function EmploymentWorkspace() {
  const staff = useApiList(`${HR}/staff`, { pageSize: 200 });
  const leave = useApiList(`${HR}/leave-requests`, { pageSize: 200 });
  const onboarding = useApiList(`${HR}/onboarding-tasks`, { pageSize: 200 });
  const offboarding = useApiList(`${HR}/offboarding-tasks`, { pageSize: 200 });
  const transfers = useApiList(`${HR}/department-transfers`, { pageSize: 200 });

  const active = staff.items.filter((s) => s.status === "active" || !s.status);
  const onLeave = staff.items.filter((s) => s.status === "on_leave");
  const pendingLeave = leave.items.filter((l) => l.status === "requested");
  const openOnboarding = onboarding.items.filter((t) => t.status !== "done");
  const openOffboarding = offboarding.items.filter((t) => t.status !== "done");
  const pendingTransfers = transfers.items.filter((t) =>
    ["requested", "approved"].includes(t.status),
  );

  return (
    <Panel title="Employment overview" subtitle="Staff availability and checklist progress.">
      <Inline shouldWrap space="space.200">
        <Metric label="Active staff" value={active.length} />
        <Metric label="On leave" value={onLeave.length} />
        <Metric label="Leave to review" value={pendingLeave.length} />
        <Metric label="Onboarding open" value={openOnboarding.length} />
        <Metric label="Offboarding open" value={openOffboarding.length} />
        <Metric label="Transfers pending" value={pendingTransfers.length} />
      </Inline>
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
