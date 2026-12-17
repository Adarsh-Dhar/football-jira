import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { Panel, capitalize, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const RISK = "/modules/security-safety-risk-management";

const LEVELS = ["low", "medium", "high", "critical"];

/** Map free-text likelihood/impact onto a 1-5 scale for scoring. */
function score(value) {
  if (value === undefined || value === null || value === "") return 0;
  const raw = String(value).trim().toLowerCase();
  if (/^\d/.test(raw)) {
    const n = Number(raw);
    if (!Number.isNaN(n)) return Math.min(5, Math.max(1, n));
  }
  const idx = LEVELS.findIndex((l) => raw.includes(l));
  if (idx >= 0) return idx + 1;
  if (/severe|very high/.test(raw)) return 5;
  return 1;
}

function bucket(rating) {
  if (rating >= 15) return "critical";
  if (rating >= 9) return "high";
  if (rating >= 4) return "medium";
  return "low";
}

/**
 * RiskRegisterBoard is the risk heatmap view: every open risk scored
 * likelihood × impact, bucketed into critical/high/medium/low, with
 * mitigation owner and deadline surfaced. Mitigation fields are
 * editable through the queue's edit form.
 */
export default function RiskRegisterBoard() {
  const risks = useApiList(`${RISK}/risks`, { pageSize: 200 });
  const scored = risks.items
    .filter((r) => r.status !== "closed" && r.status !== "mitigated")
    .map((r) => {
      const likelihood = score(r.likelihood);
      const impact = score(r.impact);
      return { ...r, likelihood, impact, rating: likelihood * impact, band: bucket(likelihood * impact) };
    })
    .sort((a, b) => b.rating - a.rating);

  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const r of scored) counts[r.band] += 1;

  return (
    <Panel title="Risk heatmap" subtitle="Open risks scored likelihood × impact.">
      <Stack space="space.200">
        <Inline shouldWrap space="space.200">
          {LEVELS.map((band) => (
            <Stack key={band} space="space.050">
              <Text size="small" color="color.text.subtle">
                {capitalize(band)}
              </Text>
              <Text weight="semibold" color={band === "critical" ? "color.text.danger" : undefined}>
                {counts[band]}
              </Text>
            </Stack>
          ))}
        </Inline>
        {scored.slice(0, 8).map((risk) => (
          <Inline key={risk.id} space="space.200" alignBlock="center">
            <Box xcss={{ minWidth: "220px" }}><Stack space="space.025">
              <Text size="small">{safeText(risk.title, 80)}</Text>
              <Text size="small" color="color.text.subtle">
                L{risk.likelihood} × I{risk.impact} = {risk.rating}
                {risk.ownerName || risk.ownerId ? ` · owner ${safeText(risk.ownerName || risk.ownerId, 40)}` : ""}
                {risk.dueOn || risk.mitigationDueOn
                  ? ` · due ${safeText(risk.dueOn || risk.mitigationDueOn, 20)}`
                  : ""}
              </Text>
            </Stack></Box>
            <StatusBadge status={risk.band} />
          </Inline>
        ))}
        {scored.length === 0 ? (
          <Text size="small" color="color.text.subtle">No open risks on the register.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
