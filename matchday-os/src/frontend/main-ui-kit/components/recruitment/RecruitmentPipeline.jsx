import React, { useMemo } from "react";
import {
  Box,
  Button,
  Inline,
  Stack,
  Text,
} from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import {
  LoadingOrError,
  Panel,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

export const TARGETS_PATH =
  "/modules/recruitment-scouting-talent-identification/targets";

const STAGES = [
  { id: "discovered", label: "Discovered" },
  { id: "monitoring", label: "Monitoring" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "signed", label: "Signed" },
  { id: "rejected", label: "Rejected" },
];

/**
 * RecruitmentPipeline presents recruit targets as a stage board.
 * The five persisted target statuses are the pipeline columns;
 * downstream activity (scouting reports, trials, due diligence,
 * approvals) is detailed in the candidate profile. Clicking a card
 * opens that candidate.
 */
export default function RecruitmentPipeline({ onSelect }) {
  const targets = useApiList(TARGETS_PATH, { pageSize: 500 });

  const byStage = useMemo(() => {
    const map = new Map(STAGES.map((s) => [s.id, []]));
    for (const t of targets.items) {
      const list = map.get(t.status) ?? map.get("discovered");
      list.push(t);
    }
    return map;
  }, [targets.items]);

  return (
    <Panel
      title="Recruitment pipeline"
      subtitle="Targets grouped by pipeline stage. Select a candidate to open their profile."
    >
      <LoadingOrError loading={targets.loading} error={targets.error} />
      {targets.items.length === 0 && !targets.loading ? (
        <Text color="color.text.subtle" size="small">
          No recruitment targets yet. Create one from the records tab
          or via the scouting resources.
        </Text>
      ) : (
        <Inline shouldWrap space="space.150" alignBlock="start">
          {STAGES.map((stage) => (
            <Box
              key={stage.id}
              style={{ minWidth: 200, flex: "1 1 200px" }}
            >
              <Stack space="space.100">
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small" weight="semibold">
                    {stage.label}
                  </Text>
                  <StatusBadge status={stage.id} />
                </Inline>
                {(byStage.get(stage.id) || []).map((t) => (
                  <Box key={t.id} xcss={softPanelStyles}>
                    <Stack space="space.050">
                      <Button
                        appearance="subtle"
                        onClick={() => onSelect(t)}
                      >
                        {safeText(t.title, 50)}
                      </Button>
                      <Text size="small" color="color.text.subtle">
                        {[safeText(t.position, 30), safeText(t.currentClub, 30)]
                          .filter((v) => v !== "—")
                          .join(" · ") || "No details"}
                      </Text>
                      {t.squadPlayerId ? (
                        <Text size="small" color="color.text.subtle">
                          Linked to squad player
                        </Text>
                      ) : null}
                    </Stack>
                  </Box>
                ))}
                {(byStage.get(stage.id) || []).length === 0 ? (
                  <Text size="small" color="color.text.subtle">
                    None
                  </Text>
                ) : null}
              </Stack>
            </Box>
          ))}
        </Inline>
      )}
    </Panel>
  );
}
