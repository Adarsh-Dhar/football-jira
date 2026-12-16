import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";

const REL = "/modules/player-relations-management";

/**
 * FeedbackPanel lists a player's feedback sessions plus their
 * concerns, grievances and exit interviews - the player's voice
 * record. Restricted records only appear when the API returns them.
 */
export default function FeedbackPanel({ playerId }) {
  const feedback = useApiList(`${REL}/feedback-sessions`, { pageSize: 100 });
  const concerns = useApiList(`${REL}/concerns-requests`, { pageSize: 100 });
  const grievances = useApiList(`${REL}/grievances`, { pageSize: 100 });
  const exits = useApiList(`${REL}/exit-interviews`, { pageSize: 100 });

  const mine = (items) => items.filter((i) => i.playerId === playerId);
  const sessions = mine(feedback.items);
  const playerConcerns = mine(concerns.items);
  const playerGrievances = mine(grievances.items);
  const exitInterviews = mine(exits.items);

  return (
    <Stack space="space.150">
      <Text size="small" weight="semibold">Feedback &amp; concerns</Text>
      {sessions.length === 0 && playerConcerns.length === 0 && playerGrievances.length === 0 ? (
        <Text size="small" color="color.text.subtle">No feedback or concerns on record.</Text>
      ) : null}
      {sessions.map((s) => (
        <Inline key={s.id} space="space.100" alignBlock="center">
          <Text size="small">
            Feedback: {safeText(s.title || "", 60)} · {safeText(s.status || "", 20)}
            {s.heldOn ? ` · ${formatDate(s.heldOn)}` : ""}
          </Text>
        </Inline>
      ))}
      {playerConcerns.map((c) => (
        <Inline key={c.id} space="space.100" alignBlock="center">
          <Text size="small">
            Concern: {safeText(c.title || c.summary || "", 80)} · {safeText(c.status || "", 20)}
          </Text>
        </Inline>
      ))}
      {playerGrievances.map((g) => (
        <Inline key={g.id} space="space.100" alignBlock="center">
          <Text size="small">
            Grievance: {safeText(g.title || g.summary || "", 80)} · {safeText(g.status || "", 20)}
          </Text>
        </Inline>
      ))}
      {exitInterviews.map((e) => (
        <Inline key={e.id} space="space.100" alignBlock="center">
          <Text size="small">
            Exit interview: {safeText(e.title || "", 60)} · {safeText(e.status || "", 20)}
            {e.conductedOn ? ` · ${formatDate(e.conductedOn)}` : ""}
          </Text>
        </Inline>
      ))}
    </Stack>
  );
}
