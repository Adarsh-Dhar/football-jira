import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const MKT = "/modules/media-marketing-club-communications";

const today = () => new Date().toISOString().slice(0, 10);

/**
 * CampaignWorkspace tracks active campaigns against their windows
 * and surfaces the open production requests owed to partners.
 */
export default function CampaignWorkspace() {
  const campaigns = useApiList(`${MKT}/campaigns`, { pageSize: 100 });
  const requests = useApiList(`${MKT}/production-requests`, { pageSize: 200 });

  const now = today();
  const active = campaigns.items.filter(
    (c) => c.status === "active" || (!c.status && c.startsOn <= now && (!c.endsOn || c.endsOn >= now)),
  );
  const upcoming = campaigns.items.filter(
    (c) => c.startsOn > now && !["ended", "cancelled"].includes(c.status),
  );
  const openRequests = requests.items.filter((r) =>
    ["requested", "assigned"].includes(r.status),
  );

  return (
    <Panel title="Campaigns" subtitle="Active and upcoming campaigns with open deliverables.">
      <Stack space="space.150">
        <Inline shouldWrap space="space.200">
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Active</Text>
            <Text weight="semibold">{active.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Upcoming</Text>
            <Text weight="semibold">{upcoming.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Open deliverables</Text>
            <Text weight="semibold">{openRequests.length}</Text>
          </Stack>
        </Inline>
        {[...active, ...upcoming].slice(0, 6).map((campaign) => (
          <Inline key={campaign.id} space="space.200" alignBlock="center">
            <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
              <Text size="small">{safeText(campaign.title, 100)}</Text>
              <Text size="small" color="color.text.subtle">
                {safeText(String(campaign.startsOn || "").slice(0, 10), 20)} →{" "}
                {safeText(String(campaign.endsOn || "").slice(0, 10), 20)}
              </Text>
            </Stack></Box>
            {campaign.status ? <StatusBadge status={campaign.status} /> : null}
          </Inline>
        ))}
        {openRequests.slice(0, 4).map((request) => (
          <Text key={request.id} size="small" color="color.text.subtle">
            Deliverable: {safeText(request.title, 80)} · due{" "}
            {safeText(String(request.dueOn || "").slice(0, 10), 20)} ·{" "}
            {safeText(request.status || "", 20)}
          </Text>
        ))}
        {active.length + upcoming.length === 0 ? (
          <Text size="small" color="color.text.subtle">No campaigns scheduled.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
