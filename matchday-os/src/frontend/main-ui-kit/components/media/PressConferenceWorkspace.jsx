import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const COMMS = "/modules/media-communications-management";

/**
 * PressConferenceWorkspace is the press office view: upcoming and
 * held press conferences plus statements moving through legal
 * review to release.
 */
export default function PressConferenceWorkspace() {
  const conferences = useApiList(`${COMMS}/press-conferences`, { pageSize: 100 });
  const statements = useApiList(`${COMMS}/statements`, { pageSize: 100 });
  const accreditations = useApiList(`${COMMS}/accreditations`, { pageSize: 100 });

  const upcoming = conferences.items
    .filter((c) => !["held", "cancelled", "completed"].includes(c.status))
    .sort((a, b) => String(a.startsAt || "").localeCompare(String(b.startsAt || "")));
  const inReview = statements.items.filter((s) => ["legal_review", "approved", "draft"].includes(s.status));
  const pendingAccreditation = accreditations.items.filter((a) => ["applied", "pending"].includes(a.status));

  return (
    <Panel title="Press office" subtitle="Conferences, statements and accreditations.">
      <Stack space="space.150">
        <Inline shouldWrap space="space.200">
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Upcoming</Text>
            <Text weight="semibold">{upcoming.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Statements in review</Text>
            <Text weight="semibold">{inReview.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Accreditations pending</Text>
            <Text weight="semibold">{pendingAccreditation.length}</Text>
          </Stack>
        </Inline>
        {upcoming.slice(0, 5).map((conf) => (
          <Inline key={conf.id} space="space.200" alignBlock="center">
            <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
              <Text size="small">{safeText(conf.title, 100)}</Text>
              <Text size="small" color="color.text.subtle">
                {safeText(String(conf.startsAt || "").slice(0, 16).replace("T", " "), 30)}
                {conf.spokespersonName || conf.spokespersonId
                  ? ` · ${safeText(conf.spokespersonName || conf.spokespersonId, 50)}`
                  : ""}
              </Text>
            </Stack></Box>
            {conf.status ? <StatusBadge status={conf.status} /> : null}
          </Inline>
        ))}
        {inReview.slice(0, 4).map((statement) => (
          <Text key={statement.id} size="small" color="color.text.subtle">
            Statement: {safeText(statement.title, 80)} · {safeText(statement.status || "", 20)}
          </Text>
        ))}
        {upcoming.length === 0 && inReview.length === 0 ? (
          <Text size="small" color="color.text.subtle">Nothing on the press schedule.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
