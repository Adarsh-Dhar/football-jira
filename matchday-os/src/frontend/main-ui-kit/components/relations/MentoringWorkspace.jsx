import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";

const REL = "/modules/player-relations-management";

/**
 * MentoringWorkspace lists mentoring assignments - filtered to a
 * single player when `playerId` is supplied (as mentor or mentee),
 * otherwise the full assignment list.
 */
export default function MentoringWorkspace({ playerId }) {
  const { items, loading, error } = useApiList(`${REL}/mentoring`, { pageSize: 100 });

  const pairs = items.filter(
    (m) =>
      !playerId || m.mentorId === playerId || m.menteeId === playerId,
  );

  return (
    <Stack space="space.100">
      <Text size="small" weight="semibold">Mentoring</Text>
      {error ? (
        <Text size="small" color="color.text.danger">{error}</Text>
      ) : loading ? (
        <Text size="small" color="color.text.subtle">Loading…</Text>
      ) : pairs.length === 0 ? (
        <Text size="small" color="color.text.subtle">No mentoring assignments.</Text>
      ) : (
        pairs.map((m) => (
          <Inline key={m.id} space="space.100" alignBlock="center">
            <Text size="small">
              {safeText(m.mentorId || "", 12)} → {safeText(m.menteeId || "", 12)} ·{" "}
              {safeText(m.status || "", 20)}
              {m.startsOn ? ` · from ${formatDate(m.startsOn)}` : ""}
              {m.endsOn ? ` to ${formatDate(m.endsOn)}` : ""}
            </Text>
          </Inline>
        ))
      )}
    </Stack>
  );
}
