import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";

const HR = "/modules/staff-management-human-resources";

function monthKey(value) {
  if (!value) return "Undated";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Undated";
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

/**
 * LeaveCalendar groups approved and pending leave requests by month
 * so staff absence is visible at a glance. Requests are loaded from
 * the HR leave-requests endpoint and bucketed client-side.
 */
export default function LeaveCalendar() {
  const { items, loading, error } = useApiList(`${HR}/leave-requests`, {
    pageSize: 200,
  });

  const byMonth = {};
  for (const leave of items) {
    const key = monthKey(leave.startsOn || leave.createdAt);
    (byMonth[key] = byMonth[key] || []).push(leave);
  }
  const months = Object.keys(byMonth).sort();

  return (
    <Stack space="space.150">
      <Text size="small" weight="semibold">Leave calendar</Text>
      {error ? (
        <Text size="small" color="color.text.danger">{error}</Text>
      ) : loading ? (
        <Text size="small" color="color.text.subtle">Loading leave…</Text>
      ) : months.length === 0 ? (
        <Text size="small" color="color.text.subtle">No leave requests.</Text>
      ) : (
        months.map((month) => (
          <Stack key={month} space="space.050">
            <Text size="small" weight="semibold">{month}</Text>
            {byMonth[month].map((leave) => (
              <Inline key={leave.id} space="space.100" alignBlock="center">
                <Text size="small">
                  {formatDate(leave.startsOn)} → {formatDate(leave.endsOn)} ·{" "}
                  {safeText(leave.staffId || "", 12)} ·{" "}
                  {safeText(leave.status || "", 20)}
                </Text>
              </Inline>
            ))}
          </Stack>
        ))
      )}
    </Stack>
  );
}
