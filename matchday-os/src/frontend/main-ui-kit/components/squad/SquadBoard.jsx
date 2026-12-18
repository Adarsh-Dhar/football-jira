import React, { useMemo, useState } from "react";
import { Box, Button, Inline, Pressable, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {LoadingOrError, Panel, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const PLAYERS_PATH = "/modules/squad-player-coordination/players";
const AVAILABILITY_PATH = "/modules/squad-player-coordination/availability";
const MEMBERSHIPS_PATH = "/modules/squad-player-coordination/memberships";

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
  const memberships = useApiList(
    `${MEMBERSHIPS_PATH}?status=active`,
    { pageSize: 200 },
  );
  const [search, setSearch] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [saving, setSaving] = useState(false);

  // Latest active membership per player. A player can belong to
  // several squads; the depth chart is not squad-scoped, so the
  // first active membership supplies the manager-defined depth rank.
  const membershipByPlayer = useMemo(() => {
    const map = new Map();
    for (const m of memberships.items) {
      const pid = m.playerId || m.player_id;
      if (!pid || map.has(pid)) continue;
      map.set(pid, {
        id: m.id,
        squadId: m.squadId || m.squad_id,
        depthOrder: Number(m.depthOrder ?? m.depth_order ?? 0) || 0,
      });
    }
    return map;
  }, [memberships.items]);

  // Manager-defined depth rank. depthOrder 0 means "unordered", so
  // unordered players sort after explicitly ranked ones.
  function depthRank(player) {
    const order = membershipByPlayer.get(player.id)?.depthOrder ?? 0;
    return order > 0 ? order : Number.MAX_SAFE_INTEGER;
  }

  // Persist a new ordering for one position group: every member
  // with a membership gets depthOrder = position in the group.
  async function persistGroupOrder(orderedPlayers) {
    setSaving(true);
    try {
      const updates = orderedPlayers
        .map((p, index) => ({ p, m: membershipByPlayer.get(p.id), index }))
        .filter(({ m }) => m?.id);
      await Promise.all(
        updates
          .filter(({ m, index }) => m.depthOrder !== index + 1)
          .map(({ m, index }) =>
            apiRequest(`${MEMBERSHIPS_PATH}/${m.id}`, {
              method: "PATCH",
              body: { depthOrder: index + 1 },
            }),
          ),
      );
      memberships.reload();
    } finally {
      setSaving(false);
    }
  }

  // Move a player one step up/down inside their rendered group and
  // persist the resulting depth order for the whole group.
  function movePlayer(groupKey, playerId, direction) {
    const list = groups.byGroup.get(groupKey) || [];
    const index = list.findIndex((p) => p.id === playerId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    const reordered = [...list];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    persistGroupOrder(reordered);
  }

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

  // Team-level availability alerts: the squad's injury/restriction
  // queue lives here now that Medical is no longer a sibling view.
  // Names are truncated; click through to Player 360 for detail.
  const alerts = useMemo(() => {
    const unavailable = [];
    const restricted = [];
    let unchecked = 0;
    for (const p of players.items) {
      const status = availabilityByPlayer.get(p.id)?.status || "unknown";
      if (status === "unavailable") unavailable.push(p);
      else if (status === "restricted") restricted.push(p);
      else if (status === "unknown") unchecked += 1;
    }
    return { unavailable, restricted, unchecked };
  }, [players.items, availabilityByPlayer]);

  const groups = useMemo(() => {
    const byGroup = new Map();
    for (const p of filtered) {
      const key = groupFor(p);
      if (!byGroup.has(key)) byGroup.set(key, []);
      byGroup.get(key).push(p);
    }
    // Depth order: the manager-defined membership depthOrder ranks
    // players first (lower = closer to first choice), then the
    // canonical position rank, squad number and name as fallback -
    // so the chart reads as a real depth chart rather than a
    // squad-number sort across mixed positions.
    for (const list of byGroup.values()) {
      list.sort(
        (a, b) =>
          depthRank(a) - depthRank(b) ||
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
  }, [filtered, membershipByPlayer]);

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
          <Box xcss={{ flexGrow: 1, minWidth: "220px" }}>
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
            value={optionValue([
              { label: "All availability", value: "all" },
              { label: "Available", value: "available" },
              { label: "Restricted", value: "restricted" },
              { label: "Unavailable", value: "unavailable" },
              { label: "Unknown (unchecked)", value: "unknown" },
            ], availabilityFilter)}
            onChange={(e) => setAvailabilityFilter((e?.value ?? ""))}
          />
        </Inline>
        <LoadingOrError loading={players.loading} error={players.error} />
        {alerts.unavailable.length || alerts.restricted.length ? (
          <SectionMessage appearance="warning">
            Squad alerts — unavailable:{" "}
            {alerts.unavailable.slice(0, 4).map((p) => safeText(p.fullName, 24)).join(", ")}
            {alerts.unavailable.length > 4 ? ` +${alerts.unavailable.length - 4} more` : ""}
            {alerts.restricted.length
              ? ` · restricted: ${alerts.restricted.slice(0, 4).map((p) => safeText(p.fullName, 24)).join(", ")}${alerts.restricted.length > 4 ? ` +${alerts.restricted.length - 4} more` : ""}`
              : ""}
            {alerts.unchecked ? ` · ${alerts.unchecked} not yet checked` : ""}
          </SectionMessage>
        ) : null}
      </Panel>

      {orderedGroups.map((group) => {
        const list = groups.byGroup.get(group.key) || [];
        if (list.length === 0) return null;
        return (
          <Panel key={group.key} title={group.label} subtitle={`${list.length} player(s)`}>
            <Inline shouldWrap space="space.150" alignBlock="start">
              {list.map((player, index) => {
                const signal = availabilityByPlayer.get(player.id);
                const depth = groups.depthByPlayer.get(player.id) ?? 0;
                const membership = membershipByPlayer.get(player.id);
                const canMove = Boolean(membership?.id) && !saving;
                return (
                  <Box
                    key={player.id}
                    xcss={{ ...softPanelStyles, minWidth: "180px" }}
                  >
                    <Stack space="space.050">
                      <Pressable onClick={() => onOpenPlayer?.(player.id)}>
                        <Stack space="space.050">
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
                      </Pressable>
                      {canMove ? (
                        <Inline space="space.050" alignBlock="center">
                          <Button
                            appearance="subtle"
                            isDisabled={index === 0}
                            onClick={() => movePlayer(group.key, player.id, -1)}
                          >
                            Move up
                          </Button>
                          <Button
                            appearance="subtle"
                            isDisabled={index === list.length - 1}
                            onClick={() => movePlayer(group.key, player.id, 1)}
                          >
                            Move down
                          </Button>
                        </Inline>
                      ) : null}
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
