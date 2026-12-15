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
const TEAM_SHEET_PATH = `${SQUADS_PATH}/team-sheet`;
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

function formationSlotCount(rows) {
  return rows.reduce((total, slots) => total + slots.length, 0);
}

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
 * fixture, choose a formation (persisted on the fixture's team
 * sheet), assign squad players to pitch slots via dropdowns, see
 * eligibility state (including provisional/unverified players and
 * their unchecked requirements), then approve each selection or
 * finalise the whole team sheet, which validates the formation,
 * squad size and eligibility before locking the squad.
 */
export default function TeamSelectionBoard({ roles = [] }) {
  const fixtures = useApiList(FIXTURES_PATH, { pageSize: 100 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [fixtureId, setFixtureId] = useState("");
  const [formation, setFormation] = useState("4-4-2");
  const [teamSheet, setTeamSheet] = useState(null);
  const [sheetSaving, setSheetSaving] = useState(false);
  const [finalising, setFinalising] = useState(false);
  const [squads, setSquads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [addPlayerId, setAddPlayerId] = useState("");
  const [busyId, setBusyId] = useState(null);

  const sheetLocked = teamSheet?.status === "locked";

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
        `${SQUADS_PATH}${toQueryString({ fixtureId: fid })}`,
      );
      setSquads(extractCollection(payload).items);
    } catch (err) {
      setSquads([]);
      setError(normaliseError(err));
    } finally {
      setLoading(false);
    }
  };

  const loadTeamSheet = async (fid) => {
    if (!fid) {
      setTeamSheet(null);
      return;
    }
    try {
      const payload = await apiRequest(
        `${TEAM_SHEET_PATH}${toQueryString({ fixtureId: fid })}`,
      );
      const sheet = payload?.data ?? null;
      setTeamSheet(sheet);
      // Restore the persisted formation when the sheet exists.
      if (sheet?.formation && FORMATIONS[sheet.formation]) {
        setFormation(sheet.formation);
      }
    } catch {
      // A missing sheet is normal before the first save; other
      // failures leave teamSheet null and editing continues.
      setTeamSheet(null);
    }
  };

  useEffect(() => {
    void loadSquads(fixtureId);
    void loadTeamSheet(fixtureId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixtureId]);

  /** Persist the formation choice on the fixture's team sheet. */
  const saveFormation = async (nextFormation) => {
    if (!fixtureId || sheetLocked) return;
    setSheetSaving(true);
    setActionError("");
    try {
      const rows = FORMATIONS[nextFormation];
      const payload = await apiRequest(TEAM_SHEET_PATH, {
        method: "PUT",
        body: {
          fixtureId,
          formation: nextFormation,
          starterCount: rows ? formationSlotCount(rows) : undefined,
        },
      });
      setTeamSheet(payload?.data ?? null);
    } catch (err) {
      setActionError(normaliseError(err));
    } finally {
      setSheetSaving(false);
    }
  };

  const handleFormationChange = (e) => {
    const next = e.target.value;
    setFormation(next);
    void saveFormation(next);
  };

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

  /** squadRowId -> slot role, derived from persisted `role`. */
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

  /**
   * Every squad row that may hold a pitch slot - INCLUDING current
   * occupants, so each dropdown can display its selected value.
   * Each row stores a single role, so a player can only ever occupy
   * one slot at a time.
   */
  const assignableRows = useMemo(
    () =>
      squads.filter(
        (s) =>
          (s.status === "selected" || s.status === "bench") &&
          s.approvalStatus !== "rejected",
      ),
    [squads],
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

  /**
   * Assign a squad row to a pitch slot. If the slot is occupied the
   * previous holder is moved to the substitute pool (role cleared)
   * FIRST, so two players can never share one slot; if the incoming
   * player already held another slot that slot frees automatically
   * because each row persists a single role.
   */
  async function assignToSlot(slotRole, squadRowId) {
    if (!squadRowId || sheetLocked) return;
    const occupantId = slotOccupant.get(slotRole);
    if (occupantId && occupantId !== squadRowId) {
      await patchSquad(occupantId, { role: "" });
    }
    const row = squads.find((s) => s.id === squadRowId);
    if (!row) return;
    await patchSquad(row.id, {
      role: slotRole,
      status: "selected",
    });
  }

  /** Clear a pitch slot: the occupant drops to the substitute pool. */
  async function clearSlot(slotRole) {
    if (sheetLocked) return;
    const occupantId = slotOccupant.get(slotRole);
    if (!occupantId) return;
    await patchSquad(occupantId, { role: "" });
  }

  /** Move a squad player to the bench (clears them off the pitch). */
  async function moveToBench(squadRowId) {
    await patchSquad(squadRowId, { status: "bench", role: "" });
  }

  async function addPlayer() {
    if (!addPlayerId || !fixtureId || sheetLocked) return;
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
  const slotCount = useMemo(
    () => formationSlotCount(FORMATIONS[formation]),
    [formation],
  );
  const filledSlots = slotOccupant.size;

  /** Client-side pre-check before asking the backend to finalise. */
  const validationIssues = useMemo(() => {
    const issues = [];
    if (!teamSheet?.formation) {
      issues.push("Save a formation first.");
    } else if (filledSlots !== slotCount) {
      issues.push(
        `Formation incomplete: ${filledSlots} of ${slotCount} slots filled.`,
      );
    }
    const matchdayCount = selectedRows.length;
    if (matchdayCount === 0) {
      issues.push("No players selected for the matchday squad.");
    }
    const provisional = selectedRows.filter(
      (r) => r.eligibility?.provisional === true,
    ).length;
    if (provisional > 0) {
      issues.push(
        `${provisional} player(s) have incomplete eligibility verification and cannot be approved.`,
      );
    }
    return issues;
  }, [teamSheet, filledSlots, slotCount, selectedRows]);

  /**
   * Final team-sheet approval: the backend validates the formation,
   * squad size and re-checks eligibility for every matchday player,
   * approves all pending selections and locks the sheet.
   */
  async function finaliseTeamSheet() {
    if (!fixtureId || finalising) return;
    setFinalising(true);
    setActionError("");
    setActionNotice("");
    try {
      const payload = await apiRequest(`${TEAM_SHEET_PATH}/finalize`, {
        method: "POST",
        body: { fixtureId },
      });
      const result = payload?.data;
      setActionNotice(
        `Team sheet locked: ${result?.approved ?? 0} player(s) approved across a ${result?.squadSize ?? 0}-player matchday squad.`,
      );
      await loadTeamSheet(fixtureId);
      await loadSquads(fixtureId);
    } catch (err) {
      setActionError(normaliseError(err));
    } finally {
      setFinalising(false);
    }
  }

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
                isDisabled={sheetLocked || sheetSaving}
                onChange={handleFormationChange}
              />
            </Field>
          </Box>
        </Inline>
        {sheetSaving ? (
          <Text size="small" color="color.text.subtle">
            Saving formation…
          </Text>
        ) : null}
        {teamSheet ? (
          <Inline space="space.200" alignBlock="center">
            <StatusBadge status={teamSheet.status} />
            <Text size="small" color="color.text.subtle">
              {teamSheet.formation
                ? `Formation ${teamSheet.formation} · ${filledSlots}/${slotCount} slots filled`
                : "No formation saved yet"}
            </Text>
          </Inline>
        ) : null}
        <LoadingOrError loading={fixtures.loading} error={fixtures.error} />
      </Panel>

      {actionError ? (
        <SectionMessage appearance="error">{actionError}</SectionMessage>
      ) : null}
      {actionNotice ? (
        <SectionMessage appearance="success">{actionNotice}</SectionMessage>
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
                  isDisabled={sheetLocked}
                  onChange={(e) => setAddPlayerId(e.target.value)}
                />
              </Box>
              <Button
                appearance="primary"
                isDisabled={!addPlayerId || sheetLocked}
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
                          {row.status === "selected" && !sheetLocked ? (
                            <Button
                              appearance="subtle"
                              isDisabled={busyId === row.id}
                              onClick={() => moveToBench(row.id)}
                            >
                              Bench
                            </Button>
                          ) : null}
                          {row.approvalStatus === "pending" &&
                          row.status !== "excluded" &&
                          !sheetLocked ? (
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
                              ...assignableRows.map((s) => ({
                                label: safeText(
                                  playerName.get(s.playerId)?.fullName,
                                  30,
                                ),
                                value: s.id,
                              })),
                            ]}
                            value={occupantId || ""}
                            isDisabled={sheetLocked}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (value) {
                                void assignToSlot(slot.role, value);
                              } else {
                                void clearSlot(slot.role);
                              }
                            }}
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

          <Panel
            title="Final team sheet"
            subtitle="Validates the complete formation and substitute list, approves every selection and locks the squad."
          >
            {sheetLocked ? (
              <SectionMessage appearance="success">
                This team sheet is locked. The matchday squad can no longer
                be changed for this fixture.
              </SectionMessage>
            ) : (
              <Stack space="space.150">
                {validationIssues.length > 0 ? (
                  <SectionMessage appearance="warning">
                    {validationIssues.join(" ")}
                  </SectionMessage>
                ) : null}
                <Inline space="space.200" alignBlock="center">
                  <Button
                    appearance="primary"
                    isDisabled={
                      finalising ||
                      !teamSheet?.formation ||
                      filledSlots !== slotCount ||
                      validationIssues.length > 0
                    }
                    onClick={finaliseTeamSheet}
                  >
                    {finalising ? "Finalising…" : "Approve & lock team sheet"}
                  </Button>
                  <Text size="small" color="color.text.subtle">
                    {selectedRows.length} matchday player(s) ·{" "}
                    {filledSlots}/{slotCount} slots filled
                  </Text>
                </Inline>
              </Stack>
            )}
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
