import React, { useMemo, useState } from "react";
import {
  Box,
  Inline,
  Select,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { toQueryString } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  LoadingOrError,
  Panel,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const PLAYERS_PATH = "/modules/squad-player-coordination/players";
const AVAILABILITY_PATH = "/modules/squad-player-coordination/availability";

/** Position groups for the depth chart, in display order. */
const POSITION_GROUPS = [
  { key: "GK", label: "Goalkeepers", match: (p) => /goal|gk|keeper/i.test(p?.position || "") },
  { key: "DEF", label: "Defenders", match: (p) => /def|full.?back|centre|center|wing.?back/i.test(p?.position || "") },
  { key: "MID", label: "Midfielders", match: (p) => /mid/i.test(p?.position || "") },
  { key: "FWD", label: "Forwards", match: (p) => /striker|forward|fwd|wing|attacker/i.test(p?.position || "") },
];

/**
 * Canonical position order for the depth chart. This is THE place
 * to configure positional depth ordering: a player's depth rank is
 * computed within their canonical position (first-choice CB is
 * depth 1, second-choice CB is depth 2, and so on), and positions
 * inside a group are laid out in this order. Specific patterns are
 * listed before generic ones so "centre back" resolves to CB
 * rather than a generic defender.
 */
const POSITION_ORDER = [
  { key: "GK", match: /goal|gk|keeper/i },
  { key: "RB", match: /\brb\b|right back|right-back/i },
  { key: "RWB", match: /\brwb\b|right wing.?back/i },
  { key: "CB", match: /\bcb\b|centre.?back|center.?back|central defender/i },
  { key: "LB", match: /\blb\b|left back|left-back/i },
  { key: "LWB", match: /\blwb\b|left wing.?back/i },
  { key: "CDM", match: /\bcdm\b|defensive mid|holding mid|anchor/i },
  { key: "CM", match: /\bcm\b|centre.?mid|center.?mid|central mid/i },
  { key: "CAM", match: /\bcam\b|attacking mid|number ten|\b10\b/i },
  { key: "RM", match: /\brm\b|right mid/i },
  { key: "LM", match: /\blm\b|left mid/i },
  { key: "RW", match: /\brw\b|right wing/i },
  { key: "LW", match: /\blw\b|left wing/i },
  { key: "WG", match: /\bwg\b|winger/i },
  { key: "ST", match: /\bst\b|striker|centre.?forward|center.?forward|target man/i },
  { key: "CF", match: /\bcf\b|second striker|supporting forward/i },
];

function groupFor(player) {
  return POSITION_GROUPS.find((g) => g.match(player))?.key || "OTH";
}

/** Canonical position key used for depth ranking, or null. */
function canonicalPosition(player) {
  const position = player?.position || "";
  return POSITION_ORDER.find((p) => p.match.test(position))?.key ?? null;
}

function positionRank(player) {
  const key = canonicalPosition(player);
  if (!key) return POSITION_ORDER.length;
  return POSITION_ORDER.findIndex((p) => p.key === key);
}

/**
 * SquadBoard is the visual squad-management screen: a positional
 * depth chart with availability filtering. Players with no
 * availability record show as "unknown" - they are NOT presented
 * as available until an eligibility check confirms it. Clicking a
 * player opens their Player 360 profile via onOpenPlayer.
 */
export default function SquadBoard({ onOpenPlayer }) {
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const availability = useApiList(AVAILABILITY_PATH, { pageSize: 200 });
  const [search, setSearch] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");

  // Latest availability signal per player.
  const availabilityByPlayer = useMemo(() => {
    const map = new Map();
    for (const row of availability.items) {
      const pid = row.playerId || row.player_id;
      if (!pid) continue;
      const when = String(row.effectiveFrom || row.createdAt || "");
      const prev = map.get(pid);
      if (!prev || when > prev.when) {
        map.set(pid, {
          when,
          status: row.availabilityStatus || row.status || "unknown",
        });
      }
    }
    return map;
  }, [availability.items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return players.items.filter((p) => {
      if (term && !safeText(p.fullName, 200).toLowerCase().includes(term)) {
        return false;
      }
      if (availabilityFilter !== "all") {
        // No record means UNKNOWN, never "available" - a player
        // without an availability signal has not been checked.
        const signal = availabilityByPlayer.get(p.id)?.status || "unknown";
        if (signal !== availabilityFilter) return false;
      }
      return true;
    });
  }, [players.items, search, availabilityFilter, availabilityByPlayer]);

  const groups = useMemo(() => {
    const byGroup = new Map();
    for (const p of filtered) {
      const key = groupFor(p);
      if (!byGroup.has(key)) byGroup.set(key, []);
      byGroup.get(key).push(p);
    }
    // Positional depth order: canonical position rank first, then
    // squad number, then name - so the chart reads as a real depth
    // chart (first-choice CB, second-choice CB, ...) rather than a
    // squad-number sort across mixed positions.
    for (const list of byGroup.values()) {
      list.sort(
        (a, b) =>
          positionRank(a) - positionRank(b) ||
          String(a.squadNumber ?? 999).localeCompare(String(b.squadNumber ?? 999), undefined, { numeric: true }) ||
          safeText(a.fullName).localeCompare(safeText(b.fullName)),
      );
    }
    // Depth is per canonical position: the first player at a
    // position is depth 1, the next is depth 2, etc.
    const depthByPlayer = new Map();
    const seenPerPosition = new Map();
    for (const list of byGroup.values()) {
      for (const p of list) {
        const pos = canonicalPosition(p) ?? `raw:${safeText(p.position, 40).toUpperCase()}`;
        const depth = (seenPerPosition.get(pos) ?? 0) + 1;
        seenPerPosition.set(pos, depth);
        depthByPlayer.set(p.id, depth);
      }
    }
    return { byGroup, depthByPlayer };
  }, [filtered]);

  const orderedGroups = [
    ...POSITION_GROUPS.map((g) => ({ key: g.key, label: g.label })),
    ...(groups.byGroup.has("OTH")
      ? [{ key: "OTH", label: "Other" }]
      : []),
  ];

  return (
    <Stack space="space.200">
      <Panel
        title="Squad depth chart"
        subtitle="Players grouped by position with per-position depth order. 'Unknown' means no availability check has run - those players are not confirmed available. Click a player for their full profile."
      >
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box style={{ flex: 1, minWidth: 220 }}>
            <Textfield
              placeholder="Search players…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Box>
          <Select
            options={[
              { label: "All availability", value: "all" },
              { label: "Available", value: "available" },
              { label: "Restricted", value: "restricted" },
              { label: "Unavailable", value: "unavailable" },
              { label: "Unknown (unchecked)", value: "unknown" },
            ]}
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
          />
        </Inline>
        <LoadingOrError loading={players.loading} error={players.error} />
      </Panel>

      {orderedGroups.map((group) => {
        const list = groups.byGroup.get(group.key) || [];
        if (list.length === 0) return null;
        return (
          <Panel key={group.key} title={group.label} subtitle={`${list.length} player(s)`}>
            <Inline shouldWrap space="space.150" alignBlock="start">
              {list.map((player) => {
                const signal = availabilityByPlayer.get(player.id);
                const depth = groups.depthByPlayer.get(player.id) ?? 0;
                return (
                  <Box
                    key={player.id}
                    xcss={softPanelStyles}
                    style={{ minWidth: 180, cursor: "pointer" }}
                  >
                    <Stack
                      space="space.050"
                      onClick={() => onOpenPlayer?.(player.id)}
                    >
                      <Inline space="space.100" alignBlock="center">
                        <Text weight="semibold">
                          {player.squadNumber ? `#${player.squadNumber} ` : ""}
                          {safeText(player.fullName, 32)}
                        </Text>
                      </Inline>
                      <Text size="small" color="color.text.subtle">
                        {safeText(player.position) || group.label} · depth {depth}
                      </Text>
                      <Inline space="space.100" alignBlock="center">
                        {signal ? (
                          <StatusBadge status={signal.status} />
                        ) : (
                          <StatusBadge status="unknown" />
                        )}
                        <StatusBadge status={player.status} />
                      </Inline>
                    </Stack>
                  </Box>
                );
              })}
            </Inline>
          </Panel>
        );
      })}

      {filtered.length === 0 && !players.loading ? (
        <Box xcss={softPanelStyles}>
          <Text color="color.text.subtle" size="small">
            No players match the current filters.
          </Text>
        </Box>
      ) : null}
    </Stack>
  );
}
