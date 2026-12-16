import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";
import DevelopmentPlanPanel from "./DevelopmentPlanPanel";
import GuardianConsentPanel from "./GuardianConsentPanel";

const ACAD = "/modules/academy-youth-development";

/**
 * AcademyPlayerDetail is the specialised expanded-row view for an
 * academy player: profile fields, development plans, guardian
 * consents and recent attendance records linked to the player.
 */
export default function AcademyPlayerDetail({ row }) {
  const plans = useApiList(`${ACAD}/development-plans`, { pageSize: 100 });
  const consents = useApiList(`${ACAD}/guardian-consents`, { pageSize: 100 });
  const attendance = useApiList(`${ACAD}/attendance`, { pageSize: 100 });

  const playerPlans = plans.items.filter((p) => p.playerId === row.id);
  const playerConsents = consents.items.filter(
    (c) => c.playerId === row.id || c.player_id === row.id,
  );
  const playerAttendance = attendance.items.filter(
    (a) => a.playerId === row.id || a.player_id === row.id,
  );

  const name =
    row.fullName ||
    [row.firstName, row.lastName].filter(Boolean).join(" ") ||
    row.name ||
    row.id;

  const facts = Object.entries(row)
    .filter(
      ([key, value]) =>
        value !== null &&
        value !== undefined &&
        value !== "" &&
        !["id", "clubId", "createdAt", "updatedAt", "firstName", "lastName"].includes(key),
    )
    .slice(0, 20);

  return (
    <Stack space="space.150">
      <Stack space="space.050">
        {facts.map(([key, value]) => (
          <Text key={key} size="small">
            <Text color="color.text.subtle">
              {key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}:{" "}
            </Text>
            {typeof value === "object" ? safeText(JSON.stringify(value), 120) : safeText(String(value), 120)}
          </Text>
        ))}
      </Stack>

      <Stack space="space.050">
        <Text size="small" weight="semibold">Development plans ({playerPlans.length})</Text>
        {playerPlans.length === 0 ? (
          <Text size="small" color="color.text.subtle">No development plans.</Text>
        ) : (
          playerPlans.map((p) => (
            <Inline key={p.id} space="space.100" alignBlock="center">
              <Text size="small">
                {safeText(p.title || p.name || "", 80)}
                {p.periodEnd ? ` · to ${formatDate(p.periodEnd)}` : ""}
              </Text>
            </Inline>
          ))
        )}
      </Stack>

      <Stack space="space.050">
        <Text size="small" weight="semibold">Guardian consents ({playerConsents.length})</Text>
        {playerConsents.length === 0 ? (
          <Text size="small" color="color.text.subtle">No consents on file.</Text>
        ) : (
          playerConsents.map((c) => (
            <Inline key={c.id} space="space.100" alignBlock="center">
              <Text size="small">
                {safeText(c.consentType || "", 40)} · {safeText(c.status || "", 20)}
                {c.validUntil ? ` · valid to ${formatDate(c.validUntil)}` : ""}
              </Text>
            </Inline>
          ))
        )}
      </Stack>

      <Stack space="space.050">
        <Text size="small" weight="semibold">
          Recent attendance ({playerAttendance.length})
        </Text>
        {playerAttendance.length === 0 ? (
          <Text size="small" color="color.text.subtle">No attendance records.</Text>
        ) : (
          playerAttendance.slice(0, 8).map((a) => (
            <Inline key={a.id} space="space.100" alignBlock="center">
              <Text size="small">
                {a.sessionDate || a.date ? formatDate(a.sessionDate || a.date) : ""}{" "}
                {safeText(a.status || a.attendanceStatus || "", 20)}
              </Text>
            </Inline>
          ))
        )}
      </Stack>
    </Stack>
  );
}
