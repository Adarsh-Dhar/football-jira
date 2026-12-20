import React, { useMemo } from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { canPerform } from "../../workflows/permissions";
import {
  LoadingOrError,
  Panel,
  formatDate,
  safeText,
  softPanelStyles,
} from "../shared/ui";
import { apiRequest } from "../../api";
import { useApiResource } from "./player-panels-hooks";

const BASE = "/modules/recruitment-scouting-talent-identification";
const GPS = "/modules/player-performance-sports-science/gps-imports";

const METRIC_LABELS = {
  total_distance: "Total distance",
  high_speed_running_distance: "High-speed running",
  sprint_distance: "Sprint distance",
  max_speed: "Max speed",
  avg_speed: "Avg speed",
  accelerations: "Accelerations",
  decelerations: "Decelerations",
  player_load: "Player load",
  session_duration: "Session duration",
};

function metricLabel(key) {
  return METRIC_LABELS[key] ?? key.replace(/_/g, " ");
}

/**
 * PlayerPerformancePanel shows GPS / sports-science measurements
 * imported for a recruit target (or its linked squad player). GPS
 * session measurements are deliberately separate from provider
 * match statistics: they come from wearables/imports, not from
 * match data providers. When the caller lacks the GPS read grant
 * the panel renders nothing; the backend enforces the same rule.
 */
export default function PlayerPerformancePanel({ target, roles = [] }) {
  const canReadGps = canPerform(`${GPS.replace(/^\/modules\//, "")}`, "read", roles);
  const stats = useApiResource(
    target?.id ? `${BASE}/targets/${encodeURIComponent(target.id)}/statistics` : null,
    { enabled: canReadGps },
  );
  const metrics = useApiResource(
    target?.id && canReadGps
      ? `${GPS}/metrics?targetId=${encodeURIComponent(target.id)}&pageSize=100`
      : null,
    { enabled: canReadGps },
  );

  if (!canReadGps) return null;

  const payload = stats.data?.data ?? stats.data;
  const gps = payload?.gpsPerformance;
  const metricRows = useMemo(() => {
    const collection = metrics.data;
    const items = Array.isArray(collection)
      ? collection
      : collection?.data ?? collection?.items ?? [];
    return Array.isArray(items) ? items : [];
  }, [metrics.data]);

  const summaryMetrics = gps?.metrics ?? [];

  return (
    <Panel
      title="Physical performance"
      subtitle="GPS and sports-science measurements imported for this player. Separate from provider match statistics."
    >
      <LoadingOrError
        loading={stats.loading || metrics.loading}
        error={stats.error || metrics.error}
      />
      {!stats.loading && !metrics.loading && summaryMetrics.length === 0 && metricRows.length === 0 ? (
        <Text size="small" color="color.text.subtle">
          {gps?.note ??
            "No GPS measurements imported for this player yet. Import GPS data from the Performance workspace to populate this section."}
        </Text>
      ) : null}

      {summaryMetrics.length ? (
        <Stack space="space.100">
          <Text size="small" weight="semibold">
            Latest measurements{gps?.subject === "squad_player" ? " (linked squad player)" : ""}
          </Text>
          <Inline shouldWrap space="space.150">
            {summaryMetrics.map((m) => (
              <Box key={`${m.metricKey}-${m.metricUnit ?? ""}`} xcss={{ minWidth: "130px" }}>
                <Text size="small" color="color.text.subtle">
                  {metricLabel(m.metricKey)}
                  {m.metricUnit ? ` (${m.metricUnit})` : ""}
                </Text>
                <Text size="small" weight="semibold">
                  {m.latestValue}
                </Text>
                <Text size="small" color="color.text.subtle">
                  {m.latestSessionDate ? formatDate(m.latestSessionDate) : ""}
                  {m.sessionCount > 1 ? ` · ${m.sessionCount} sessions` : ""}
                </Text>
              </Box>
            ))}
          </Inline>
        </Stack>
      ) : null}

      {metricRows.length ? (
        <Stack space="space.050">
          <Text size="small" weight="semibold">
            Measurement history
          </Text>
          {metricRows.slice(0, 15).map((m) => (
            <Box key={m.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small">
                  {safeText(metricLabel(m.metricKey), 60)}
                  {m.metricUnit ? ` · ${m.metricUnit}` : ""}
                </Text>
                <Text size="small" color="color.text.subtle">
                  {m.metricValue}
                  {m.sessionDate ? ` · ${formatDate(m.sessionDate)}` : ""}
                  {m.source ? ` · ${safeText(m.source, 30)}` : ""}
                </Text>
              </Inline>
            </Box>
          ))}
          {metricRows.length > 15 ? (
            <Text size="small" color="color.text.subtle">
              Showing the 15 most recent of {metricRows.length} measurements.
            </Text>
          ) : null}
        </Stack>
      ) : null}
    </Panel>
  );
}
