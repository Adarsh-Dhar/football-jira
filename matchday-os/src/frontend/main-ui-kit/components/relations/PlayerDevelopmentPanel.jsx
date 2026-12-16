import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";

const REL = "/modules/player-relations-management";

/**
 * PlayerDevelopmentPanel shows a player's development objectives,
 * leadership-group roles, surveys they appear in and recognitions -
 * the development side of the player relations record.
 */
export default function PlayerDevelopmentPanel({ playerId }) {
  const objectives = useApiList(`${REL}/development-objectives`, { pageSize: 100 });
  const leadership = useApiList(`${REL}/leadership-group`, { pageSize: 100 });
  const recognitions = useApiList(`${REL}/recognitions`, { pageSize: 100 });

  const mine = (items) => items.filter((i) => i.playerId === playerId);
  const playerObjectives = mine(objectives.items);
  const playerLeadership = mine(leadership.items);
  const playerRecognitions = mine(recognitions.items);

  return (
    <Stack space="space.150">
      <Text size="small" weight="semibold">Development</Text>
      {playerObjectives.map((o) => (
        <Inline key={o.id} space="space.100" alignBlock="center">
          <Text size="small">
            Objective: {safeText(o.objective || o.title || "", 100)} ·{" "}
            {safeText(o.status || "", 20)}
            {o.reviewOn ? ` · review ${formatDate(o.reviewOn)}` : ""}
          </Text>
        </Inline>
      ))}
      {playerLeadership.map((l) => (
        <Inline key={l.id} space="space.100" alignBlock="center">
          <Text size="small">
            Leadership: {safeText(l.leadershipRole || "", 40)} · {safeText(l.status || "", 20)}
            {l.fromOn ? ` · from ${formatDate(l.fromOn)}` : ""}
          </Text>
        </Inline>
      ))}
      {playerRecognitions.map((r) => (
        <Inline key={r.id} space="space.100" alignBlock="center">
          <Text size="small">
            Recognition: {safeText(r.title || "", 80)}
            {r.awardedOn ? ` · ${formatDate(r.awardedOn)}` : ""}
          </Text>
        </Inline>
      ))}
      {playerObjectives.length === 0 &&
      playerLeadership.length === 0 &&
      playerRecognitions.length === 0 ? (
        <Text size="small" color="color.text.subtle">
          No development records for this player.
        </Text>
      ) : null}
    </Stack>
  );
}
