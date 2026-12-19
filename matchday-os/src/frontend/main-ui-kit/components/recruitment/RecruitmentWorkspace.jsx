import React, { useState } from "react";
import { Button, Inline, Stack } from "@forge/react";

import CandidateProfile from "./CandidateProfile";
import RecruitmentPipeline from "./RecruitmentPipeline";

/**
 * RecruitmentWorkspace is the SCOUT DESK Players screen: the
 * player pipeline plus the selected player's full operational
 * profile (reports, trials, due diligence, medical, approvals and
 * the signed -> squad player conversion).
 *
 * `initialTargetId` deep-links straight into a candidate (e.g. from
 * global search); the pipeline resolves it once targets load.
 */
export default function RecruitmentWorkspace({ initialTargetId, roles = [] }) {
  const [selected, setSelected] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <Stack space="space.200">
      <Inline space="space.100">
        {selected ? (
          <Button appearance="subtle" onClick={() => setSelected(null)}>
            ← Back to players
          </Button>
        ) : null}
      </Inline>

      {selected ? (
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
