import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";
import RehabilitationTimeline from "./RehabilitationTimeline";
import MedicalClearancePanel from "./MedicalClearancePanel";

const BASE = "/modules/injury-management-rehabilitation";
const STAFF_PATH = "/modules/staff-management-human-resources/staff";

// Allowed status transitions per resource, mirroring the backend
// update schemas. The backend re-validates every transition.
const TRANSITIONS = {
  assessments: {
    scheduled: ["completed", "cancelled"],
  },
  "treatment-plans": {
    draft: ["active"],
    active: ["completed"],
  },
  "rehab-plans": {
    draft: ["active"],
    active: ["completed"],
  },
  "rehab-sessions": {
    scheduled: ["attended", "missed"],
  },
  milestones: {
    pending: ["achieved"],
  },
  "return-to-training": {
    planned: ["in_progress"],
    in_progress: ["completed"],
  },
  injuries: {
    reported: ["assessing"],
    assessing: ["rehabilitating"],
    rehabilitating: ["modified_training", "recovered"],
    modified_training: ["recovered"],
  },
};

/**
 * InjuryCaseDetail is the single operational view for one injury
 * case: clinical assessments, treatment plan, rehabilitation plan
 * and sessions, milestones, return-to-training stages, clearance
 * and a merged lifecycle timeline. Every mutation goes through the
 * existing backend routes; clinical detail fields are only rendered
 * when the API returns them (permission-scoped server-side).
 */
