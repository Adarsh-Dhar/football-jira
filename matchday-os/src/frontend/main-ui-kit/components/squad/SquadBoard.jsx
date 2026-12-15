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

function groupFor(player) {
  return POSITION_GROUPS.find((g) => g.match(player))?.key || "OTH";
}

/**
 * SquadBoard is the visual squad-management screen: a positional
 * depth chart with availability filtering. Clicking a player opens
 * their Player 360 profile via onOpenPlayer.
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
        const signal = availabilityByPlayer.get(p.id)?.status || "available";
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
    // Depth order: squad number ascending, then name.
    for (const list of byGroup.values()) {
      list.sort((a, b) =>
        String(a.squadNumber ?? 999).localeCompare(String(b.squadNumber ?? 999), undefined, { numeric: true }) ||
        safeText(a.fullName).localeCompare(safeText(b.fullName)),
      );
    }
    return byGroup;
  }, [filtered]);

  return (
    <Stack space="space.200">
      <Panel
        title="Squad depth chart"
        subtitle="Players grouped by position. Depth order follows squad number; click a player for their full profile."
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
            ]}
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
          />
        </Inline>
        <LoadingOrError loading={players.loading} error={players.error} />
      </Panel>

      {POSITION_GROUPS.map((group) => {
        const list = groups.get(group.key) || [];
        if (list.length === 0) return null;
        return (
          <Panel key={group.key} title={group.label} subtitle={`${list.length} player(s)`}>
            <Inline shouldWrap space="space.150" alignBlock="start">
              {list.map((player, depth) => {
                const signal = availabilityByPlayer.get(player.id);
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
                        {safeText(player.position) || group.label} · depth {depth + 1}
                      </Text>
                      <Inline space="space.100" alignBlock="center">
                        {signal ? (
                          <StatusBadge status={signal.status} />
                        ) : (
                          <Text size="small" color="color.text.subtle">no signal</Text>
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
