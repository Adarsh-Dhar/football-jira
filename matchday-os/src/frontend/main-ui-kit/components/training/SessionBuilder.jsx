import React, { useMemo, useState } from "react";
import { Box, Button, Heading, Inline, SectionMessage, Select, Stack, Text, TextArea, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const SESSIONS_PATH = "/modules/coaching-training-management/sessions";
const PLANS_PATH = "/modules/coaching-training-management/session-plans";
const DRILLS_PATH = "/modules/coaching-training-management/drills";
const GROUPS_PATH = "/modules/coaching-training-management/training-groups";

// Session dates are date-only values, so "today" must be built in the
// user's local timezone rather than UTC to avoid hiding same-day sessions.
function localIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function compareSessions(a, b) {
  return (
    String(a.sessionDate ?? "").localeCompare(String(b.sessionDate ?? "")) ||
    String(a.startTime ?? "").localeCompare(String(b.startTime ?? "")) ||
    safeText(a.title, 80).localeCompare(safeText(b.title, 80))
  );
}

/**
 * SessionBuilder is the visual training-session editor: pick an
 * upcoming planned session, build an ordered drill list from the
 * club's drill library (durations, player groups, coaching notes),
 * see the total duration, save the plan as a draft and submit it for
 * approval. The drills payload is the ordered array the backend
 * validates against coach_drills - no more pasted JSON.
 */
export default function SessionBuilder({ roles = [] }) {
  const today = localIsoDate();
  const sessions = useApiList(
    `${SESSIONS_PATH}?status=planned&from=${today}&sort=asc`,
    { pageSize: 200 },
  );
  const drills = useApiList(`${DRILLS_PATH}?status=active`, { pageSize: 200 });
  const groups = useApiList(`${GROUPS_PATH}?pageSize=100`);
  const [sessionId, setSessionId] = useState("");
  const [plan, setPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [objectives, setObjectives] = useState("");
  const [entries, setEntries] = useState([]);
  const [selectedDrillId, setSelectedDrillId] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const drillById = useMemo(() => {
    const map = new Map();
    for (const d of drills.items) map.set(d.id, d);
    return map;
  }, [drills.items]);

  const groupOptions = useMemo(
    () =>
      groups.items.map((g) => ({
        label: safeText(g.name, 60),
        value: g.id,
      })),
    [groups.items],
  );

  const drillOptions = useMemo(
    () =>
      drills.items
        .filter((d) => !entries.some((e) => e.drillId === d.id))
        .map((d) => ({
          label: safeText(d.name, 60),
          value: d.id,
        })),
    [drills.items, entries],
  );

  const totalMinutes = useMemo(
    () => entries.reduce((sum, e) => sum + (Number(e.durationMinutes) || 0), 0),
    [entries],
  );

  async function loadPlanForSession(id) {
    setPlanLoading(true);
    setError("");
    try {
      const payload = await apiRequest(
        `${PLANS_PATH}?sessionId=${id}&pageSize=10`,
      );
      const items = payload?.data || payload?.items || [];
      const existing = items[0] || null;
      setPlan(existing);
      setObjectives(existing?.objectives || "");
      const stored = Array.isArray(existing?.drills) ? existing.drills : [];
      setEntries(
        [...stored]
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((d, i) => ({
            drillId: d.drillId,
            order: i + 1,
            durationMinutes: d.durationMinutes ?? "",
            groupId: d.groupId || "",
            coachingNotes: d.coachingNotes || "",
          })),
      );
    } catch (err) {
      setError(normaliseError(err));
      setPlan(null);
      setEntries([]);
    } finally {
      setPlanLoading(false);
    }
  }

  function onSessionChange(id) {
    setSessionId(id);
    setPlan(null);
    setEntries([]);
    setObjectives("");
    if (id) void loadPlanForSession(id);
  }

  function addDrill() {
    if (!selectedDrillId) return;
    setEntries((list) => [
      ...list,
      {
        drillId: selectedDrillId,
        order: list.length + 1,
        durationMinutes: "",
        groupId: "",
        coachingNotes: "",
      },
    ]);
    setSelectedDrillId("");
  }

  function removeDrill(index) {
    setEntries((list) =>
      list.filter((_, i) => i !== index).map((e, i) => ({ ...e, order: i + 1 })),
    );
  }

  function moveDrill(index, direction) {
    setEntries((list) => {
      const target = index + direction;
      if (target < 0 || target >= list.length) return list;
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((e, i) => ({ ...e, order: i + 1 }));
    });
  }

  function updateEntry(index, patch) {
    setEntries((list) =>
      list.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    );
  }

  function buildPayload() {
    return {
      sessionId,
      objectives: objectives.trim() || undefined,
      drills: entries.map((e) => ({
        drillId: e.drillId,
        order: e.order,
        ...(e.durationMinutes !== "" && e.durationMinutes !== undefined
          ? { durationMinutes: Number(e.durationMinutes) }
          : {}),
        ...(e.groupId ? { groupId: e.groupId } : {}),
        ...(e.coachingNotes?.trim()
          ? { coachingNotes: e.coachingNotes.trim() }
          : {}),
      })),
    };
  }

  async function savePlan() {
    setBusy("save");
    setError("");
    try {
      const body = buildPayload();
      if (plan?.id) {
        const updated = await apiRequest(`${PLANS_PATH}/${plan.id}`, {
          method: "PATCH",
          body,
        });
        setPlan(updated?.data || updated);
      } else {
        const created = await apiRequest(PLANS_PATH, {
          method: "POST",
          body,
        });
        setPlan(created?.data || created);
      }
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  async function decide(action) {
    if (!plan?.id) return;
    setBusy(action);
    setError("");
    try {
      await apiRequest(`${PLANS_PATH}/${plan.id}/${action}`, {
        method: "POST",
        body: {},
      });
      await loadPlanForSession(sessionId);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  const sessionOptions = sessions.items
    .filter((s) => s.sessionDate && s.sessionDate >= today)
    .sort(compareSessions)
    .map((s) => ({
      label: `${safeText(s.title, 50)} · ${formatDate(s.sessionDate)}`,
      value: s.id,
    }));

  return (
    <Panel
      title="Session builder"
      subtitle="Build an ordered drill plan for a training session, then save as draft or submit for approval."
    >
      <LoadingOrError
        loading={sessions.loading || drills.loading || planLoading}
        error={sessions.error || drills.error}
      />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      <Field label="Training session">
        <Select
          options={[{ label: "Select a session…", value: "" }, ...sessionOptions]}
          value={optionValue([{ label: "Select a session…", value: "" }, ...sessionOptions], sessionId)}
          onChange={(e) => onSessionChange((e?.value ?? ""))}
        />
      </Field>
      {!sessions.loading && sessionOptions.length === 0 ? (
        <Text color="color.text.subtle" size="small">
          No upcoming planned sessions.
        </Text>
      ) : null}

      {sessionId ? (
        <Stack space="space.200">
          {plan ? (
            <Inline space="space.200" alignBlock="center">
              <Text size="small" color="color.text.subtle">
                Plan status:
              </Text>
              <StatusBadge status={plan.status} />
            </Inline>
          ) : null}

          <Field label="Session objectives">
            <TextArea
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
            />
          </Field>

          <Box xcss={softPanelStyles}>
            <Stack space="space.150">
              <Inline spread="space-between" alignBlock="center">
                <Text weight="semibold">Drills</Text>
                <Text size="small" color="color.text.subtle">
                  Total: {totalMinutes} min
                </Text>
              </Inline>

              {entries.length === 0 ? (
                <Text color="color.text.subtle" size="small">
                  No drills added yet. Pick a drill from the library below.
                </Text>
              ) : (
                <Stack space="space.100">
                  {entries.map((entry, index) => {
                    const drill = drillById.get(entry.drillId);
                    return (
                      <Box key={`${entry.drillId}-${index}`} xcss={softPanelStyles}>
                        <Stack space="space.100">
                          <Inline spread="space-between" alignBlock="center">
                            <Inline space="space.100" alignBlock="center">
                              <Text weight="semibold">{index + 1}.</Text>
                              <Text size="small" weight="semibold">
                                {safeText(drill?.name || entry.drillId, 60)}
                              </Text>
                            </Inline>
                            <Inline space="space.050">
                              <Button
                                appearance="subtle"
                                isDisabled={index === 0}
                                onClick={() => moveDrill(index, -1)}
                              >
                                Up
                              </Button>
                              <Button
                                appearance="subtle"
                                isDisabled={index === entries.length - 1}
                                onClick={() => moveDrill(index, 1)}
                              >
                                Down
                              </Button>
                              <Button
                                appearance="subtle"
                                onClick={() => removeDrill(index)}
                              >
                                Remove
                              </Button>
                            </Inline>
                          </Inline>
                          <Inline shouldWrap space="space.200" alignBlock="end">
                            <Box xcss={{ width: "120px" }}>
                              <Field label="Minutes">
                                <Textfield
                                  type="number"
                                  value={String(entry.durationMinutes ?? "")}
                                  onChange={(e) =>
                                    updateEntry(index, {
                                      durationMinutes: e.target.value,
                                    })
                                  }
                                />
                              </Field>
                            </Box>
                            <Box xcss={{ minWidth: "180px" }}>
                              <Field label="Player group">
                                <Select
                                  options={[
                                    { label: "Whole squad", value: "" },
                                    ...groupOptions,
                                  ]}
                                  value={optionValue([
                                    { label: "Whole squad", value: "" },
                                    ...groupOptions,
                                  ], entry.groupId)}
                                  onChange={(e) =>
                                    updateEntry(index, { groupId: (e?.value ?? "") })
                                  }
                                />
                              </Field>
                            </Box>
                            <Box xcss={{ flexGrow: 1, minWidth: "200px" }}>
                              <Field label="Coaching notes">
                                <Textfield
                                  value={entry.coachingNotes || ""}
                                  onChange={(e) =>
                                    updateEntry(index, {
                                      coachingNotes: e.target.value,
                                    })
                                  }
                                />
                              </Field>
                            </Box>
                          </Inline>
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
              )}

              <Inline space="space.150" alignBlock="end">
                <Box xcss={{ minWidth: "220px" }}>
                  <Field label="Add drill from library">
                    <Select
                      options={[{ label: "Select a drill…", value: "" }, ...drillOptions]}
                      value={optionValue([{ label: "Select a drill…", value: "" }, ...drillOptions], selectedDrillId)}
                      onChange={(e) => setSelectedDrillId((e?.value ?? ""))}
                    />
                  </Field>
                </Box>
                <Button
                  appearance="subtle"
                  isDisabled={!selectedDrillId}
                  onClick={addDrill}
                >
                  Add drill
                </Button>
              </Inline>
            </Stack>
          </Box>

          <Inline space="space.150">
            <Button
              appearance="primary"
              isDisabled={busy !== ""}
              onClick={() => void savePlan()}
            >
              {busy === "save" ? "Saving…" : plan ? "Save draft" : "Create draft plan"}
            </Button>
            {plan?.status === "draft" ? (
              <>
                <Button
                  appearance="primary"
                  isDisabled={busy !== ""}
                  onClick={() => void decide("approve")}
                >
                  {busy === "approve" ? "Approving…" : "Approve plan"}
                </Button>
                <Button
                  appearance="warning"
                  isDisabled={busy !== ""}
                  onClick={() => void decide("reject")}
                >
                  {busy === "reject" ? "Rejecting…" : "Reject"}
                </Button>
              </>
            ) : null}
          </Inline>
        </Stack>
      ) : (
        <Text color="color.text.subtle" size="small">
          Select a training session to build its plan.
        </Text>
      )}
    </Panel>
  );
}
