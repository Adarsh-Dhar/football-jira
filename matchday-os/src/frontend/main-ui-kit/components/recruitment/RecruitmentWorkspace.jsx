import React, { useState } from "react";
import { Button, Inline, Stack } from "@forge/react";

import CandidateProfile from "./CandidateProfile";
import ExternalPlayerSearch from "./ExternalPlayerSearch";
import RecruitmentPipeline from "./RecruitmentPipeline";

const VIEWS = [
  { id: "players", label: "Club players" },
  { id: "external", label: "External search" },
];

/**
 * RecruitmentWorkspace is the SCOUT DESK Players screen: the
 * player pipeline plus the selected player's full operational
 * profile (reports, trials, due diligence, medical, approvals and
 * the signed -> squad player conversion), with an external
 * provider search view alongside the club database.
 *
 * `initialTargetId` deep-links straight into a candidate (e.g. from
 * global search); the pipeline resolves it once targets load.
 */
export default function RecruitmentWorkspace({ initialTargetId, roles = [] }) {
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState("players");
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        {VIEWS.map((v) => (
          <Button
            key={v.id}
            appearance={view === v.id ? "primary" : "subtle"}
            onClick={() => setView(v.id)}
          >
            {v.label}
          </Button>
        ))}
        {selected ? (
          <Button appearance="subtle" onClick={() => setSelected(null)}>
            ← Back to players
          </Button>
        ) : null}
      </Inline>

      {view === "external" ? (
        <ExternalPlayerSearch
          roles={roles}
          onImported={() => setRefreshKey((k) => k + 1)}
        />
      ) : selected ? (
        <CandidateProfile
          key={`${selected.id}-${refreshKey}`}
          target={selected}
          roles={roles}
          onChanged={() => setRefreshKey((k) => k + 1)}
          onTargetChange={setSelected}
        />
      ) : (
        <RecruitmentPipeline
          onSelect={setSelected}
          focusTargetId={initialTargetId}
          roles={roles}
        />
      )}
    </Stack>
  );
}
