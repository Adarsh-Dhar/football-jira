import React, { useState } from "react";
import { Inline, Stack, Text } from "@forge/react";

import EntitySelect from "../shared/EntitySelect";
import { Panel } from "../shared/ui";
import PlayerMeetingTimeline from "./PlayerMeetingTimeline";
import FeedbackPanel from "./FeedbackPanel";
import MentoringWorkspace from "./MentoringWorkspace";
import PlayerDevelopmentPanel from "./PlayerDevelopmentPanel";

const PLAYER_ENTITY = {
  module: "squad-player-coordination",
  resource: "players",
  labelKey: "fullName",
};

/**
 * PlayerCaseDetail is the player relations case view: pick a player
 * and see their complete relations history - meetings, feedback,
 * concerns, grievances, mentoring, exit interviews, leadership roles,
 * development objectives and recognitions - aggregated from the
 * player-relations module endpoints. Confidential welfare and
 * grievance material is only rendered when the backend returns it;
 * the API's own permissions decide visibility.
 */
export default function PlayerCaseDetail() {
  const [playerId, setPlayerId] = useState("");

  return (
    <Panel
      title="Player case detail"
      subtitle="Meetings, feedback, concerns and development for one player."
    >
      <Stack space="space.200">
        <EntitySelect
          entity={PLAYER_ENTITY}
          value={playerId}
          onChange={setPlayerId}
          label="Choose a player…"
          clearable
        />
        {playerId ? (
          <Stack space="space.200">
            <PlayerMeetingTimeline playerId={playerId} />
            <FeedbackPanel playerId={playerId} />
            <MentoringWorkspace playerId={playerId} />
            <PlayerDevelopmentPanel playerId={playerId} />
          </Stack>
        ) : (
          <Text size="small" color="color.text.subtle">
            Select a player to load their relations history.
          </Text>
        )}
      </Stack>
    </Panel>
  );
}
