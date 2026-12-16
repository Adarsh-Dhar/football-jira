import React, { useState } from "react";
import { Button, Inline, Stack } from "@forge/react";

import CandidateProfile from "./CandidateProfile";
import RecruitmentPipeline from "./RecruitmentPipeline";

/**
 * RecruitmentWorkspace is the primary Recruitment screen: the
 * pipeline board plus the selected candidate's full operational
 * profile (reports, trials, due diligence, medical, approvals and
 * the signed -> squad player conversion).
 */
export default function RecruitmentWorkspace() {
  const [selected, setSelected] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <Stack space="space.200">
      <Inline space="space.100">
        {selected ? (
          <Button appearance="subtle" onClick={() => setSelected(null)}>
            ← Back to pipeline
          </Button>
        ) : null}
      </Inline>

      {selected ? (
        <CandidateProfile
          key={`${selected.id}-${refreshKey}`}
          target={selected}
          onChanged={() => setRefreshKey((k) => k + 1)}
          onTargetChange={setSelected}
        />
      ) : (
        <RecruitmentPipeline onSelect={setSelected} />
      )}
    </Stack>
  );
}
