import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const MKT = "/modules/media-marketing-club-communications";

/**
 * PublicationCalendar is the editorial schedule: calendar entries
 * sorted chronologically with their linked content status, plus
 * content items awaiting approval or scheduled to publish.
 */
export default function PublicationCalendar() {
  const entries = useApiList(`${MKT}/calendar-entries`, { pageSize: 200 });
  const content = useApiList(`${MKT}/content-items`, { pageSize: 200 });

  const contentById = {};
  for (const item of content.items) contentById[item.id] = item;

  const sorted = [...entries.items].sort((a, b) =>
    String(a.startsAt || a.publishAt || "").localeCompare(String(b.startsAt || b.publishAt || "")),
  );
  const upcoming = sorted.filter((e) => !["done", "cancelled", "published"].includes(e.status));

  return (
    <Panel title="Editorial calendar" subtitle="Scheduled publications and upcoming content.">
      <Stack space="space.150">
        {upcoming.slice(0, 10).map((entry) => {
          const linked = entry.contentId ? contentById[entry.contentId] : null;
          return (
            <Inline key={entry.id} space="space.200" alignBlock="center">
              <Box xcss={{ minWidth: "130px" }}>
                <Text size="small" color="color.text.subtle">
                  {safeText(String(entry.startsAt || entry.publishAt || "").slice(0, 16).replace("T", " "), 30)}
                </Text>
              </Box>
              <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
                <Text size="small">{safeText(entry.title, 100)}</Text>
                {linked ? (
                  <Text size="small" color="color.text.subtle">
                    {safeText(linked.title, 80)} · {safeText(linked.contentType || "", 30)}
                  </Text>
                ) : null}
              </Stack></Box>
              {entry.status ? <StatusBadge status={entry.status} /> : null}
              {linked?.status ? <StatusBadge status={linked.status} /> : null}
            </Inline>
          );
        })}
        {upcoming.length === 0 ? (
          <Text size="small" color="color.text.subtle">Nothing scheduled.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
