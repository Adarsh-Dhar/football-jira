import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text, TextArea, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";
import FormationSelector from "./FormationSelector";
import { positionCodes } from "../shared/position-utils";
import PlayerRoleEditor from "./PlayerRoleEditor";
import SetPieceEditor from "./SetPieceEditor";
import TacticalBoard from "./TacticalBoard";
import {
  DEFAULT_FORMATION,
  buildSlots,
  parseFormation,
  slotCoordinates,
} from "./formation-utils";

const BASE = "/modules/tactical-strategy-decision-management";
const PLANS_PATH = `${BASE}/game-plans`;
const LINEUPS_PATH = `${BASE}/lineups`;
const FORMATIONS_PATH = `${BASE}/formations`;
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

/** Derive a position label for a slot from its row in the formation. */
function positionForSlot(slot, rowCount) {
  if (slot.line === "GK") return "GK";
  if (slot.row === 1) return "DEF";
  if (slot.row === rowCount) return "FWD";
  return "MID";
}

/**
 * Coarse grouping of player position codes onto the tactical
 * board's GK/DEF/MID/FWD lines. Mirrors the team-sheet slot rules:
 * a recorded position must map to the slot's line.
 */
const POSITION_GROUPS = {
  GK: "GK",
  RB: "DEF",
  CB: "DEF",
  LB: "DEF",
  RWB: "DEF",
  LWB: "DEF",
  CDM: "MID",
  CM: "MID",
  CAM: "MID",
  RM: "MID",
  LM: "MID",
  RW: "FWD",
  LW: "FWD",
  ST: "FWD",
};

/**
 * Whether a squad player may occupy a pitch slot. The goalkeeper
 * slot requires a recorded GK position; outfield slots accept a
 * player whose position maps to the slot's line group, and players
 * with no recorded position may fill any outfield slot.
 */
function playerFitsSlot(player, slot, rowCount) {
  const group = positionForSlot(slot, rowCount);
  const codes = positionCodes(player?.position);
  if (group === "GK") return codes.includes("GK");
  if (codes.length === 0) return true;
  return codes.some((code) => POSITION_GROUPS[code] === group);
}

/**
 * TacticalWorkspace is the primary Tactical screen: pick a game
 * plan, arrange the starting XI on a formation-derived pitch,
 * manage the bench, set the captain, assign roles and instructions,
 * then save and submit the lineup for approval. The structured
 * payload is validated server-side (11 starters, one goalkeeper,
 * squad membership, matchday eligibility).
 */
