import React, { useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text } from "@forge/react";

import { apiRequest, extractCollection, toQueryString } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";
import { positionCodes } from "../shared/position-utils";

const FIXTURES_PATH = "/modules/fixture-matchweek-manager/fixtures";
const SQUADS_PATH = "/modules/fixture-matchweek-manager/matchday-squads";
const TEAM_SHEET_PATH = `${SQUADS_PATH}/team-sheet`;
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

/**
 * Explicit matchday classifications returned by the backend.
 * Reserves are OUTSIDE the matchday squad; only starters and
 * substitutes are submitted with the team sheet.
 */
const CLASSIFICATIONS = ["starter", "substitute", "reserve", "excluded"];

/**
 * The persisted classification wins; rows written before the
 * classification column existed fall back to the legacy
 * status + role derivation the backend applies.
 */
function classificationOf(row) {
  if (row?.classification && CLASSIFICATIONS.includes(row.classification)) {
    return row.classification;
  }
  if (row?.status === "excluded") return "excluded";
  if (row?.status === "bench") return "reserve";
  return row?.role ? "starter" : "substitute";
}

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

/**
 * Player `position` codes allowed in each pitch slot label. Player
 * positions are stored as free-text codes ("GK", "CB", "CM", ...),
 * so matching is done on the normalised upper-case value. Players
 * with no recorded position may fill any outfield slot but never
 * the goalkeeper slot.
 */
const SLOT_POSITIONS = {
  GK: ["GK"],
  RB: ["RB"],
  CB: ["CB"],
  LB: ["LB"],
  RWB: ["RB", "RW"],
  LWB: ["LB", "LW"],
  CDM: ["CDM", "CM"],
  CM: ["CM", "CDM", "CAM"],
  CAM: ["CAM", "CM"],
  RM: ["RW", "LW", "RB", "LB"],
  LM: ["RW", "LW", "RB", "LB"],
  RW: ["RW", "LW"],
  LW: ["RW", "LW"],
  ST: ["ST", "CAM"],
};

