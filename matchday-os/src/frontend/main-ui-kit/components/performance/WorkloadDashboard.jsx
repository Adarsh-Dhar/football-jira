import React, { useMemo, useState } from "react";
import { Box, Button, Calendar, Inline, SectionMessage, Select, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const METRICS_PATH = "/modules/player-performance-sports-science/gps-imports/metrics";
const LOADS_PATH =
  "/modules/player-performance-sports-science/training-loads";
const ALERTS_PATH =
  "/modules/player-performance-sports-science/workload-alerts";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

const RECENT_LIMIT = 500;

function buildQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const qs = search.toString();
  return qs ? `${qs}` : "";
}

/**
 * WorkloadDashboard aggregates the real metric observations stored by
 * GPS imports for the selected player and date window, alongside
 * recorded training loads and open workload alerts. Only imported
 * data is shown - no synthetic measurements are generated.
 */
export default function WorkloadDashboard() {
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const loads = useApiList(LOADS_PATH, { pageSize: 200 });
  const alerts = useApiList(ALERTS_PATH, { pageSize: 100 });
  const [playerId, setPlayerId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // The calendar picks a date window with two clicks: first click
  // sets the start, second click sets the end (dates before the
  // start swap so the range always reads from <= to).
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const rangeDates = useMemo(() => {
    if (!from || !to) return [];
    const out = [];
    const cursor = new Date(`${from}T00:00:00Z`);
    const end = new Date(`${to}T00:00:00Z`);
    while (cursor <= end && out.length < 400) {
      out.push(cursor.toISOString().slice(0, 10));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return out;
  }, [from, to]);
  const focusDate = to || from || todayIso;
  const [focusYear, focusMonth] = focusDate.split("-").map(Number);

  function pickDate(iso) {
    if (!iso) return;
    if (!from || to) {
      setFrom(iso);
      setTo("");
      return;
    }
    if (iso < from) {
      setTo(from);
      setFrom(iso);
    } else {
      setTo(iso);
    }
  }

  const playerOptions = useMemo(
    () => [
      { label: "All players", value: "" },
      ...players.items.map((p) => ({
        label: safeText(p.fullName, 60),
        value: p.id,
      })),
    ],
    [players.items],
  );

  // Server-side filter on player/date, then aggregate metric totals
  // client-side for the selected window.
  const metricsPath = `${METRICS_PATH}?${buildQuery({
    playerId,
    from,
    to,
  })}`;
  const metricsQuery = useApiList(metricsPath, { pageSize: RECENT_LIMIT });

  const aggregates = useMemo(() => {
    const totals = new Map(); // metricKey -> { sum, count, max, latest }
    for (const o of metricsQuery.items) {
      const key = o.metricKey || "unknown";
      const entry = totals.get(key) || {
        sum: 0,
        count: 0,
        max: null,
        unit: o.metricUnit || "",
      };
      entry.sum += Number(o.metricValue) || 0;
      entry.count += 1;
      const value = Number(o.metricValue) || 0;
      if (entry.max === null || value > entry.max) entry.max = value;
      totals.set(key, entry);
    }
    return [...totals.entries()].sort((a, b) => b[1].count - a[1].count);
  }, [metricsQuery.items]);

  const playerNameById = useMemo(() => {
    const map = new Map();
    for (const p of players.items) map.set(p.id, p.fullName);
    return map;
  }, [players.items]);

  const relevantLoads = useMemo(
    () =>
      loads.items
        .filter((l) => !playerId || l.playerId === playerId)
        .slice()
        .sort((a, b) => String(b.loadDate).localeCompare(String(a.loadDate))),
    [loads.items, playerId],
  );

  const openAlerts = useMemo(
    () =>
      alerts.items.filter((a) => {
        const status = String(a.status || "open").toLowerCase();
        return status !== "resolved" && status !== "closed";
      }),
    [alerts.items],
  );

  return (
    <Stack space="space.200">
      <Panel
        title="Workload dashboard"
        subtitle="Aggregates real GPS-imported measurements. No synthetic data is generated."
      >
        <LoadingOrError
          loading={
            players.loading ||
            metricsQuery.loading ||
            loads.loading ||
            alerts.loading
          }
          error={players.error || metricsQuery.error || loads.error || alerts.error}
        />
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "180px" }}>
            <Field label="Player">
              <Select
                options={playerOptions}
                value={optionValue(playerOptions, playerId)}
                onChange={(e) => setPlayerId((e?.value ?? ""))}
              />
            </Field>
          </Box>
          {from || to ? (
            <Box xcss={{ alignSelf: "flex-end" }}>
              <Button
                appearance="subtle"
                onClick={() => {
                  setFrom("");
                  setTo("");
                }}
              >
                Clear dates
              </Button>
            </Box>
          ) : null}
        </Inline>

        <Box xcss={{ maxWidth: "300px" }}>
          <Field label="Date range — click a start date, then an end date">
            <Calendar
              selected={[from, to].filter(Boolean)}
              previouslySelected={rangeDates}
              onSelect={(e) => pickDate(e?.iso)}
              today={todayIso}
              defaultYear={focusYear}
              defaultMonth={focusMonth}
              weekStartDay={1}
            />
          </Field>
          <Text size="small" color="color.text.subtle">
            {from
              ? `From ${formatDate(from)}${to ? ` to ${formatDate(to)}` : " — pick an end date"}`
              : "No date filter — showing all recorded measurements."}
          </Text>
        </Box>

        {metricsQuery.items.length === 0 && !metricsQuery.loading ? (
          <Text color="color.text.subtle" size="small">
            No GPS measurements recorded for this selection. Run a GPS
            import to populate the dashboard.
          </Text>
        ) : (
          <Stack space="space.150">
            {aggregates.map(([key, agg]) => (
              <Box key={key} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small" weight="semibold">
                    {safeText(key, 60)}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    total {Math.round(agg.sum * 100) / 100}
                    {agg.unit ? ` ${agg.unit}` : ""} · {agg.count} obs · max{" "}
                    {Math.round((agg.max ?? 0) * 100) / 100}
                    {agg.unit ? ` ${agg.unit}` : ""}
                  </Text>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      <Panel
        title="Recent observations"
        subtitle={`${metricsQuery.items.length} measurement(s) in the selected window.`}
      >
        {metricsQuery.items.length === 0 ? (
          <Text color="color.text.subtle" size="small">
            Nothing recorded yet.
          </Text>
        ) : (
          <Stack space="space.100">
            {metricsQuery.items.slice(0, 50).map((o) => (
              <Box key={o.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small">
                    {safeText(o.metricKey, 60)} ={" "}
                    {o.metricValue}
                    {o.metricUnit ? ` ${o.metricUnit}` : ""}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    {safeText(
                      playerNameById.get(o.playerId) || o.playerId,
                      40,
                    )}{" "}
                    · {formatDate(o.sessionDate)}
                  </Text>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      <Panel title="Training loads" subtitle="Recorded player training loads.">
        <LoadingOrError loading={loads.loading} error={loads.error} />
        {relevantLoads.length === 0 && !loads.loading ? (
          <Text color="color.text.subtle" size="small">
            No training loads recorded.
          </Text>
        ) : (
          <Stack space="space.100">
            {relevantLoads.slice(0, 30).map((l) => (
              <Box key={l.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small">
                    {safeText(playerNameById.get(l.playerId) || l.playerId, 60)}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    {l.loadValue ?? "—"} {l.loadUnit || ""} ·{" "}
                    {formatDate(l.loadDate)}
                  </Text>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      <Panel title="Workload alerts" subtitle="Open and historical workload alerts.">
        <LoadingOrError loading={alerts.loading} error={alerts.error} />
        {openAlerts.length === 0 && !alerts.loading ? (
          <Text color="color.text.subtle" size="small">
            No open workload alerts.
          </Text>
        ) : (
          <Stack space="space.100">
            {openAlerts.slice(0, 30).map((a) => (
              <Box key={a.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small">
                    {safeText(playerNameById.get(a.playerId) || a.playerId, 60)}
                  </Text>
                  <Inline space="space.150" alignBlock="center">
                    <StatusBadge status={a.status} />
                    <Text size="small" color="color.text.subtle">
                      {safeText(a.alertType, 40)} · {formatDate(a.raisedAt)}
                    </Text>
                  </Inline>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>
    </Stack>
  );
}
