import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const MKT = "/modules/media-marketing-club-communications";
const PR = "/modules/player-pr-personal-branding-reputation";

/**
 * CommercialDeliverables tracks the club's commercial obligations:
 * production requests owed to partners, performance reports owed
 * to sponsors, and player PR sponsor obligations.
 */
export default function CommercialDeliverables() {
  const requests = useApiList(`${MKT}/production-requests`, { pageSize: 200 });
  const reports = useApiList(`${MKT}/performance-reports`, { pageSize: 100 });
  const sponsorObligations = useApiList(`${PR}/sponsor-obligations`, { pageSize: 100 });

  const owed = requests.items.filter((r) => !["delivered", "completed", "closed"].includes(r.status));
  const overdue = owed.filter((r) => r.dueOn && String(r.dueOn).slice(0, 10) < new Date().toISOString().slice(0, 10));
  const reportsPending = reports.items.filter((r) => !["ready", "completed", "delivered"].includes(r.status));
  const obligationsOpen = sponsorObligations.items.filter((o) => !["fulfilled", "completed", "closed"].includes(o.status));

  return (
    <Panel title="Commercial deliverables" subtitle="Partner deliverables, reports and sponsor obligations.">
      <Stack space="space.150">
        <Inline shouldWrap space="space.200">
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Owed</Text>
            <Text weight="semibold">{owed.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Overdue</Text>
            <Text weight="semibold" color={overdue.length ? "color.text.danger" : undefined}>
              {overdue.length}
            </Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Reports pending</Text>
            <Text weight="semibold">{reportsPending.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Sponsor obligations</Text>
            <Text weight="semibold">{obligationsOpen.length}</Text>
          </Stack>
        </Inline>
        {[...owed].sort((a, b) => String(a.dueOn || "").localeCompare(String(b.dueOn || ""))).slice(0, 6).map((request) => (
          <Inline key={request.id} space="space.200" alignBlock="center">
            <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
              <Text size="small">{safeText(request.title, 100)}</Text>
              <Text size="small" color="color.text.subtle">
                {safeText(request.requestType || "", 40)}
                {request.dueOn ? ` · due ${safeText(String(request.dueOn).slice(0, 10), 20)}` : ""}
              </Text>
            </Stack></Box>
            <StatusBadge status={overdue.includes(request) ? "overdue" : request.status} />
          </Inline>
        ))}
        {owed.length === 0 ? (
          <Text size="small" color="color.text.subtle">No open deliverables.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