function fitsSlot(player, slotLabel) {
  const allowed = SLOT_POSITIONS[slotLabel];
  if (!allowed) return true;
  const codes = positionCodes(player?.position);
  if (codes.length === 0) return slotLabel !== "GK";
  return codes.some((code) => allowed.includes(code));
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
export default function TeamSelectionBoard({ roles = [], fixtureId: controlledFixtureId, onFixtureChange }) {
  const fixtures = useApiList(FIXTURES_PATH, { pageSize: 100 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  // Fixture Centre owns the selection when it embeds this board;
  // standalone use keeps the internal picker state.
  const [internalFixtureId, setInternalFixtureId] = useState("");
  const fixtureId = controlledFixtureId ?? internalFixtureId;
  const setFixtureId = (value) => {
    if (onFixtureChange) onFixtureChange(value);
    else setInternalFixtureId(value);
  };
  const autoSelected = useRef(false);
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

  // Team selection is match preparation: surface upcoming fixtures
  // first (soonest kickoff first) and sink past kickoffs that were
  // never marked played to the bottom of the list.
  const fixtureOptions = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const kickoffDay = (f) => String(f.kickoffAt ?? "").slice(0, 10);
    const decorate = fixtures.items
      .filter((f) => ["scheduled", "postponed"].includes(f.status))
      .map((f) => ({
        fixture: f,
        label: `${safeText(f.opponent, 40)} · ${formatDate(f.kickoffAt)}`,
        value: f.id,
      }));
    const upcoming = decorate
      .filter((o) => kickoffDay(o.fixture) >= today)
      .sort((a, b) =>
        String(a.fixture.kickoffAt).localeCompare(String(b.fixture.kickoffAt)),
      );
    const past = decorate
      .filter((o) => kickoffDay(o.fixture) < today)
      .sort((a, b) =>
        String(b.fixture.kickoffAt).localeCompare(String(a.fixture.kickoffAt)),
      );
    return [...upcoming, ...past].map(({ label, value }) => ({ label, value }));
  }, [fixtures.items]);

  // Default to the soonest upcoming fixture once the list loads.
  useEffect(() => {
    if (autoSelected.current || fixtureId || !fixtureOptions.length) return;
    autoSelected.current = true;
    setFixtureId(fixtureOptions[0].value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixtureOptions]);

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
      const payload = await apiRequest(TEAM_SHEET_PATH, {
        method: "PUT",
        body: {
          fixtureId,
          formation: nextFormation,
          // starterCount is deliberately NOT sent: the server
          // derives it from its own formation catalogue and
          // rejects client-supplied counts.
        },
      });
      setTeamSheet(payload?.data ?? null);
    } catch (err) {
      setActionError(normaliseError(err));
    } finally {
      setSheetSaving(false);
    }
  };

  const handleFormationChange = (option) => {
    const next = option?.value ?? "";
    setFormation(next);
    void saveFormation(next);
  };

  // Squad rows grouped by their explicit matchday classification.
  // Only starters occupy pitch slots; substitutes are the official
  // bench; reserves stay outside the submitted matchday squad.
  const starterRows = useMemo(
    () => squads.filter((s) => classificationOf(s) === "starter"),
    [squads],
  );

  const substituteRows = useMemo(
    () => squads.filter((s) => classificationOf(s) === "substitute"),
    [squads],
  );

  const reserveRows = useMemo(
    () => squads.filter((s) => classificationOf(s) === "reserve"),
    [squads],
  );

  const excludedRows = useMemo(
    () => squads.filter((s) => classificationOf(s) === "excluded"),
    [squads],
  );

  /** Starters + substitutes = the official matchday squad. */
  const matchdayRows = useMemo(
    () => [...starterRows, ...substituteRows],
    [starterRows, substituteRows],
  );

  /** squadRowId -> slot role, derived from persisted `role`. */
  const assignments = useMemo(() => {
    const map = new Map();
    for (const row of starterRows) {
      if (row.role) map.set(row.id, row.role);
    }
    return map;
  }, [starterRows]);

  const slotOccupant = useMemo(() => {
    const map = new Map();
    for (const [rowId, slot] of assignments) map.set(slot, rowId);
    return map;
  }, [assignments]);

  /**
   * Every squad row that may hold a pitch slot - INCLUDING current
   * occupants, so each dropdown can display its selected value.
   * Reserves are assignable (they are promoted to starter); only
   * excluded and rejected rows are kept out of the picker. Each
   * row stores a single role, so a player can only ever occupy
   * one slot at a time.
   */
  const assignableRows = useMemo(
    () =>
      squads.filter(
        (s) =>
          classificationOf(s) !== "excluded" &&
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
   * Assign a squad row to a pitch slot through the backend's
   * atomic slot endpoint: one transaction locks the team sheet,
   * checks eligibility, vacates the previous occupant and places
   * the player - the client can no longer race a clear-then-assign
   * pair of requests.
   */
  async function assignToSlot(slotRole, squadRowId) {
    if (!squadRowId || sheetLocked) return;
    setBusyId(squadRowId);
    setActionError("");
    try {
      await apiRequest(
        `${TEAM_SHEET_PATH}/slots/${encodeURIComponent(slotRole)}`,
        {
          method: "PUT",
          body: { fixtureId, squadRowId },
        },
      );
      await loadSquads(fixtureId);
    } catch (err) {
      setActionError(normaliseError(err));
    } finally {
      setBusyId(null);
    }
  }

  /** Clear a pitch slot: the occupant drops to the substitute pool. */
  async function clearSlot(slotRole) {
    if (sheetLocked) return;
    setActionError("");
    try {
      await apiRequest(
        `${TEAM_SHEET_PATH}/slots/${encodeURIComponent(slotRole)}`,
        {
          method: "PUT",
          body: { fixtureId, squadRowId: null },
        },
      );
      await loadSquads(fixtureId);
    } catch (err) {
      setActionError(normaliseError(err));
    }
  }

  /** Move a matchday player to reserves (outside the squad). */
  async function moveToReserve(squadRowId) {
    await patchSquad(squadRowId, { classification: "reserve" });
  }

  /** Re-include a reserve or excluded player as a substitute. */
  async function moveToSquad(squadRowId) {
    await patchSquad(squadRowId, { classification: "substitute" });
  }

  async function addPlayer() {
    if (!addPlayerId || !fixtureId || sheetLocked) return;
    setActionError("");
    try {
      await apiRequest(SQUADS_PATH, {
        method: "POST",
        body: {
          fixtureId,
          playerId: addPlayerId,
          classification: "substitute",
        },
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
    const matchdayCount = matchdayRows.length;
    if (matchdayCount === 0) {
      issues.push("No players selected for the matchday squad.");
    }
    const provisional = matchdayRows.filter(
      (r) => r.eligibility?.provisional === true,
    ).length;
    if (provisional > 0) {
      issues.push(
        `${provisional} player(s) have incomplete eligibility verification and cannot be approved.`,
      );
    }
    return issues;
  }, [teamSheet, filledSlots, slotCount, matchdayRows]);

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
          <Box xcss={{ flexGrow: 1, minWidth: "240px" }}>
            <Field label="Fixture">
              <Select
                options={[{ label: "Select a fixture…", value: "" }, ...fixtureOptions]}
                value={optionValue([{ label: "Select a fixture…", value: "" }, ...fixtureOptions], fixtureId)}
                onChange={(e) => setFixtureId((e?.value ?? ""))}
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "140px" }}>
            <Field label="Formation">
              <Select
                options={Object.keys(FORMATIONS).map((f) => ({ label: f, value: f }))}
                value={optionValue(Object.keys(FORMATIONS).map((f) => ({ label: f, value: f })), formation)}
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
            subtitle={`${starterRows.length} starters · ${substituteRows.length} substitutes · ${reserveRows.length} reserves · ${excludedRows.length} excluded`}
          >
            <LoadingOrError loading={loading} error={error} />
            <Inline shouldWrap space="space.100" alignBlock="end">
              <Box xcss={{ flexGrow: 1, minWidth: "200px" }}>
                <Select
                  options={[
                    { label: "Add player to squad…", value: "" },
                    ...players.items.map((p) => ({
                      label: `${safeText(p.fullName, 40)}${p.position ? ` · ${p.position}` : ""}`,
                      value: p.id,
                    })),
                  ]}
                  value={optionValue([
                    { label: "Add player to squad…", value: "" },
                    ...players.items.map((p) => ({
                      label: `${safeText(p.fullName, 40)}${p.position ? ` · ${p.position}` : ""}`,
                      value: p.id,
                    })),
                  ], addPlayerId)}
                  isDisabled={sheetLocked}
                  onChange={(e) => setAddPlayerId((e?.value ?? ""))}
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

            {matchdayRows.length === 0 && reserveRows.length === 0 && excludedRows.length === 0 && !loading ? (
              <Text color="color.text.subtle" size="small">
                No players in the matchday squad yet.
              </Text>
            ) : (
              <Stack space="space.100">
                {squads.map((row) => {
                  const player = playerName.get(row.playerId);
                  const elig = row.eligibility;
                  const provisional = elig?.provisional === true;
                  // The stored eligibility snapshot tells us up front
                  // whether approval can succeed; the backend re-checks
                  // live on approve, so a missing snapshot stays enabled.
                  const canApprove = elig?.canFinalize !== false;
                  const classification = classificationOf(row);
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
                            {safeText(player?.position)} · {classification}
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
                          {elig?.canFinalize === false ? (
                            <Text size="small" color="color.text.subtle">
                              Cannot be approved
                              {elig?.blockerMessages?.length
                                ? ` — ${elig.blockerMessages.join("; ")}`
                                : ""}
                            </Text>
                          ) : null}
                        </Stack>
                        <Inline space="space.100" alignBlock="center">
                          <StatusBadge status={row.approvalStatus} />
                          {!sheetLocked &&
                          (classification === "starter" ||
                            classification === "substitute") ? (
                            <Button
                              appearance="subtle"
                              isDisabled={busyId === row.id}
                              onClick={() => moveToReserve(row.id)}
                            >
                              Reserve
                            </Button>
                          ) : null}
                          {!sheetLocked &&
                          (classification === "reserve" ||
                            classification === "excluded") ? (
                            <Button
                              appearance="subtle"
                              isDisabled={busyId === row.id}
                              onClick={() => moveToSquad(row.id)}
                            >
                              {classification === "excluded"
                                ? "Include"
                                : "To squad"}
                            </Button>
                          ) : null}
                          {row.approvalStatus === "pending" &&
                          classification !== "excluded" &&
                          !sheetLocked ? (
                            <>
                              <Button
                                appearance="primary"
                                isDisabled={busyId === row.id || !canApprove}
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

          <Panel title="Pitch" subtitle={`${formation} · only approved players can be assigned to slots`}>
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
                    // Only APPROVED players whose position fits the
                    // slot are offered; pending selections must be
                    // approved in the squad pool first. The current
                    // occupant stays listed even when a saved sheet
                    // predates these rules.
                    const optionRows = assignableRows.filter(
                      (s) =>
                        s.approvalStatus === "approved" &&
                        fitsSlot(playerName.get(s.playerId), slot.label),
                    );
                    const slotOptions =
                      occupant && !optionRows.some((s) => s.id === occupant.id)
                        ? [occupant, ...optionRows]
                        : optionRows;
                    const optionList = [
                      { label: "—", value: "" },
                      ...slotOptions.map((s) => ({
                        label: safeText(
                          playerName.get(s.playerId)?.fullName,
                          30,
                        ),
                        value: s.id,
                      })),
                    ];
                    return (
                      <Box
                        key={key}
                        xcss={{ ...softPanelStyles, minWidth: "150px", textAlign: "center" }}
                      >
                        <Stack space="space.050">
                          <Text size="small" color="color.text.subtle">
                            {slot.label}
                          </Text>
                          <Select
                            options={optionList}
                            value={optionValue(optionList, occupantId || "")}
                            isDisabled={sheetLocked}
                            onChange={(e) => {
                              const value = (e?.value ?? "");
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
                          {occupant &&
                          !fitsSlot(
                            playerName.get(occupant.playerId),
                            slot.label,
                          ) ? (
                            <Text size="small" color="color.text.danger">
                              Position cannot play this slot
                            </Text>
                          ) : null}
                        </Stack>
                      </Box>
                    );
                  })}
                </Inline>
              ))}
            </Stack>
            {substituteRows.length > 0 ? (
              <Text size="small" color="color.text.subtle">
                Substitutes: {substituteRows
                  .map((s) => safeText(playerName.get(s.playerId)?.fullName, 30))
                  .join(", ")}
              </Text>
            ) : null}
            {reserveRows.length > 0 ? (
              <Text size="small" color="color.text.subtle">
                Reserves (not in matchday squad): {reserveRows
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
                    {matchdayRows.length} matchday player(s) ·{" "}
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
