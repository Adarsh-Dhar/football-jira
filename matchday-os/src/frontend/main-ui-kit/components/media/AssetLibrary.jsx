import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const MKT = "/modules/media-marketing-club-communications";
const DOCS = "/modules/communication-internal-collaboration/shared-documents";

/**
 * AssetLibrary is the media asset view: uploaded files from the
 * shared document store (media-assets category) alongside the
 * content pipeline state. External publishing providers are not
 * configured — publication records stay internal until a provider
 * is wired up.
 */
export default function AssetLibrary() {
  const docs = useApiList(`${DOCS}?category=media-assets`, { pageSize: 100 });
  const content = useApiList(`${MKT}/content-items`, { pageSize: 200 });

  const byType = {};
  const byStatus = { draft: 0, approved: 0, published: 0 };
  for (const item of content.items) {
    const type = item.contentType || "other";
    byType[type] = (byType[type] || 0) + 1;
    if (byStatus[item.status] !== undefined) byStatus[item.status] += 1;
  }

  return (
    <Panel
      title="Asset library"
      subtitle="Uploaded media assets and the content pipeline."
    >
      <Stack space="space.200">
        <Inline shouldWrap space="space.200">
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Assets</Text>
            <Text weight="semibold">{docs.items.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Draft</Text>
            <Text weight="semibold">{byStatus.draft}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Approved</Text>
            <Text weight="semibold">{byStatus.approved}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Published</Text>
            <Text weight="semibold">{byStatus.published}</Text>
          </Stack>
        </Inline>
        <Text size="small" color="color.text.subtle">
          {Object.entries(byType)
            .map(([type, count]) => `${count} ${safeText(type, 30)}`)
            .join(" · ") || "No content items yet."}
        </Text>
        {docs.items.slice(0, 6).map((doc) => (
          <Inline key={doc.id} space="space.100" alignBlock="center">
            <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
              <Text size="small">{safeText(doc.title, 100)}</Text>
              <Text size="small" color="color.text.subtle">
                {safeText(doc.storageKey || doc.category || "", 120)}
              </Text>
            </Stack></Box>
            {doc.status ? <StatusBadge status={doc.status} /> : null}
          </Inline>
        ))}
        {docs.items.length === 0 ? (
          <Text size="small" color="color.text.subtle">
            No media assets uploaded yet — attach files to content items using the attachments panel.
          </Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
