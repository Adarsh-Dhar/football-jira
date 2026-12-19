import React, { useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Inline, Select, Stack, Text, Textfield } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import FormRenderer from "../shared/FormRenderer";
import PermissionGate from "../shared/PermissionGate";
import {
  LoadingOrError,
  Panel,
  optionValue,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";
import { canPerform } from "../../workflows/permissions";
import { distinctValues, filterPlayers, hasActiveFilters, targetName } from "./player-utils";

export const TARGETS_PATH =
  "/modules/recruitment-scouting-talent-identification/targets";
// Permission key for creating players (recruit targets).
export const TARGETS_RESOURCE_KEY =
  "recruitment-scouting-talent-identification/targets";
export const ADD_PLAYER_FORM = "scouting-target-create";
const RECRUIT = "/modules/recruitment-scouting-talent-identification";

// The manager-facing pipeline order. Trial, due-diligence and
// approval are DERIVED from linked recruitment records; the persisted
// target status only knows discovered/monitoring/shortlisted/signed/
// rejected. Rejected stays visible as the terminal negative outcome.
const PIPELINE_STAGES = [
  { id: "discovered", label: "Discovered" },
  { id: "monitoring", label: "Monitoring" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "trial", label: "Trial" },
  { id: "due_diligence", label: "Due diligence" },
  { id: "approval", label: "Approval" },
  { id: "signed", label: "Signed" },
  { id: "rejected", label: "Rejected" },
];

const FILTERS = [
  { id: "all", label: "All stages" },
  ...PIPELINE_STAGES,
];

const PENDING = ["pending", "submitted", "requested", "draft", "proposed", "awaiting_approval", "open"];

/**
 * Derive the furthest pipeline stage a target has reached from its
 * linked records. Signed/rejected targets keep their terminal status;
 * otherwise a pending approval wins, then due diligence, then a trial.
 */
export function derivedStage(target, linked = {}) {
  if (target?.status === "signed" || target?.status === "rejected") {
    return target.status;
  }
  if (linked.pendingApproval) return "approval";
  if (linked.dueDiligence) return "due_diligence";
  if (linked.trial) return "trial";
  return target?.status || "discovered";
}

/**
 * RecruitmentPipeline is the SCOUT DESK Players workspace. It presents
 * recruit targets (players) as a stage board with
 * a stage filter. Cards are grouped by their EFFECTIVE stage: linked
 * trials, due-diligence records and pending approvals move a target
 * into those columns even though the persisted status only stores the
 * five base outcomes. Clicking a card opens that candidate's profile.
 */
export default function RecruitmentPipeline({ onSelect, focusTargetId, roles = [] }) {
  const targets = useApiList(TARGETS_PATH, { pageSize: 500 });
  // Trials, due diligence and approvals are only fetched when the
  // caller's roles hold the matching read grant - scouts and the
  // recruitment director would otherwise collect guaranteed 403s,
  // and the derived pipeline stages simply stay empty for them.
  const canReadTrials = canPerform(`${RECRUIT}/trials`, "read", roles);
  const canReadDueDiligence = canPerform(`${RECRUIT}/due-diligence`, "read", roles);
  const canReadApprovals = canPerform(`${RECRUIT}/approvals`, "read", roles);
  const trials = useApiList(`${RECRUIT}/trials`, { pageSize: 200, enabled: canReadTrials });
  const dueDiligence = useApiList(`${RECRUIT}/due-diligence`, { pageSize: 200, enabled: canReadDueDiligence });
  const approvals = useApiList(`${RECRUIT}/approvals`, { pageSize: 200, enabled: canReadApprovals });
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState("");
  const [club, setClub] = useState("");
  const [adding, setAdding] = useState(false);
  const didFocus = useRef(false);

  // Deep-link support: once the target list loads, open the requested
  // candidate's profile exactly once.
  useEffect(() => {
    if (didFocus.current || !focusTargetId || !targets.items.length) return;
    const match = targets.items.find((t) => String(t.id) === String(focusTargetId));
    if (match) {
      didFocus.current = true;
      onSelect?.(match);
    }
  }, [focusTargetId, targets.items, onSelect]);

  // targetId -> linked-record flags, built once per data change.
  const linkedByTarget = useMemo(() => {
    const map = new Map();
    const flag = (targetId, key) => {
      if (!targetId) return;
      const entry = map.get(targetId) || {};
      entry[key] = true;
      map.set(targetId, entry);
    };
    for (const t of trials.items) flag(t.targetId, "trial");
    for (const d of dueDiligence.items) flag(d.targetId, "dueDiligence");
    for (const a of approvals.items) {
      if (PENDING.includes(String(a.status || "").toLowerCase())) {
        flag(a.targetId, "pendingApproval");
      }
    }
    return map;
  }, [trials.items, dueDiligence.items, approvals.items]);

  const stageOf = (t) => derivedStage(t, linkedByTarget.get(t.id) || {});

  // Search, position, club and stage filters all narrow the same
  // list; the board below groups whatever remains by stage.
  const criteria = { search, position, club, stage: filter };
  const visible = useMemo(
    () => filterPlayers(targets.items, criteria, stageOf),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [targets.items, linkedByTarget, search, position, club, filter],
  );

  const byStage = useMemo(() => {
    const map = new Map(PIPELINE_STAGES.map((st) => [st.id, []]));
    for (const t of visible) {
      const stage = stageOf(t);
      const list = map.get(stage) ?? map.get("discovered");
      list.push(t);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, linkedByTarget]);

  const positionOptions = [{ label: "All positions", value: "" }, ...distinctValues(targets.items, "position").map((v) => ({ label: v, value: v }))];
  const clubOptions = [{ label: "All clubs", value: "" }, ...distinctValues(targets.items, "currentClub").map((v) => ({ label: v, value: v }))];
  const filtersActive = hasActiveFilters(criteria);

  function clearFilters() {
    setSearch("");
    setPosition("");
    setClub("");
    setFilter("all");
  }

  const filterOptions = FILTERS.map((f) => ({ label: f.label, value: f.id }));

  function targetCard(t) {
    const stage = stageOf(t);
    const derived = !["discovered", "monitoring", "shortlisted", "signed", "rejected"].includes(stage);
    const name = targetName(t);
    // When the target's own title differs from the displayed name (a
    // linked squad player), keep the scouting label visible as context.
    const alias = t.title && t.title !== name ? safeText(t.title, 50) : "";
    return (
      <Box key={t.id} xcss={softPanelStyles}>
        <Stack space="space.050">
          <Button appearance="subtle" onClick={() => onSelect(t)}>
            {safeText(name || "Unnamed player", 50)}
          </Button>
          <Text size="small" color="color.text.subtle">
            {[alias, safeText(t.position, 30), safeText(t.currentClub, 30), safeText(t.nationality, 30)]
              .filter((v) => v && v !== "—")
              .join(" · ") || "No details"}
          </Text>
          <Inline space="space.100" alignBlock="center">
            {derived ? <StatusBadge status={stage} /> : null}
            {t.squadPlayerId ? (
              <Text size="small" color="color.text.subtle">Linked to squad player</Text>
            ) : null}
          </Inline>
        </Stack>
      </Box>
    );
  }

  return (
    <Panel
      title="Players"
      subtitle="Player database grouped by recruitment stage. Search or filter by position, club and stage, then select a player to open their profile."
      action={
        <PermissionGate resourceKey={TARGETS_RESOURCE_KEY} action="create" roles={roles} fallback={<Text size="small" color="color.text.subtle">View only</Text>}>
          <Button appearance="primary" isDisabled={adding} onClick={() => setAdding(true)}>
            Add player
          </Button>
        </PermissionGate>
      }
    >
      {adding ? (
        <FormRenderer
          formId={ADD_PLAYER_FORM}
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            targets.reload();
          }}
        />
      ) : null}
      <LoadingOrError loading={targets.loading} error={targets.error} />
      <Inline space="space.100" alignBlock="end" shouldWrap>
        <Box xcss={{ minWidth: "220px" }}>
          <Textfield
            id="recruitment-search"
            placeholder="Search name, club, nationality…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Box>
        <Box xcss={{ minWidth: "160px" }}>
          <Select
            id="recruitment-position-filter"
            options={positionOptions}
            value={optionValue(positionOptions, position) || positionOptions[0]}
            onChange={(option) => setPosition(option?.value || "")}
          />
        </Box>
        <Box xcss={{ minWidth: "160px" }}>
          <Select
            id="recruitment-club-filter"
            options={clubOptions}
            value={optionValue(clubOptions, club) || clubOptions[0]}
            onChange={(option) => setClub(option?.value || "")}
          />
        </Box>
        <Box xcss={{ minWidth: "180px" }}>
          <Select
            id="recruitment-stage-filter"
            options={filterOptions}
            value={optionValue(filterOptions, filter)}
            onChange={(option) => setFilter(option?.value || "all")}
          />
        </Box>
        {filtersActive ? (
          <Button appearance="subtle" onClick={clearFilters}>Clear filters</Button>
        ) : null}
      </Inline>
      <Text size="small" color="color.text.subtle">
        {filtersActive ? `${visible.length} of ${targets.items.length} players` : `${targets.items.length} players`}
        {" · "}Trial, due-diligence and approval stages are derived from linked records.
      </Text>
      {targets.items.length === 0 && !targets.loading ? (
        <Text color="color.text.subtle" size="small">
          No players yet. Use “Add player” to create the first profile.
        </Text>
      ) : visible.length === 0 && !targets.loading ? (
        <Text color="color.text.subtle" size="small">
          No players match the current search and filters.
        </Text>
      ) : (
        // Compact default: one column grouped by stage, empty stages
        // omitted. The stage filter narrows to a single flat list.
        <Stack space="space.200">
          {PIPELINE_STAGES.map((stage) => {
            const items = byStage.get(stage.id) || [];
            if (!items.length) return null;
            return (
              <Stack key={stage.id} space="space.050">
                <Inline space="space.100" alignBlock="center">
                  <Text size="small" weight="semibold">
                    {stage.label}
                  </Text>
                  <StatusBadge status={stage.id} />
                  <Text size="small" color="color.text.subtle">
                    {items.length}
                  </Text>
                </Inline>
                <Stack space="space.100">{items.map(targetCard)}</Stack>
              </Stack>
            );
          })}
        </Stack>
      )}
    </Panel>
  );
}
