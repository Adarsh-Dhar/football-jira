import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const COMMS = "/modules/media-communications-management";

/**
 * MediaRequestBoard tracks inbound media requests by status and
 * deadline so the press office can triage coverage demands.
 */
export default function MediaRequestBoard() {
  const requests = useApiList(`${COMMS}/media-requests`, { pageSize: 200 });

  const open = requests.items.filter((r) => !["approved", "declined", "rejected", "completed", "closed"].includes(r.status));
  const sorted = [...open].sort((a, b) => String(a.dueAt || "").localeCompare(String(b.dueAt || "")));

  return (
    <Panel title="Media requests" subtitle="Inbound requests awaiting a response.">
      <Stack space="space.150">
        {sorted.slice(0, 10).map((request) => (
          <Inline key={request.id} space="space.200" alignBlock="center">
            <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
              <Text size="small">{safeText(request.title, 100)}</Text>
              <Text size="small" color="color.text.subtle">
                {safeText(request.outlet || "", 60)}
                {request.requestedBy ? ` · ${safeText(request.requestedBy, 60)}` : ""}
                {request.dueAt ? ` · due ${safeText(String(request.dueAt).slice(0, 16).replace("T", " "), 30)}` : ""}
              </Text>
            </Stack></Box>
            {request.status ? <StatusBadge status={request.status} /> : null}
          </Inline>
        ))}
        {sorted.length === 0 ? (
          <Text size="small" color="color.text.subtle">No open media requests.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
