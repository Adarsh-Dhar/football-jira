import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Select,
  Stack,
  Text,
} from "@forge/react";

import { apiRequest, extractCollection, toQueryString } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const FIXTURES_PATH = "/modules/fixture-matchweek-manager/fixtures";
const SQUADS_PATH = "/modules/fixture-matchweek-manager/matchday-squads";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

/**
 * Formations are declared as rows of slot labels so the pitch can be
 * rendered as horizontal bands (keeper / defence / midfield /
 * attack) without any canvas or custom drawing.
 */
const FORMATIONS = {
  "4-4-2": [
    ["GK"],
    ["RB", "CB", "CB", "LB"],
    ["RM", "CM", "CM", "LM"],
    ["ST", "ST"],
  ],
  "4-3-3": [
    ["GK"],
    ["RB", "CB", "CB", "LB"],
    ["CM", "CM", "CM"],
    ["RW", "ST", "LW"],
  ],
  "3-5-2": [
    ["GK"],
    ["CB", "CB", "CB"],
    ["RWB", "CM", "CM", "CM", "LWB"],
    ["ST", "ST"],
  ],
  "4-2-3-1": [
    ["GK"],
    ["RB", "CB", "CB", "LB"],
    ["CDM", "CDM"],
    ["CAM", "RW", "LW"],
    ["ST"],
  ],
};

function slotKey(rowIndex, colIndex) {
  return `r${rowIndex}c${colIndex}`;
}

/**
 * Formations reuse labels (two STs, two CMs). Each physical slot
 * needs a unique persisted role, so duplicates get a numeric
 * suffix ("ST", "ST2") while the pitch still shows the base label.
 */
function uniqueRoles(rows) {
  const seen = new Map();
  return rows.map((slots) =>
    slots.map((label) => {
      const count = (seen.get(label) ?? 0) + 1;
      seen.set(label, count);
      return { label, role: count === 1 ? label : `${label}${count}` };
    }),
  );
}

/**
 * TeamSelectionBoard is the interactive selection screen: pick a
 * fixture, choose a formation, drag-equivalent assign squad players
 * to pitch slots via dropdowns, see eligibility state (including
 * provisional/unverified players and their unchecked requirements),
 * then approve each selection for the final team sheet.
 */
