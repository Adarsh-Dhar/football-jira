import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";

const ACAD = "/modules/academy-youth-development";

/**
 * DevelopmentPlanPanel is the specialised expanded-row view for an
 * academy development plan: period, linked player and the plan's
 * objectives where the record carries them.
 */
export default function DevelopmentPlanPanel({ row }) {
  const plans = useApiList(`${ACAD}/development-plans`, { pageSize: 100 });
  const siblings = plans.items.filter(
    (p) => p.playerId === row.playerId && p.id !== row.id,
  );

  const objectives = Array.isArray(row.objectives)
    ? row.objectives
    : Array.isArray(row.goals)
      ? row.goals
      : [];

  return (
    <Stack space="space.150">
      <Stack space="space.050">
        {Object.entries(row)
          .filter(
            ([key, value]) =>
              value !== null &&
              value !== undefined &&
              value !== "" &&
              !["id", "clubId", "createdAt", "updatedAt", "objectives", "goals"].includes(key),
          )
          .slice(0, 15)
          .map(([key, value]) => (
            <Text key={key} size="small">
              <Text color="color.text.subtle">
                {key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}:{" "}
              </Text>
              {typeof value === "object" ? safeText(JSON.stringify(value), 120) : safeText(String(value), 120)}
            </Text>
          ))}
      </Stack>
      {objectives.length ? (
        <Stack space="space.050">
          <Text size="small" weight="semibold">Objectives</Text>
          {objectives.map((objective, index) => (
            <Inline key={index} space="space.100" alignBlock="center">
              <Text size="small">
                {safeText(
                  typeof objective === "object"
                    ? objective.title || objective.description || JSON.stringify(objective)
                    : String(objective),
                  160,
                )}
              </Text>
            </Inline>
          ))}
        </Stack>
      ) : null}
      {siblings.length ? (
        <Stack space="space.050">
          <Text size="small" weight="semibold">
            Other plans for this player ({siblings.length})
          </Text>
          {siblings.slice(0, 5).map((p) => (
            <Text key={p.id} size="small" color="color.text.subtle">
              {safeText(p.title || p.name || "", 80)}
              {p.periodEnd ? ` · to ${formatDate(p.periodEnd)}` : ""}
            </Text>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}
