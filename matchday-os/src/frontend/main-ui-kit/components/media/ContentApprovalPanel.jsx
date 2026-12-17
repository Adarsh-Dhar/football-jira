import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, capitalize, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const MKT = "/modules/media-marketing-club-communications";

/**
 * ContentApprovalPanel is the editorial approval queue: pending
 * approval requests and the content pipeline state (draft →
 * approved → published) so editors can see what is blocked.
 */
export default function ContentApprovalPanel() {
  const approvals = useApiList(`${MKT}/approvals`, { pageSize: 200 });
  const content = useApiList(`${MKT}/content-items`, { pageSize: 200 });

  const pending = approvals.items.filter((a) => ["pending", "requested", "submitted"].includes(a.status));
  const pipeline = { draft: 0, approved: 0, published: 0, rejected: 0 };
  for (const item of content.items) {
    if (pipeline[item.status] !== undefined) pipeline[item.status] += 1;
  }

  return (
    <Panel title="Content approvals" subtitle="Pending approvals and pipeline state.">
      <Stack space="space.150">
        <Inline shouldWrap space="space.200">
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Pending</Text>
            <Text weight="semibold">{pending.length}</Text>
          </Stack>
          {Object.entries(pipeline).map(([status, count]) => (
            <Stack key={status} space="space.050">
              <Text size="small" color="color.text.subtle">
                {capitalize(status)}
              </Text>
              <Text weight="semibold">{count}</Text>
            </Stack>
          ))}
        </Inline>
        {pending.slice(0, 8).map((approval) => (
          <Inline key={approval.id} space="space.200" alignBlock="center">
            <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
              <Text size="small">{safeText(approval.title, 100)}</Text>
              <Text size="small" color="color.text.subtle">
                {approval.approverName || approval.approverId
                  ? `approver ${safeText(approval.approverName || approval.approverId, 60)}`
                  : ""}
              </Text>
            </Stack></Box>
            {approval.status ? <StatusBadge status={approval.status} /> : null}
          </Inline>
        ))}
        {pending.length === 0 ? (
          <Text size="small" color="color.text.subtle">No approvals waiting.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