export default function TacticalWorkspace({ fixtureId = "" }) {
  const plans = useApiList(PLANS_PATH, { pageSize: 200 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const formations = useApiList(FORMATIONS_PATH, { pageSize: 200 });
  const [gamePlanId, setGamePlanId] = useState("");
  const [lineupId, setLineupId] = useState("");
  const [lineupStatus, setLineupStatus] = useState("");

  const [formation, setFormation] = useState(DEFAULT_FORMATION);
  const [assignments, setAssignments] = useState({}); // slotKey -> playerId
  const [bench, setBench] = useState([]); // [{playerId, role, instructions}]
  const [captainId, setCaptainId] = useState("");
  const [notes, setNotes] = useState("");
  const [roles, setRoles] = useState({}); // playerId -> {role, instructions}
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");

  const [newPlanTitle, setNewPlanTitle] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const lineupsPath = gamePlanId
    ? `${LINEUPS_PATH}?gamePlanId=${encodeURIComponent(gamePlanId)}&pageSize=50`
    : null;
  const lineups = useApiList(lineupsPath, { enabled: Boolean(gamePlanId) });

  // When embedded in the Fixture Centre the caller passes the active
  // fixture: game plans are filtered to that fixture (unlinked plans
  // stay visible) and new plans are created against it.
  const planOptions = useMemo(() => {
    const fid = fixtureId ? String(fixtureId) : "";
    const visible = fid
      ? plans.items.filter((p) => !p.fixtureId || String(p.fixtureId) === fid)
      : plans.items;
    return [
      { label: "New game plan…", value: "" },
      ...visible.map((p) => ({
        label: `${safeText(p.title, 50)} (${p.status})`,
        value: p.id,
      })),
    ];
  }, [plans.items, fixtureId]);

  const playersById = useMemo(() => {
    const map = new Map();
    for (const p of players.items) map.set(p.id, p);
    return map;
  }, [players.items]);

  const slots = useMemo(() => buildSlots(formation), [formation]);
  // Outfield row count feeding positionForSlot's DEF/MID/FWD split;
  // falls back to the default formation exactly like buildSlots.
  const outfieldRowCount = useMemo(
    () =>
      (parseFormation(formation) ?? parseFormation(DEFAULT_FORMATION) ?? [])
        .length,
    [formation],
  );
  const starterIds = useMemo(
    () => Object.values(assignments).filter(Boolean),
    [assignments],
  );
  const usedIds = useMemo(
    () => new Set([...starterIds, ...bench.map((b) => b.playerId)]),
    [starterIds, bench],
  );

  const availablePlayers = useMemo(
    () => players.items.filter((p) => !usedIds.has(p.id)),
    [players.items, usedIds],
  );

  const selectedPlayer = selectedPlayerId
    ? playersById.get(selectedPlayerId)
    : null;

  function resetEditor() {
    setAssignments({});
    setBench([]);
    setCaptainId("");
    setNotes("");
    setRoles({});
    setSelectedPlayerId("");
    setSelectedSlot("");
    setLineupId("");
    setLineupStatus("");
  }

  function loadLineup(lineup) {
    let payload = {};
    try {
      payload =
        typeof lineup.lineup === "string"
          ? JSON.parse(lineup.lineup)
          : lineup.lineup || {};
    } catch {
      payload = {};
    }
    setFormation(payload.formation || DEFAULT_FORMATION);
    const nextAssignments = {};
    const nextRoles = {};
    const nextBench = [];
    const currentSlots = buildSlots(payload.formation || DEFAULT_FORMATION);
    const slotList = [...currentSlots];
    // Legacy/loose payloads may store starters as a count or omit the
    // arrays entirely - only iterate real arrays of player entries.
    const starterList = Array.isArray(payload.starters)
      ? payload.starters
      : [];
    const subList = Array.isArray(payload.substitutes)
      ? payload.substitutes
      : [];
    for (const starter of starterList) {
      if (!starter?.playerId) continue;
      const slot = slotList.find((s) => !nextAssignments[s.key]);
      if (!slot) break;
      nextAssignments[slot.key] = starter.playerId;
      nextRoles[starter.playerId] = {
        role: starter.role || "",
        instructions: starter.instructions || "",
      };
    }
    for (const sub of subList) {
      if (!sub?.playerId) continue;
      nextBench.push({
        playerId: sub.playerId,
        role: sub.role || "",
        instructions: sub.instructions || "",
      });
      nextRoles[sub.playerId] = {
        role: sub.role || "",
        instructions: sub.instructions || "",
      };
    }
    setAssignments(nextAssignments);
    setBench(nextBench);
    setRoles(nextRoles);
    setCaptainId(payload.captainId || "");
    setNotes(payload.notes || "");
    setLineupId(lineup.id);
    setLineupStatus(lineup.status);
    setSelectedPlayerId("");
    setSelectedSlot("");
    if (starterList.length === 0 && subList.length === 0) {
      setNotice(
        "This saved lineup has no team-sheet data - build the XI and save to update it.",
      );
    }
  }

  function handleSlotClick(slotKey) {
    const existing = assignments[slotKey];
    if (existing) {
      setSelectedPlayerId(existing);
      setSelectedSlot(slotKey);
      return;
    }
    if (!selectedPlayerId) {
      setError("Select a player from the squad list first.");
      return;
    }
    if (usedIds.has(selectedPlayerId)) {
      setError("That player is already in the lineup.");
      return;
    }
    const slot = slots.find((s) => s.key === slotKey);
    const player = playersById.get(selectedPlayerId);
    if (slot && player && !playerFitsSlot(player, slot, outfieldRowCount)) {
      setError(
        `${safeText(player.fullName || player.name, 30)}'s position cannot play this slot.`,
      );
      return;
    }
    setAssignments((prev) => ({ ...prev, [slotKey]: selectedPlayerId }));
    setSelectedSlot(slotKey);
    setError("");
  }

  function handleClearSlot(slotKey) {
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
    if (selectedSlot === slotKey) setSelectedSlot("");
  }

  function addToBench(playerId) {
    if (usedIds.has(playerId)) return;
    setBench((prev) => [...prev, { playerId, role: "", instructions: "" }]);
    setSelectedPlayerId(playerId);
  }

  function removeFromBench(index) {
    setBench((prev) => prev.filter((_, i) => i !== index));
  }

  function promoteFromBench(index) {
    const entry = bench[index];
    if (!entry) return;
    const player = playersById.get(entry.playerId);
    const emptySlot = slots.find(
      (s) =>
        !assignments[s.key] &&
        (!player || playerFitsSlot(player, s, outfieldRowCount)),
    );
    if (!emptySlot) {
      setError(
        slots.some((s) => !assignments[s.key])
          ? `${safeText(player?.fullName || player?.name || "Player", 30)}'s position cannot play any open slot.`
          : "No empty starting slot available.",
      );
      return;
    }
    setAssignments((prev) => ({ ...prev, [emptySlot.key]: entry.playerId }));
    setBench((prev) => prev.filter((_, i) => i !== index));
    setSelectedPlayerId(entry.playerId);
  }

  function setRole(playerId, patch) {
    setRoles((prev) => ({
      ...prev,
      [playerId]: { role: "", instructions: "", ...(prev[playerId] || {}), ...patch },
    }));
  }

  function buildPayload() {
    const starters = slots.map((slot) => {
      const playerId = assignments[slot.key];
      if (!playerId) return null;
      const meta = roles[playerId] || {};
      return {
        playerId,
        position: positionForSlot(slot, outfieldRowCount),
        ...slotCoordinates(slot),
        ...(meta.role ? { role: meta.role } : {}),
        ...(meta.instructions ? { instructions: meta.instructions } : {}),
      };
    });
    return {
      gamePlanId,
      formation,
      starters: starters.filter(Boolean),
      substitutes: bench.map((b) => {
        const meta = roles[b.playerId] || {};
        return {
          playerId: b.playerId,
          ...(meta.role ? { role: meta.role } : {}),
          ...(meta.instructions ? { instructions: meta.instructions } : {}),
        };
      }),
      ...(captainId ? { captainId } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };
  }

  async function ensureGamePlan() {
    if (gamePlanId) return gamePlanId;
    const title = newPlanTitle.trim() || `Matchday plan ${formatDate(new Date().toISOString())}`;
    const payload = await apiRequest(PLANS_PATH, {
      method: "POST",
      body: {
        title,
        formation,
        ...(fixtureId ? { fixtureId: String(fixtureId) } : {}),
      },
    });
    const created = payload?.data || payload;
    setGamePlanId(created.id);
    plans.reload();
    return created.id;
  }

  async function save() {
    setBusy("save");
    setError("");
    setNotice("");
    try {
      const planId = await ensureGamePlan();
      const payload = { ...buildPayload(), gamePlanId: planId };
      if (lineupId) {
        await apiRequest(`${LINEUPS_PATH}/${encodeURIComponent(lineupId)}`, {
          method: "PATCH",
          body: { lineup: payload, gamePlanId: planId },
        });
      } else {
        const res = await apiRequest(LINEUPS_PATH, {
          method: "POST",
          body: { gamePlanId: planId, lineup: payload },
        });
        const created = res?.data || res;
        setLineupId(created.id);
        setLineupStatus(created.status || "draft");
      }
      setNotice("Lineup saved.");
      lineups.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  async function transition(action) {
    if (!lineupId) return;
    setBusy(action);
    setError("");
    setNotice("");
    try {
      await apiRequest(
        `${LINEUPS_PATH}/${encodeURIComponent(lineupId)}/${action}`,
        { method: "POST" },
      );
      setLineupStatus(action === "approve" ? "confirmed" : "draft");
      setNotice(action === "approve" ? "Lineup confirmed." : "Lineup returned to draft.");
      lineups.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  const editable = lineupStatus !== "confirmed";
  const starterCount = starterIds.length;

  return (
    <Stack space="space.200">
      <Panel title="Game plan & lineup" subtitle="Build and submit a match lineup.">
        <LoadingOrError
          loading={plans.loading || players.loading || formations.loading}
          error={plans.error || players.error || formations.error}
        />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {notice ? (
          <SectionMessage appearance="success">{notice}</SectionMessage>
        ) : null}

        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "220px" }}>
            <Field label="Game plan">
              <Select
                options={planOptions}
                value={optionValue(planOptions, gamePlanId)}
                onChange={(e) => {
                  setGamePlanId((e?.value ?? ""));
                  resetEditor();
                }}
              />
            </Field>
          </Box>
          {!gamePlanId ? (
            <Box xcss={{ minWidth: "200px" }}>
              <Field label="New plan title">
                <Textfield
                  value={newPlanTitle}
                  placeholder="e.g. vs Rivals - home"
                  onChange={(e) => setNewPlanTitle(e.target.value)}
                />
              </Field>
            </Box>
          ) : null}
        </Inline>

        {gamePlanId ? (
          <Inline shouldWrap space="space.200" alignBlock="end">
            <Box xcss={{ minWidth: "220px" }}>
              <Field label="Existing lineup">
                <Select
                  options={[
                    { label: "Start a new lineup", value: "" },
                    ...lineups.items.map((l) => ({
                      label: `Lineup ${String(l.id).slice(0, 8)} (${l.status})`,
                      value: l.id,
                    })),
                  ]}
                  value={optionValue([
                    { label: "Start a new lineup", value: "" },
                    ...lineups.items.map((l) => ({
                      label: `Lineup ${String(l.id).slice(0, 8)} (${l.status})`,
                      value: l.id,
                    })),
                  ], lineupId)}
                  onChange={(e) => {
                    const found = lineups.items.find(
                      (l) => l.id === (e?.value ?? ""),
                    );
                    if (found) loadLineup(found);
                    else resetEditor();
                  }}
                />
              </Field>
            </Box>
            {lineupId ? <StatusBadge status={lineupStatus} /> : null}
          </Inline>
        ) : null}
      </Panel>

      {gamePlanId || newPlanTitle ? (
        <>
          <Panel title="Formation" subtitle="Pick a shape for the starting XI.">
            <FormationSelector
              value={formation}
              onChange={setFormation}
              savedFormations={formations.items}
            />
          </Panel>

          <Panel
            title={`Starting XI (${starterCount}/11)`}
            subtitle="Select a squad player below, then click a pitch slot."
          >
            <TacticalBoard
              slots={slots}
              assignments={assignments}
              playersById={playersById}
              selectedPlayerId={selectedPlayerId}
              onSelectSlot={handleSlotClick}
              onClearSlot={handleClearSlot}
              disabled={!editable}
            />
            {starterCount !== 11 ? (
              <Text size="small" color="color.text.danger">
                {starterCount < 11
                  ? `${11 - starterCount} more starter(s) needed.`
                  : `${starterCount - 11} too many starters.`}
              </Text>
            ) : null}
          </Panel>

          <Panel title="Squad" subtitle="Click a player to select them for placement.">
            <Inline shouldWrap space="space.100">
              {players.items.map((p) => {
                const inXI = starterIds.includes(p.id);
                const onBench = bench.some((b) => b.playerId === p.id);
                const isSelected = selectedPlayerId === p.id;
                return (
                  <Button
                    key={p.id}
                    appearance={
                      isSelected ? "primary" : inXI || onBench ? "subtle" : "default"
                    }
                    isDisabled={!editable}
                    onClick={() => setSelectedPlayerId(p.id)}
                  >
                    {safeText(p.fullName || p.name, 30)}
                    {p.squadNumber ? ` #${p.squadNumber}` : ""}
                    {inXI ? " (XI)" : onBench ? " (bench)" : ""}
                  </Button>
                );
              })}
            </Inline>
          </Panel>

          <Panel title="Substitutes" subtitle="Players named on the bench.">
            {bench.length === 0 ? (
              <Text size="small" color="color.text.subtle">
                No substitutes yet. Select a squad player and use
                &quot;Add to bench&quot;.
              </Text>
            ) : (
              <Stack space="space.100">
                {bench.map((entry, index) => {
                  const p = playersById.get(entry.playerId);
                  return (
                    <Box key={entry.playerId} xcss={softPanelStyles}>
                      <Inline
                        spread="space-between"
                        alignBlock="center"
                        shouldWrap
                      >
                        <Inline space="space.150" alignBlock="center">
                          <Button
                            appearance="subtle"
                            onClick={() => setSelectedPlayerId(entry.playerId)}
                          >
                            {safeText(p?.fullName || p?.name, 40)}
                          </Button>
                          <Button
                            appearance="subtle"
                            isDisabled={!editable}
                            onClick={() => promoteFromBench(index)}
                          >
                            Move to XI
                          </Button>
                          <Button
                            appearance="subtle"
                            isDisabled={!editable}
                            onClick={() => removeFromBench(index)}
                          >
                            Remove
                          </Button>
                        </Inline>
                        <Text size="small" color="color.text.subtle">
                          {roles[entry.playerId]?.role || "No role set"}
                        </Text>
                      </Inline>
                    </Box>
                  );
                })}
              </Stack>
            )}
            {selectedPlayer && !usedIds.has(selectedPlayer.id) ? (
              <Button
                appearance="subtle"
                isDisabled={!editable}
                onClick={() => addToBench(selectedPlayer.id)}
              >
                Add {safeText(selectedPlayer.fullName, 30)} to bench
              </Button>
            ) : null}
          </Panel>

          <Panel title="Roles & instructions">
            <PlayerRoleEditor
              player={selectedPlayer}
              role={selectedPlayerId ? roles[selectedPlayerId]?.role : ""}
              instructions={
                selectedPlayerId ? roles[selectedPlayerId]?.instructions : ""
              }
              onRoleChange={(v) =>
                selectedPlayerId && setRole(selectedPlayerId, { role: v })
              }
              onInstructionsChange={(v) =>
                selectedPlayerId &&
                setRole(selectedPlayerId, { instructions: v })
              }
              disabled={!editable}
            />
          </Panel>

          <Panel title="Captain & notes">
            <Inline shouldWrap space="space.200" alignBlock="end">
              <Box xcss={{ minWidth: "220px" }}>
                <Field label="Captain">
                  <Select
                    options={[
                      { label: "No captain", value: "" },
                      ...starterIds.map((id) => ({
                        label: safeText(
                          playersById.get(id)?.fullName || id,
                          50,
                        ),
                        value: id,
                      })),
                    ]}
                    value={optionValue([
                      { label: "No captain", value: "" },
                      ...starterIds.map((id) => ({
                        label: safeText(
                          playersById.get(id)?.fullName || id,
                          50,
                        ),
                        value: id,
                      })),
                    ], captainId)}
                    isDisabled={!editable}
                    onChange={(e) => setCaptainId((e?.value ?? ""))}
                  />
                </Field>
              </Box>
            </Inline>
            <Field label="Team notes">
              <TextArea
                value={notes}
                isDisabled={!editable}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
          </Panel>

          <Inline space="space.150">
            <Button
              appearance="primary"
              isDisabled={busy !== "" || !editable}
              onClick={() => void save()}
            >
              {busy === "save" ? "Saving…" : lineupId ? "Update lineup" : "Save lineup"}
            </Button>
            {lineupId && lineupStatus === "draft" ? (
              <Button
                appearance="primary"
                isDisabled={busy !== ""}
                onClick={() => void transition("approve")}
              >
                {busy === "approve" ? "Confirming…" : "Confirm lineup"}
              </Button>
            ) : null}
            {lineupId && lineupStatus === "confirmed" ? (
              <Button
                isDisabled={busy !== ""}
                onClick={() => void transition("reject")}
              >
                {busy === "reject" ? "Returning…" : "Return to draft"}
              </Button>
            ) : null}
          </Inline>
        </>
      ) : null}

      <SetPieceEditor />
    </Stack>
  );
}
