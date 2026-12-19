import React, { useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Inline, Select, Stack, Text } from "@forge/react";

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
  const trials = useApiList(`${RECRUIT}/trials`, { pageSize: 200 });
  const dueDiligence = useApiList(`${RECRUIT}/due-diligence`, { pageSize: 200 });
  const approvals = useApiList(`${RECRUIT}/approvals`, { pageSize: 200 });
  const [filter, setFilter] = useState("all");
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

  const byStage = useMemo(() => {
    const map = new Map(PIPELINE_STAGES.map((s) => [s.id, []]));
    for (const t of targets.items) {
      const stage = stageOf(t);
      const list = map.get(stage) ?? map.get("discovered");
      list.push(t);
    }
    return map;
  }, [targets.items, linkedByTarget]);

  const filtered = useMemo(() => {
    if (filter === "all") return null;
    return targets.items.filter((t) => stageOf(t) === filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, targets.items, linkedByTarget]);

  const filterOptions = FILTERS.map((f) => ({ label: f.label, value: f.id }));

  function targetCard(t) {
    const stage = stageOf(t);
    const derived = !["discovered", "monitoring", "shortlisted", "signed", "rejected"].includes(stage);
    return (
      <Box key={t.id} xcss={softPanelStyles}>
        <Stack space="space.050">
          <Button appearance="subtle" onClick={() => onSelect(t)}>
            {safeText(t.title, 50)}
          </Button>
          <Text size="small" color="color.text.subtle">
            {[safeText(t.position, 30), safeText(t.currentClub, 30)]
              .filter((v) => v !== "—")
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
      subtitle="Player database grouped by recruitment stage. Select a player to open their profile, or filter to one stage."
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
      <Inline space="space.100" alignBlock="center">
        <Box xcss={{ minWidth: "200px" }}>
          <Select
            id="recruitment-stage-filter"
            options={filterOptions}
            value={optionValue(filterOptions, filter)}
            onChange={(option) => setFilter(option?.value || "all")}
          />
        </Box>
        <Text size="small" color="color.text.subtle">
          Trial, due-diligence and approval stages are derived from linked records.
        </Text>
      </Inline>
      {targets.items.length === 0 && !targets.loading ? (
        <Text color="color.text.subtle" size="small">
          No players yet. Use “Add player” to create the first profile.
        </Text>
      ) : filtered ? (
        filtered.length === 0 ? (
          <Text color="color.text.subtle" size="small">
            No players at this stage.
          </Text>
        ) : (
          <Stack space="space.100">{filtered.map(targetCard)}</Stack>
        )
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