export default function InjuryCaseDetail({ injury, roles = [], onChanged }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const assessments = useApiList(
    `${BASE}/assessments?injuryId=${injury.id}&pageSize=100`,
  );
  const treatmentPlans = useApiList(
    `${BASE}/treatment-plans?injuryId=${injury.id}&pageSize=100`,
  );
  const rehabPlans = useApiList(
    `${BASE}/rehab-plans?injuryId=${injury.id}&pageSize=100`,
  );
  const milestones = useApiList(
    `${BASE}/milestones?injuryId=${injury.id}&pageSize=100`,
  );
  const returnToTraining = useApiList(
    `${BASE}/return-to-training?injuryId=${injury.id}&pageSize=100`,
  );
  const staff = useApiList(STAFF_PATH, { pageSize: 200 });

  const staffOptions = useMemo(
    () =>
      staff.items.map((s) => ({
        label: safeText(s.fullName || s.name, 60),
        value: s.id,
      })),
    [staff.items],
  );

  const timelineEvents = useMemo(() => {
    const events = [];
    for (const a of assessments.items) {
      events.push({
        id: a.id,
        kind: "assessment",
        kindLabel: "Assessment",
        at: a.scheduledAt || a.createdAt,
        label: `Assessment (${safeText(a.status, 20)})`,
        status: a.status,
      });
    }
    for (const p of treatmentPlans.items) {
      events.push({
        id: p.id,
        kind: "treatment-plan",
        kindLabel: "Treatment plan",
        at: p.createdAt,
        label: safeText(p.planRef || "Treatment plan", 120),
        status: p.status,
      });
    }
    for (const p of rehabPlans.items) {
      events.push({
        id: p.id,
        kind: "rehab-plan",
        kindLabel: "Rehabilitation plan",
        at: p.createdAt,
        label: safeText(p.title, 120),
        status: p.status,
      });
    }
    for (const m of milestones.items) {
      events.push({
        id: m.id,
        kind: "milestone",
        kindLabel: "Milestone",
        at: m.targetOn || m.createdAt,
        label: safeText(m.title, 120),
        status: m.status,
      });
    }
    for (const r of returnToTraining.items) {
      events.push({
        id: r.id,
        kind: "return-to-training",
        kindLabel: "Return to training",
        at: r.plannedOn || r.createdAt,
        label: safeText(r.stage, 120),
        status: r.status,
      });
    }
    return events;
  }, [
    assessments.items,
    treatmentPlans.items,
    rehabPlans.items,
    milestones.items,
    returnToTraining.items,
  ]);

  async function patchStatus(resource, id, status) {
    setBusy(`${resource}:${id}`);
    setError("");
    try {
      await apiRequest(`${BASE}/${resource}/${id}`, {
        method: "PATCH",
        body: { status },
      });
      await Promise.all([
        assessments.reload(),
        treatmentPlans.reload(),
        rehabPlans.reload(),
        milestones.reload(),
        returnToTraining.reload(),
      ]);
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  async function patchInjuryStatus(status) {
    setBusy(`injury:${injury.id}`);
    setError("");
    try {
      await apiRequest(`${BASE}/injuries/${injury.id}`, {
        method: "PATCH",
        body: { status },
      });
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  const injuryTransitions = TRANSITIONS.injuries[injury.status] || [];

  return (
    <Stack space="space.200">
      <Panel
        title={safeText(injury.playerName || "Injury case", 80)}
        subtitle={`Occurred ${formatDate(injury.occurredOn)}${injury.location ? ` · ${safeText(injury.location, 60)}` : ""}`}
        action={<StatusBadge status={injury.status} />}
      >
        {error ? (
          <SectionMessage appearance="error">{error}</SectionMessage>
        ) : null}
        {injuryTransitions.length > 0 ? (
          <Inline space="space.100" alignBlock="center">
            <Text size="small" color="color.text.subtle">
              Advance case:
            </Text>
            {injuryTransitions.map((status) => (
              <Button
                key={status}
                appearance={status === "recovered" ? "primary" : "subtle"}
                isDisabled={busy !== ""}
                onClick={() => void patchInjuryStatus(status)}
              >
                {busy === `injury:${injury.id}` ? "Updating…" : status.replace(/_/g, " ")}
              </Button>
            ))}
          </Inline>
        ) : null}
      </Panel>

      <StageSection
        title="Clinical assessments"
        resource="assessments"
        path={`${BASE}/assessments`}
        filterParam="injuryId"
        filterValue={injury.id}
        fields={[
          { name: "scheduledAt", label: "Scheduled at", type: "datetime-local", required: true },
          { name: "clinicianId", label: "Clinician", type: "select", options: staffOptions },
        ]}
        build={(v) => ({
          injuryId: injury.id,
          scheduledAt: new Date(v.scheduledAt).toISOString(),
          ...(v.clinicianId ? { clinicianId: v.clinicianId } : {}),
        })}
        transitions={TRANSITIONS.assessments}
        columns={[
          { key: "scheduledAt", label: "Scheduled", render: (r) => formatDate(r.scheduledAt) },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
        ]}
        reload={assessments.reload}
        loading={assessments.loading}
        items={assessments.items}
        onChanged={onChanged}
        setBusy={setBusy}
        busy={busy}
        setError={setError}
      />

      <StageSection
        title="Treatment plan"
        resource="treatment-plans"
        path={`${BASE}/treatment-plans`}
        filterParam="injuryId"
        filterValue={injury.id}
        fields={[
          { name: "planRef", label: "Plan reference" },
          { name: "ownerId", label: "Owner", type: "select", options: staffOptions },
        ]}
        build={(v) => ({
          injuryId: injury.id,
          ...(v.planRef ? { planRef: v.planRef.trim() } : {}),
          ...(v.ownerId ? { ownerId: v.ownerId } : {}),
        })}
        transitions={TRANSITIONS["treatment-plans"]}
        columns={[
          { key: "planRef", label: "Reference", render: (r) => safeText(r.planRef || "-", 60) },
          { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
        ]}
        reload={treatmentPlans.reload}
        loading={treatmentPlans.loading}
        items={treatmentPlans.items}
        onChanged={onChanged}
        setBusy={setBusy}
        busy={busy}
        setError={setError}
      />

      <RehabPlanSection
        injury={injury}
        plans={rehabPlans}
        staffOptions={staffOptions}
        transitions={TRANSITIONS["rehab-plans"]}
        onChanged={onChanged}
        setBusy={setBusy}
        busy={busy}
        setError={setError}
      />

      <MilestoneSection
        injury={injury}
        milestones={milestones}
        transitions={TRANSITIONS.milestones}
        onChanged={onChanged}
        setBusy={setBusy}
        busy={busy}
        setError={setError}
      />

      <ReturnToTrainingSection
        injury={injury}
        items={returnToTraining}
        transitions={TRANSITIONS["return-to-training"]}
        onChanged={onChanged}
        setBusy={setBusy}
        busy={busy}
        setError={setError}
      />

      <Panel title="Injury lifecycle" subtitle="Every recorded step for this case, in order.">
        <RehabilitationTimeline events={timelineEvents} />
      </Panel>

      <MedicalClearancePanel
        injury={injury}
        roles={roles}
        onChanged={onChanged}
      />
    </Stack>
  );
}

/**
 * Generic stage panel: lists records for one injury-scoped
 * resource, offers a quick-create form and per-row status
 * transitions. All writes go through the existing REST routes.
 */
function StageSection({
  title,
  resource,
  path,
  fields,
  build,
  transitions,
  columns,
  reload,
  loading,
  items,
  onChanged,
  setBusy,
  busy,
  setError,
}) {
  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState({});
  const [localError, setLocalError] = useState("");

  function setField(name, value) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  async function submit() {
    setBusy(`create:${resource}`);
    setLocalError("");
    try {
      await apiRequest(path, { method: "POST", body: build(values) });
      setValues({});
      setShowForm(false);
      await reload();
      onChanged?.();
    } catch (err) {
      setLocalError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  async function transition(id, status) {
    setBusy(`${resource}:${id}`);
    setError("");
    try {
      await apiRequest(`${path}/${id}`, {
        method: "PATCH",
        body: { status },
      });
      await reload();
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <Panel
      title={title}
      subtitle={`${items.length} record(s)`}
      action={
        <Button appearance="subtle" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "Add"}
        </Button>
      }
    >
      <LoadingOrError loading={loading} />
      {localError ? (
        <SectionMessage appearance="error">{localError}</SectionMessage>
      ) : null}

      {showForm ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.150">
            {fields.map((f) => (
              <Field key={f.name} label={f.label + (f.required ? " *" : "")}>
                {f.type === "select" ? (
                  <Select
                    options={[{ label: "None", value: "" }, ...(f.options || [])]}
                    value={optionValue([{ label: "None", value: "" }, ...(f.options || [])], values[f.name] || "")}
                    onChange={(e) => setField(f.name, (e?.value ?? ""))}
                  />
                ) : (
                  <Textfield
                    type={f.type === "datetime-local" ? "datetime-local" : f.type === "date" ? "date" : "text"}
                    value={values[f.name] || ""}
                    onChange={(e) => setField(f.name, e.target.value)}
                  />
                )}
              </Field>
            ))}
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busy !== ""}
                onClick={() => void submit()}
              >
                {busy === `create:${resource}` ? "Saving…" : "Save"}
              </Button>
            </Inline>
          </Stack>
        </Box>
      ) : null}

      {items.length === 0 && !loading ? (
        <Text color="color.text.subtle" size="small">
          Nothing recorded yet.
        </Text>
      ) : (
        <Stack space="space.100">
          {items.map((row) => (
            <Box key={row.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Inline space="space.200" alignBlock="center">
                  {columns.map((col) => (
                    <React.Fragment key={col.key}>
                      {col.render(row)}
                    </React.Fragment>
                  ))}
                </Inline>
                <StatusBadge status={row.status} />
              </Inline>
              {(transitions[row.status] || []).length > 0 ? (
                <Inline space="space.100">
                  {(transitions[row.status] || []).map((status) => (
                    <Button
                      key={status}
                      appearance="subtle"
                      isDisabled={busy !== ""}
                      onClick={() => void transition(row.id, status)}
                    >
                      {busy === `${resource}:${row.id}`
                        ? "Updating…"
                        : `Mark ${status.replace(/_/g, " ")}`}
                    </Button>
                  ))}
                </Inline>
              ) : null}
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

/**
 * Rehab plans carry their own sessions. Each plan row expands to a
 * session list scoped by rehabPlanId with its own quick-add form.
 */
function RehabPlanSection({
  injury,
  plans,
  staffOptions,
  transitions,
  onChanged,
  setBusy,
  busy,
  setError,
}) {
  return (
    <StageSection
      title="Rehabilitation plans"
      resource="rehab-plans"
      path={`${BASE}/rehab-plans`}
      filterParam="injuryId"
      filterValue={injury.id}
      fields={[
        { name: "title", label: "Plan title", required: true },
        { name: "ownerId", label: "Owner", type: "select", options: staffOptions },
      ]}
      build={(v) => ({
        injuryId: injury.id,
        title: v.title.trim(),
        ...(v.ownerId ? { ownerId: v.ownerId } : {}),
      })}
      transitions={transitions}
      columns={[
        {
          key: "title",
          label: "Plan",
          render: (r) => (
            <Box>
              <Text size="small" weight="semibold">{safeText(r.title, 80)}</Text>
              <RehabSessions plan={r} onChanged={onChanged} />
            </Box>
          ),
        },
      ]}
      reload={plans.reload}
      loading={plans.loading}
      items={plans.items}
      onChanged={onChanged}
      setBusy={setBusy}
      busy={busy}
      setError={setError}
    />
  );
}

function RehabSessions({ plan, onChanged }) {
  const sessions = useApiList(
    `${BASE}/rehab-sessions?rehabPlanId=${plan.id}&pageSize=100`,
  );
  const [showForm, setShowForm] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [localError, setLocalError] = useState("");
  const [saving, setSaving] = useState(false);

  async function addSession() {
    setSaving(true);
    setLocalError("");
    try {
      await apiRequest(`${BASE}/rehab-sessions`, {
        method: "POST",
        body: {
          rehabPlanId: plan.id,
          scheduledAt: new Date(scheduledAt).toISOString(),
        },
      });
      setScheduledAt("");
      setShowForm(false);
      await sessions.reload();
      onChanged?.();
    } catch (err) {
      setLocalError(normaliseError(err));
    } finally {
      setSaving(false);
    }
  }

  async function setSessionStatus(id, status) {
    setSaving(true);
    setLocalError("");
    try {
      await apiRequest(`${BASE}/rehab-sessions/${id}`, {
        method: "PATCH",
        body: { status },
      });
      await sessions.reload();
      onChanged?.();
    } catch (err) {
      setLocalError(normaliseError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box>
      <LoadingOrError loading={sessions.loading} />
      {localError ? (
        <SectionMessage appearance="error">{localError}</SectionMessage>
      ) : null}
      {sessions.items.length === 0 && !sessions.loading ? (
        <Text size="small" color="color.text.subtle">
          No sessions scheduled.
        </Text>
      ) : (
        <Stack space="space.050">
          {sessions.items.map((s) => (
            <Inline key={s.id} space="space.150" alignBlock="center">
              <Text size="small">{formatDate(s.scheduledAt)}</Text>
              <StatusBadge status={s.status} />
              {s.status === "scheduled" ? (
                <>
                  <Button
                    appearance="subtle"
                    isDisabled={saving}
                    onClick={() => void setSessionStatus(s.id, "attended")}
                  >
                    Attended
                  </Button>
                  <Button
                    appearance="subtle"
                    isDisabled={saving}
                    onClick={() => void setSessionStatus(s.id, "missed")}
                  >
                    Missed
                  </Button>
                </>
              ) : null}
            </Inline>
          ))}
        </Stack>
      )}
      {showForm ? (
        <Inline space="space.100" alignBlock="end">
          <Textfield
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
          <Button
            appearance="primary"
            isDisabled={saving || !scheduledAt}
            onClick={() => void addSession()}
          >
            Save session
          </Button>
        </Inline>
      ) : (
        <Button appearance="subtle" onClick={() => setShowForm(true)}>
          Add session
        </Button>
      )}
    </Box>
  );
}

function MilestoneSection({
  injury,
  milestones,
  transitions,
  onChanged,
  setBusy,
  busy,
  setError,
}) {
  return (
    <StageSection
      title="Milestones"
      resource="milestones"
      path={`${BASE}/milestones`}
      filterParam="injuryId"
      filterValue={injury.id}
      fields={[
        { name: "title", label: "Milestone", required: true },
        { name: "targetOn", label: "Target date", type: "date" },
      ]}
      build={(v) => ({
        injuryId: injury.id,
        title: v.title.trim(),
        ...(v.targetOn ? { targetOn: v.targetOn } : {}),
      })}
      transitions={transitions}
      columns={[
        { key: "title", label: "Milestone", render: (r) => safeText(r.title, 80) },
        { key: "targetOn", label: "Target", render: (r) => formatDate(r.targetOn) },
      ]}
      reload={milestones.reload}
      loading={milestones.loading}
      items={milestones.items}
      onChanged={onChanged}
      setBusy={setBusy}
      busy={busy}
      setError={setError}
    />
  );
}

function ReturnToTrainingSection({
  injury,
  items,
  transitions,
  onChanged,
  setBusy,
  busy,
  setError,
}) {
  const list = items;
  return (
    <StageSection
      title="Return to training"
      resource="return-to-training"
      path={`${BASE}/return-to-training`}
      filterParam="injuryId"
      filterValue={injury.id}
      fields={[
        { name: "stage", label: "Stage", required: true },
        { name: "plannedOn", label: "Planned on", type: "date" },
      ]}
      build={(v) => ({
        injuryId: injury.id,
        stage: v.stage.trim(),
        ...(v.plannedOn ? { plannedOn: v.plannedOn } : {}),
      })}
      transitions={transitions}
      columns={[
        { key: "stage", label: "Stage", render: (r) => safeText(r.stage, 80) },
        { key: "plannedOn", label: "Planned", render: (r) => formatDate(r.plannedOn) },
      ]}
      reload={list.reload}
      loading={list.loading}
      items={list.items}
      onChanged={onChanged}
      setBusy={setBusy}
      busy={busy}
      setError={setError}
    />
  );
}