export default function TeamSelectionBoard({ roles = [] }) {
  const fixtures = useApiList(FIXTURES_PATH, { pageSize: 100 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [fixtureId, setFixtureId] = useState("");
  const [formation, setFormation] = useState("4-4-2");
  const [squads, setSquads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [addPlayerId, setAddPlayerId] = useState("");
  const [busyId, setBusyId] = useState(null);

  const fixtureOptions = useMemo(
    () =>
      fixtures.items
        .filter((f) => ["scheduled", "postponed"].includes(f.status))
        .map((f) => ({
          label: `${safeText(f.opponent, 40)} · ${formatDate(f.kickoffAt)}`,
          value: f.id,
        })),
    [fixtures.items],
  );

  const playerName = useMemo(() => {
    const map = new Map();
    for (const p of players.items) map.set(p.id, p);
    return map;
  }, [players.items]);

  const loadSquads = async (fid) => {
    if (!fid) {
      setSquads([]);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const payload = await apiRequest(
        `${SQUADS_PATH}${toQueryString({ fixtureId: fid, pageSize: 100 })}`,
      );
      setSquads(extractCollection(payload).items);
    } catch (err) {
      setSquads([]);
      setError(normaliseError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSquads(fixtureId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixtureId]);

  // Only "selected" rows occupy pitch slots; bench players stay in
  // the assignment pool and can be moved up by picking a slot.
  const selectedRows = useMemo(
    () => squads.filter((s) => s.status === "selected"),
    [squads],
  );

  const benchRows = useMemo(
    () => squads.filter((s) => s.status === "bench"),
    [squads],
  );

  /** squadRowId -> slot label, derived from persisted `role`. */
  const assignments = useMemo(() => {
    const map = new Map();
    for (const row of selectedRows) {
      if (row.role) map.set(row.id, row.role);
    }
    return map;
  }, [selectedRows]);

  const slotOccupant = useMemo(() => {
    const map = new Map();
    for (const [rowId, slot] of assignments) map.set(slot, rowId);
    return map;
  }, [assignments]);

  const occupantIds = useMemo(
    () => new Set(slotOccupant.values()),
    [slotOccupant],
  );

  const eligiblePool = useMemo(
    () =>
      squads.filter(
        (s) =>
          (s.status === "selected" || s.status === "bench") &&
          s.approvalStatus !== "rejected" &&
          !occupantIds.has(s.id),
      ),
    [squads, occupantIds],
  );

  async function patchSquad(id, fields) {
    setBusyId(id);
    setActionError("");
    try {
      await apiRequest(`${SQUADS_PATH}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: fields,
      });
      await loadSquads(fixtureId);
    } catch (err) {
      setActionError(normaliseError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function assignToSlot(slotLabel, squadRowId) {
    if (!squadRowId) return;
    const row = squads.find((s) => s.id === squadRowId);
    if (!row) return;
    await patchSquad(row.id, {
      role: slotLabel,
      status: "selected",
    });
  }

  /** Move a squad player to the bench (clears them off the pitch). */
  async function moveToBench(squadRowId) {
    await patchSquad(squadRowId, { status: "bench" });
  }

  async function addPlayer() {
    if (!addPlayerId || !fixtureId) return;
    setActionError("");
    try {
      await apiRequest(SQUADS_PATH, {
        method: "POST",
        body: { fixtureId, playerId: addPlayerId, status: "selected" },
      });
      setAddPlayerId("");
      await loadSquads(fixtureId);
    } catch (err) {
      setActionError(normaliseError(err));
    }
  }

  async function decide(id, action) {
    setBusyId(id);
    setActionError("");
    try {
      await apiRequest(`${SQUADS_PATH}/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
        body: {},
      });
      await loadSquads(fixtureId);
    } catch (err) {
      // Backend errors carry the unchecked requirements and
      // blockers - surface them verbatim so the manager sees why.
      setActionError(normaliseError(err));
    } finally {
      setBusyId(null);
    }
  }

  const formationRows = useMemo(
    () => uniqueRoles(FORMATIONS[formation]),
    [formation],
  );

  return (
    <Stack space="space.200">
      <Panel
        title="Team selection"
        subtitle="Build the matchday squad on the pitch, then approve selections for the final team sheet."
      >
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box style={{ flex: 1, minWidth: 240 }}>
            <Field label="Fixture">
              <Select
                options={[{ label: "Select a fixture…", value: "" }, ...fixtureOptions]}
                value={fixtureId}
                onChange={(e) => setFixtureId(e.target.value)}
              />
            </Field>
          </Box>
          <Box style={{ minWidth: 140 }}>
            <Field label="Formation">
              <Select
                options={Object.keys(FORMATIONS).map((f) => ({ label: f, value: f }))}
                value={formation}
                onChange={(e) => setFormation(e.target.value)}
              />
            </Field>
          </Box>
        </Inline>
        <LoadingOrError loading={fixtures.loading} error={fixtures.error} />
      </Panel>

      {actionError ? (
        <SectionMessage appearance="error">{actionError}</SectionMessage>
      ) : null}

      {fixtureId ? (
        <>
          <Panel
            title="Squad pool"
            subtitle={`${selectedRows.length} selected · ${benchRows.length} bench · add players below`}
          >
            <LoadingOrError loading={loading} error={error} />
            <Inline shouldWrap space="space.100" alignBlock="end">
              <Box style={{ flex: 1, minWidth: 200 }}>
                <Select
                  options={[
                    { label: "Add player to squad…", value: "" },
                    ...players.items.map((p) => ({
                      label: `${safeText(p.fullName, 40)}${p.position ? ` · ${p.position}` : ""}`,
                      value: p.id,
                    })),
                  ]}
                  value={addPlayerId}
                  onChange={(e) => setAddPlayerId(e.target.value)}
                />
              </Box>
              <Button
                appearance="primary"
                isDisabled={!addPlayerId}
                onClick={addPlayer}
              >
                Add
              </Button>
            </Inline>

            {selectedRows.length === 0 && !loading ? (
              <Text color="color.text.subtle" size="small">
                No players in the matchday squad yet.
              </Text>
            ) : (
              <Stack space="space.100">
                {squads.map((row) => {
                  const player = playerName.get(row.playerId);
                  const elig = row.eligibility;
                  const provisional = elig?.provisional === true;
                  return (
                    <Box key={row.id} xcss={softPanelStyles}>
                      <Inline
                        spread="space-between"
                        alignBlock="center"
                        shouldWrap
                      >
                        <Stack space="space.050">
                          <Text size="small" weight="semibold">
                            {safeText(player?.fullName, 48)}
                            {player?.squadNumber ? ` (#${player.squadNumber})` : ""}
                          </Text>
                          <Text size="small" color="color.text.subtle">
                            {safeText(player?.position)} · {row.status}
                            {row.role ? ` · ${row.role}` : ""}
                          </Text>
                          {provisional ? (
                            <Text size="small">
                              Provisional — verification incomplete
                              {elig?.unchecked?.length
                                ? `: ${elig.unchecked.join(", ")}`
                                : ""}
                            </Text>
                          ) : null}
                        </Stack>
                        <Inline space="space.100" alignBlock="center">
                          <StatusBadge status={row.approvalStatus} />
                          {row.status === "selected" ? (
                            <Button
                              appearance="subtle"
                              isDisabled={busyId === row.id}
                              onClick={() => moveToBench(row.id)}
                            >
                              Bench
                            </Button>
                          ) : null}
                          {row.approvalStatus === "pending" &&
                          row.status !== "excluded" ? (
                            <>
                              <Button
                                appearance="primary"
                                isDisabled={busyId === row.id}
                                onClick={() => decide(row.id, "approve")}
                              >
                                Approve
                              </Button>
                              <Button
                                appearance="subtle"
                                isDisabled={busyId === row.id}
                                onClick={() => decide(row.id, "reject")}
                              >
                                Reject
                              </Button>
                            </>
                          ) : null}
                        </Inline>
                      </Inline>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Panel>

          <Panel title="Pitch" subtitle={`${formation} · assign squad players to slots`}>
            <Stack space="space.150">
              {formationRows.map((slots, rowIndex) => (
                <Inline
                  key={rowIndex}
                  space="space.150"
                  alignBlock="center"
                  shouldWrap
                >
                  {slots.map((slot, colIndex) => {
                    const key = slotKey(rowIndex, colIndex);
                    const occupantId = slotOccupant.get(slot.role);
                    const occupant = occupantId
                      ? squads.find((s) => s.id === occupantId)
                      : null;
                    return (
                      <Box
                        key={key}
                        xcss={softPanelStyles}
                        style={{ minWidth: 150, textAlign: "center" }}
                      >
                        <Stack space="space.050">
                          <Text size="small" color="color.text.subtle">
                            {slot.label}
                          </Text>
                          <Select
                            options={[
                              { label: "—", value: "" },
                              ...eligiblePool.map((s) => ({
                                label: safeText(
                                  playerName.get(s.playerId)?.fullName,
                                  30,
                                ),
                                value: s.id,
                              })),
                            ]}
                            value={occupantId || ""}
                            onChange={(e) =>
                              assignToSlot(slot.role, e.target.value)
                            }
                          />
                          {occupant ? (
                            <Inline space="space.050" alignBlock="center">
                              <StatusBadge status={occupant.approvalStatus} />
                              {occupant.eligibility?.provisional ? (
                                <StatusBadge status="provisional" />
                              ) : null}
                            </Inline>
                          ) : null}
                        </Stack>
                      </Box>
                    );
                  })}
                </Inline>
              ))}
            </Stack>
            {benchRows.length > 0 ? (
              <Text size="small" color="color.text.subtle">
                Bench: {benchRows
                  .map((s) => safeText(playerName.get(s.playerId)?.fullName, 30))
                  .join(", ")}
              </Text>
            ) : null}
          </Panel>
        </>
      ) : (
        <Box xcss={softPanelStyles}>
          <Text color="color.text.subtle" size="small">
            Select a fixture to load its matchday squad.
          </Text>
        </Box>
      )}
    </Stack>
  );
}
