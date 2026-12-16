import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";
import ActivityTimeline from "../shared/ActivityTimeline";

const REL = "/modules/player-relations-management";

function toTimelineEvent(record, kind) {
  return {
    id: record.id,
    title: record.title || `${kind} ${record.meetingType || ""}`.trim(),
    occurredAt: record.scheduledAt || record.heldOn || record.createdAt,
    status: record.status,
    description: record.summary ? safeText(record.summary, 160) : undefined,
  };
}

/**
 * PlayerMeetingTimeline merges a player's meetings, feedback
 * sessions, contract discussions and exit interviews into one
 * chronological activity timeline.
 */
export default function PlayerMeetingTimeline({ playerId }) {
  const meetings = useApiList(`${REL}/meetings`, { pageSize: 100 });
  const feedback = useApiList(`${REL}/feedback-sessions`, { pageSize: 100 });
  const discussions = useApiList(`${REL}/contract-discussions`, { pageSize: 100 });
  const exits = useApiList(`${REL}/exit-interviews`, { pageSize: 100 });

  const loading = meetings.loading || feedback.loading || discussions.loading || exits.loading;
  const events = [
    ...meetings.items.filter((m) => m.playerId === playerId).map((m) => toTimelineEvent(m, "Meeting")),
    ...feedback.items.filter((f) => f.playerId === playerId).map((f) => toTimelineEvent(f, "Feedback")),
    ...discussions.items.filter((d) => d.playerId === playerId).map((d) => toTimelineEvent(d, "Contract discussion")),
    ...exits.items.filter((e) => e.playerId === playerId).map((e) => toTimelineEvent(e, "Exit interview")),
  ].sort((a, b) => new Date(b.occurredAt || 0) - new Date(a.occurredAt || 0));

  if (loading) {
    return <Text size="small" color="color.text.subtle">Loading timeline…</Text>;
  }
  return (
    <Stack space="space.100">
      <Text size="small" weight="semibold">Meetings &amp; touchpoints</Text>
      <ActivityTimeline events={events} emptyText="No meetings or feedback recorded for this player." />
    </Stack>
  );
}
