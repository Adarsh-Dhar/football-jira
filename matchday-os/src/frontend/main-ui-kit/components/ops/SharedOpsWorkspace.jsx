import React, { useMemo, useState } from "react";
import { Box, Button, Checkbox, Inline, Link, Lozenge, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest, extractCollection } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  DOCUMENT_CLASSIFICATIONS,
  formatBytes,
  isOverdue,
  memberLabel,
  toIso,
} from "./shared-ops-utils";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const TASKS = "/shared/tasks";
const CALENDAR = "/shared/calendar";
const NOTIFICATIONS = "/shared/notifications";
const DOCUMENTS = "/shared/documents";
const APPROVALS = "/shared/approvals";
const AUDIT = "/shared/audit";

/**
 * SharedOpsWorkspace is the club-operations command view over the
 * shared_* platform: global task inbox with assignment, universal
 * calendar, notifications, document register, the approval engine
 * and the audit trail.
 */
export default function SharedOpsWorkspace({ roles = [] }) {
  const [tab, setTab] = useState("tasks");

  const TABS = [
    ["tasks", "Tasks"],
    ["calendar", "Calendar"],
    ["notifications", "Notifications"],
    ["documents", "Documents"],
    ["approvals", "Approvals"],
    ["audit", "Audit"],
  ];

  return (
    <Stack space="space.200">
      <Inline space="space.100" shouldWrap>
        {TABS.map(([id, label]) => (
          <Button
            key={id}
            appearance={tab === id ? "primary" : "subtle"}
            onClick={() => setTab(id)}
          >
            {label}
          </Button>
        ))}
      </Inline>

      {tab === "tasks" ? <TasksPanel /> : null}
      {tab === "calendar" ? <CalendarPanel /> : null}
      {tab === "notifications" ? <NotificationsPanel /> : null}
      {tab === "documents" ? <DocumentsPanel /> : null}
      {tab === "approvals" ? <ApprovalsPanel roles={roles} /> : null}
      {tab === "audit" ? <AuditPanel /> : null}
    </Stack>
  );
}

const TASK_STATUSES = ["open", "in_progress", "blocked", "completed", "cancelled"];

function TasksPanel() {
  const [statusFilter, setStatusFilter] = useState("open");
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [error, setError] = useState("");
  const [depsEditorFor, setDepsEditorFor] = useState(null);
  const tasks = useApiList(`${TASKS}?pageSize=100`);
  const members = useApiList(`${TASKS}/members`);

  // Assignable members drive every assignee picker so users never
  // have to paste raw user ids (which the API now validates).
  const memberOptions = useMemo(
    () => [
      { label: "Unassigned", value: "" },
      ...members.items.map((m) => ({ label: memberLabel(m), value: m.userId })),
    ],
    [members.items],
  );

  const taskTitleById = useMemo(() => {
    const map = new Map();
    for (const t of tasks.items) map.set(t.id, t.title);
    return map;
  }, [tasks.items]);

  const today = new Date().toISOString().slice(0, 10);
  const rows = tasks.items.filter(
    (t) => !statusFilter || t.status === statusFilter,
  );

  async function createTask() {
    if (!title.trim()) return;
    setError("");
    try {
      await apiRequest(TASKS, {
        method: "POST",
        body: {
          title: title.trim(),
          assigneeUserId: assignee || undefined,
          dueOn: dueOn || undefined,
        },
      });
      setTitle("");
      setAssignee("");
      setDueOn("");
      tasks.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  async function setStatus(id, status) {
    try {
      await apiRequest(`${TASKS}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { status },
      });
      tasks.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  async function assign(id, assigneeUserId) {
    try {
      await apiRequest(`${TASKS}/${encodeURIComponent(id)}/assign`, {
        method: "POST",
        body: { assigneeUserId: assigneeUserId || null },
      });
      tasks.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  /**
   * Persist a task's dependency list. The API validates that every
   * dependency exists in the club and rejects cycles, so the editor
   * only needs to send the chosen ids.
   */
  async function saveDependencies(task, dependsOn) {
    try {
      await apiRequest(`${TASKS}/${encodeURIComponent(task.id)}`, {
        method: "PATCH",
        body: { dependsOn },
      });
      setDepsEditorFor(null);
      tasks.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  return (
    <Panel
      title="Task inbox"
      subtitle="Club-wide tasks projected from every department. Completing a task requires its dependencies to be finished first; overdue tasks are escalated automatically."
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={tasks.loading} error={tasks.error} />

      <Inline shouldWrap space="space.100" alignBlock="end">
        <Box xcss={{ flexGrow: 1, minWidth: "200px" }}>
          <Textfield
            placeholder="New task title…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Box>
        <Box xcss={{ minWidth: "200px" }}>
          <Select
            options={memberOptions}
            value={optionValue(memberOptions, assignee)}
            onChange={(e) => setAssignee((e?.value ?? ""))}
          />
        </Box>
        <Box xcss={{ minWidth: "140px" }}>
          <Textfield
            placeholder="Due date (YYYY-MM-DD)"
            value={dueOn}
            onChange={(e) => setDueOn(e.target.value)}
          />
        </Box>
        <Button appearance="primary" isDisabled={!title.trim()} onClick={createTask}>
          Add task
        </Button>
      </Inline>

      <Select
        options={[
          { label: "All statuses", value: "" },
          ...TASK_STATUSES.map((s) => ({ label: s, value: s })),
        ]}
        value={optionValue([
          { label: "All statuses", value: "" },
          ...TASK_STATUSES.map((s) => ({ label: s, value: s })),
        ], statusFilter)}
        onChange={(e) => setStatusFilter((e?.value ?? ""))}
      />

      <Stack space="space.100">
        {rows.slice(0, 25).map((t) => (
          <Box key={t.id} xcss={softPanelStyles}>
            <Inline spread="space-between" alignBlock="center" shouldWrap>
              <Stack space="space.050">
                <Inline space="space.100" alignBlock="center">
                  <Text size="small" weight="semibold">{safeText(t.title, 80)}</Text>
                  {isOverdue(t, today) ? (
                    <Lozenge appearance="removed">overdue</Lozenge>
                  ) : null}
                </Inline>
                <Text size="small" color="color.text.subtle">
                  {t.priority !== "normal" ? `${t.priority} · ` : ""}
                  {t.dueOn ? `due ${formatDate(t.dueOn)} · ` : ""}
                  {t.sourceModule ? `${t.sourceModule}` : "manual"}
                  {t.dependsOn?.length
                    ? ` · depends on ${t.dependsOn
                        .map((id) => safeText(taskTitleById.get(id) ?? id.slice(0, 8), 30))
                        .join(", ")}`
                    : ""}
                </Text>
              </Stack>
              <Inline space="space.050" alignBlock="center" shouldWrap>
                <StatusBadge status={t.status} />
                <Box xcss={{ minWidth: "180px" }}>
                  <Select
                    options={memberOptions}
                    value={optionValue(memberOptions, t.assigneeUserId ?? "")}
                    onChange={(e) => assign(t.id, (e?.value ?? ""))}
                  />
                </Box>
                <Button
                  appearance="subtle"
                  onClick={() =>
                    setDepsEditorFor(depsEditorFor === t.id ? null : t.id)
                  }
                >
                  {t.dependsOn?.length ? `Deps (${t.dependsOn.length})` : "Deps"}
                </Button>
                {t.status === "open" ? (
                  <Button appearance="subtle" onClick={() => setStatus(t.id, "in_progress")}>
                    Start
                  </Button>
                ) : null}
                {t.status === "in_progress" || t.status === "blocked" ? (
                  <Button appearance="subtle" onClick={() => setStatus(t.id, "completed")}>
                    Complete
                  </Button>
                ) : null}
                {t.status !== "cancelled" && t.status !== "completed" ? (
                  <Button appearance="subtle" onClick={() => setStatus(t.id, "cancelled")}>
                    Cancel
                  </Button>
                ) : null}
              </Inline>
            </Inline>
            {depsEditorFor === t.id ? (
              <DependencyEditor
                task={t}
                candidates={tasks.items.filter((o) => o.id !== t.id)}
                onSave={(deps) => saveDependencies(t, deps)}
                onCancel={() => setDepsEditorFor(null)}
              />
            ) : null}
          </Box>
        ))}
        {rows.length === 0 && !tasks.loading ? (
          <Text color="color.text.subtle" size="small">No tasks.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}

/**
 * Inline dependency editor: checkbox list of every other task.
 * Checked tasks become the depends_on list; the API rejects
 * unknown ids and cycles, surfacing the error in the panel.
 */
function DependencyEditor({ task, candidates, onSave, onCancel }) {
  const [selected, setSelected] = useState(() => new Set(task.dependsOn ?? []));

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Box paddingBlock="space.100">
      <Stack space="space.050">
        <Text size="small" weight="semibold">Depends on</Text>
        {candidates.slice(0, 50).map((candidate) => (
          <Checkbox
            key={candidate.id}
            isChecked={selected.has(candidate.id)}
            onChange={() => toggle(candidate.id)}
            label={`${safeText(candidate.title, 60)} (${candidate.status})`}
          />
        ))}
        <Inline space="space.100">
          <Button appearance="primary" onClick={() => onSave([...selected])}>
            Save dependencies
          </Button>
          <Button appearance="subtle" onClick={onCancel}>Cancel</Button>
        </Inline>
      </Stack>
    </Box>
  );
}

const EVENT_TYPES = [
  "other",
  "meeting",
  "fixture",
  "governance",
  "maintenance",
  "training",
  "travel",
];

const RECURRENCE_OPTIONS = [
  { label: "Does not repeat", value: "" },
  { label: "Daily", value: "FREQ=DAILY" },
  { label: "Weekly", value: "FREQ=WEEKLY" },
];

const RANGE_OPTIONS = [
  { label: "Next 30 days", value: "30" },
  { label: "Next 90 days", value: "90" },
  { label: "Next 180 days", value: "180" },
];

function CalendarPanel() {
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [location, setLocation] = useState("");
  const [eventType, setEventType] = useState("other");
  const [recurrence, setRecurrence] = useState("");
  const [rangeDays, setRangeDays] = useState("90");
  const [typeFilter, setTypeFilter] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [edit, setEdit] = useState({});
  const [error, setError] = useState("");
  const now = new Date();
  const from = new Date(now.getTime() - 7 * 86400_000).toISOString();
  const to = new Date(
    now.getTime() + Number(rangeDays) * 86400_000,
  ).toISOString();
  const query =
    `${CALENDAR}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` +
    (typeFilter ? `&eventType=${encodeURIComponent(typeFilter)}` : "");
  const events = useApiList(query);

  // Group occurrences by calendar day for a readable timeline.
  const byDay = useMemo(() => {
    const groups = new Map();
    for (const ev of events.items) {
      const day = String(ev.startsAt).slice(0, 10);
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(ev);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [events.items]);

  async function create() {
    const startIso = toIso(startsAt);
    if (!title.trim() || !startIso) return;
    setError("");
    try {
      await apiRequest(CALENDAR, {
        method: "POST",
        body: {
          title: title.trim(),
          eventType,
          startsAt: startIso,
          endsAt: toIso(endsAt) ?? undefined,
          location: location.trim() || undefined,
          recurrenceRule: recurrence || undefined,
        },
      });
      setTitle("");
      setStartsAt("");
      setEndsAt("");
      setLocation("");
      setRecurrence("");
      events.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  function startEdit(ev) {
    setEditingId(ev.id);
    setEdit({
      title: ev.title,
      startsAt: String(ev.startsAt).slice(0, 10),
      endsAt: ev.endsAt ? String(ev.endsAt).slice(0, 10) : "",
      location: ev.location || "",
      eventType: ev.eventType,
      recurrenceRule: ev.recurrenceRule || "",
    });
  }

  async function saveEdit(id) {
    setError("");
    try {
      await apiRequest(`${CALENDAR}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: {
          title: edit.title?.trim() || undefined,
          startsAt: toIso(edit.startsAt) ?? undefined,
          endsAt: edit.endsAt !== undefined ? toIso(edit.endsAt) : undefined,
          location: edit.location?.trim() || null,
          eventType: edit.eventType || undefined,
          recurrenceRule: edit.recurrenceRule || null,
        },
      });
      setEditingId(null);
      events.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  async function cancel(id) {
    try {
      await apiRequest(`${CALENDAR}/${encodeURIComponent(id)}/cancel`, { method: "POST", body: {} });
      events.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  return (
    <Panel
      title="Club calendar"
      subtitle="Fixtures, meetings, governance and maintenance entries in one timeline. Recurring series expand into occurrences; edits apply to the whole series."
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={events.loading} error={events.error} />
      <Inline shouldWrap space="space.100" alignBlock="end">
        <Box xcss={{ flexGrow: 1, minWidth: "180px" }}>
          <Textfield placeholder="Event title…" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Box>
        <Box xcss={{ minWidth: "140px" }}>
          <Textfield placeholder="Starts (YYYY-MM-DD)" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </Box>
        <Box xcss={{ minWidth: "140px" }}>
          <Textfield placeholder="Ends (optional)" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </Box>
        <Box xcss={{ minWidth: "140px" }}>
          <Textfield placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
        </Box>
        <Select
          options={EVENT_TYPES.map((t) => ({ label: t, value: t }))}
          value={optionValue(EVENT_TYPES.map((t) => ({ label: t, value: t })), eventType)}
          onChange={(e) => setEventType((e?.value ?? ""))}
        />
        <Select
          options={RECURRENCE_OPTIONS}
          value={optionValue(RECURRENCE_OPTIONS, recurrence)}
          onChange={(e) => setRecurrence((e?.value ?? ""))}
        />
        <Button
          appearance="primary"
          isDisabled={!title.trim() || !toIso(startsAt)}
          onClick={create}
        >
          Add
        </Button>
      </Inline>
      <Inline shouldWrap space="space.100" alignBlock="center">
        <Select options={RANGE_OPTIONS} value={optionValue(RANGE_OPTIONS, rangeDays)} onChange={(e) => setRangeDays((e?.value ?? ""))} />
        <Select
          options={[{ label: "All types", value: "" }, ...EVENT_TYPES.map((t) => ({ label: t, value: t }))]}
          value={optionValue([{ label: "All types", value: "" }, ...EVENT_TYPES.map((t) => ({ label: t, value: t }))], typeFilter)}
          onChange={(e) => setTypeFilter((e?.value ?? ""))}
        />
      </Inline>
      <Stack space="space.200">
        {byDay.map(([day, dayEvents]) => (
          <Stack key={day} space="space.050">
            <Text size="small" weight="semibold" color="color.text.subtle">
              {formatDate(`${day}T00:00:00Z`)}
            </Text>
            {dayEvents.map((ev) => (
              <Box key={`${ev.id}-${ev.startsAt}`} xcss={softPanelStyles}>
                {editingId === ev.id ? (
                  <Stack space="space.100">
                    <Inline shouldWrap space="space.100">
                      <Box xcss={{ flexGrow: 1, minWidth: "160px" }}>
                        <Textfield value={edit.title || ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
                      </Box>
                      <Box xcss={{ minWidth: "130px" }}>
                        <Textfield placeholder="Starts" value={edit.startsAt || ""} onChange={(e) => setEdit({ ...edit, startsAt: e.target.value })} />
                      </Box>
                      <Box xcss={{ minWidth: "130px" }}>
                        <Textfield placeholder="Ends" value={edit.endsAt || ""} onChange={(e) => setEdit({ ...edit, endsAt: e.target.value })} />
                      </Box>
                    </Inline>
                    <Inline shouldWrap space="space.100" alignBlock="end">
                      <Box xcss={{ minWidth: "140px" }}>
                        <Textfield placeholder="Location" value={edit.location || ""} onChange={(e) => setEdit({ ...edit, location: e.target.value })} />
                      </Box>
                      <Select
                        options={EVENT_TYPES.map((t) => ({ label: t, value: t }))}
                        value={optionValue(EVENT_TYPES.map((t) => ({ label: t, value: t })), edit.eventType)}
                        onChange={(e) => setEdit({ ...edit, eventType: (e?.value ?? "") })}
                      />
                      <Select
                        options={RECURRENCE_OPTIONS}
                        value={optionValue(RECURRENCE_OPTIONS, edit.recurrenceRule || "")}
                        onChange={(e) => setEdit({ ...edit, recurrenceRule: (e?.value ?? "") })}
                      />
                      <Button appearance="primary" onClick={() => saveEdit(ev.id)}>Save</Button>
                      <Button appearance="subtle" onClick={() => setEditingId(null)}>Close</Button>
                    </Inline>
                  </Stack>
                ) : (
                  <Inline spread="space-between" alignBlock="center" shouldWrap>
                    <Stack space="space.050">
                      <Inline space="space.100" alignBlock="center">
                        <Text size="small" weight="semibold">{safeText(ev.title, 80)}</Text>
                        {ev.recurring ? <Lozenge appearance="inprogress">repeats</Lozenge> : null}
                      </Inline>
                      <Text size="small" color="color.text.subtle">
                        {ev.eventType} · {formatDate(ev.startsAt)}
                        {ev.endsAt ? ` – ${formatDate(ev.endsAt)}` : ""}
                        {ev.location ? ` · ${safeText(ev.location, 40)}` : ""}
                        {ev.recurrenceRule ? ` · ${ev.recurrenceRule}` : ""}
                      </Text>
                    </Stack>
                    <Inline space="space.050" alignBlock="center">
                      <StatusBadge status={ev.status} />
                      {ev.status !== "cancelled" ? (
                        <>
                          <Button appearance="subtle" onClick={() => startEdit(ev)}>Edit</Button>
                          <Button appearance="subtle" onClick={() => cancel(ev.id)}>Cancel</Button>
                        </>
                      ) : null}
                    </Inline>
                  </Inline>
                )}
              </Box>
            ))}
          </Stack>
        ))}
      </Stack>
    </Panel>
  );
}

const NOTIFICATION_TYPES = [
  "task.overdue",
  "match",
  "medical",
  "contract",
  "academy",
  "hr",
  "incident",
  "training",
];

const NOTIFICATION_CHANNELS = ["in_app", "email", "push"];

/**
 * NotificationPreferences renders the per-type/per-channel
 * preference matrix backed by GET/PUT /shared/notifications/
 * preferences. Absent rows mean the service default (enabled for
 * in_app). Email and push delivery runs through the shared
 * delivery queue once the user registers a contact address and the
 * backend provider (EMAIL_/PUSH_WEBHOOK_URL) is configured.
 */
function NotificationPreferences() {
  const prefsPath = `${NOTIFICATIONS}/preferences`;
  const prefs = useApiList(prefsPath, { pageSize: 200 });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");

  // Stored overrides keyed by "type|channel"; missing = default on.
  const overrides = useMemo(() => {
    const map = new Map();
    for (const p of prefs.items) {
      map.set(`${p.type}|${p.channel || "in_app"}`, p.enabled !== false);
    }
    return map;
  }, [prefs.items]);

  function isEnabled(type, channel) {
    const key = `${type}|${channel}`;
    return overrides.has(key) ? overrides.get(key) : true;
  }

  async function toggle(type, channel) {
    const next = !isEnabled(type, channel);
    setSaving(`${type}|${channel}`);
    setError("");
    try {
      await apiRequest(prefsPath, {
        method: "PUT",
        body: { type, channel, enabled: next },
      });
      prefs.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setSaving("");
    }
  }

  return (
    <Box xcss={softPanelStyles}>
      <Stack space="space.150">
        <Text size="small" weight="semibold">
          Notification preferences
        </Text>
        <Text size="small" color="color.text.subtle">
          Choose which notification types reach you on each channel.
          Email and push deliver through the configured backend
          providers to the contacts saved below.
        </Text>
        {error ? (
          <SectionMessage appearance="error">{error}</SectionMessage>
        ) : null}
        <LoadingOrError loading={prefs.loading} error={prefs.error} />
        {NOTIFICATION_TYPES.map((type) => (
          <Inline
            key={type}
            space="space.200"
            alignBlock="center"
            shouldWrap
          >
            <Box xcss={{ minWidth: "120px" }}>
              <Text size="small">
                {safeText(type, 30)}
              </Text>
            </Box>
            {NOTIFICATION_CHANNELS.map((channel) => (
              <Checkbox
                key={channel}
                isChecked={isEnabled(type, channel)}
                isDisabled={saving === `${type}|${channel}`}
                onChange={() => void toggle(type, channel)}
                label={channel === "in_app" ? "In app" : channel}
              />
            ))}
          </Inline>
        ))}
      </Stack>
    </Box>
  );
}

/**
 * NotificationDelivery manages the external-channel plumbing:
 * the user's email/push contact addresses and the delivery queue
 * history (pending, sent, failed, dead) for email and push.
 */
function NotificationDelivery() {
  const contacts = useApiList(`${NOTIFICATIONS}/contacts`);
  const deliveries = useApiList(`${NOTIFICATIONS}/deliveries?limit=25`);
  const [addresses, setAddresses] = useState({ email: "", push: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState("");

  // Pre-fill inputs once contacts load.
  React.useEffect(() => {
    if (contacts.items.length === 0) return;
    setAddresses((current) => {
      const next = { ...current };
      for (const c of contacts.items) {
        if (c.channel === "email" || c.channel === "push") {
          next[c.channel] = c.address;
        }
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contacts.items]);

  async function saveContact(channel) {
    const address = (addresses[channel] || "").trim();
    if (!address) {
      setError(`Enter a ${channel === "email" ? "email address" : "push token"} first.`);
      return;
    }
    setBusy(channel);
    setError("");
    setSaved("");
    try {
      await apiRequest(`${NOTIFICATIONS}/contacts`, {
        method: "PUT",
        body: { channel, address },
      });
      setSaved(`${channel === "email" ? "Email" : "Push"} contact saved.`);
      contacts.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <Stack space="space.200">
      <Box xcss={softPanelStyles}>
        <Stack space="space.150">
          <Text size="small" weight="semibold">
            Delivery contacts
          </Text>
          <Text size="small" color="color.text.subtle">
            External notifications are delivered to these addresses.
            Delivery requires the backend email/push provider to be
            configured.
          </Text>
          {error ? (
            <SectionMessage appearance="error">{error}</SectionMessage>
          ) : null}
          {saved ? (
            <SectionMessage appearance="success">{saved}</SectionMessage>
          ) : null}
          <Field label="Email address">
            <Textfield
              type="email"
              placeholder="you@club.com"
              value={addresses.email}
              onChange={(e) =>
                setAddresses((v) => ({ ...v, email: e.target.value }))
              }
            />
          </Field>
          <Inline space="space.100">
            <Button
              appearance="primary"
              isDisabled={busy === "email"}
              onClick={() => void saveContact("email")}
            >
              {busy === "email" ? "Saving…" : "Save email"}
            </Button>
          </Inline>
          <Field label="Push token / device address">
            <Textfield
              placeholder="Device or push token"
              value={addresses.push}
              onChange={(e) =>
                setAddresses((v) => ({ ...v, push: e.target.value }))
              }
            />
          </Field>
          <Inline space="space.100">
            <Button
              appearance="primary"
              isDisabled={busy === "push"}
              onClick={() => void saveContact("push")}
            >
              {busy === "push" ? "Saving…" : "Save push"}
            </Button>
          </Inline>
        </Stack>
      </Box>

      <Box xcss={softPanelStyles}>
        <Stack space="space.150">
          <Text size="small" weight="semibold">
            Delivery history
          </Text>
          <LoadingOrError loading={deliveries.loading} error={deliveries.error} />
          {deliveries.items.length === 0 && !deliveries.loading ? (
            <Text size="small" color="color.text.subtle">
              No external deliveries yet.
            </Text>
          ) : null}
          {deliveries.items.map((d) => (
            <Inline
              key={d.id}
              space="space.100"
              alignBlock="center"
              shouldWrap
            >
              <StatusBadge status={d.status} />
              <Text size="small">{d.channel}</Text>
              <Text size="small" color="color.text.subtle">
                {safeText(d.destination || "no destination", 40)}
                {d.attempts ? ` · ${d.attempts} attempt${d.attempts === 1 ? "" : "s"}` : ""}
                {d.sentAt ? ` · sent ${formatDate(d.sentAt)}` : ""}
              </Text>
              {d.lastError ? (
                <Text size="small" color="color.text.danger">
                  {safeText(d.lastError, 80)}
                </Text>
              ) : null}
            </Inline>
          ))}
        </Stack>
      </Box>
    </Stack>
  );
}

function NotificationsPanel() {
  const inbox = useApiList(`${NOTIFICATIONS}?limit=50`);
  const [error, setError] = useState("");

  async function markRead(id) {
    try {
      await apiRequest(`${NOTIFICATIONS}/${encodeURIComponent(id)}/read`, { method: "POST", body: {} });
      inbox.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  async function markAll() {
    try {
      await apiRequest(`${NOTIFICATIONS}/read-all`, { method: "POST", body: {} });
      inbox.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  const unread = inbox.items.filter((n) => !n.readAt).length;

  return (
    <Panel
      title="Notifications"
      subtitle={`${unread} unread`}
      action={<Button appearance="subtle" onClick={markAll}>Mark all read</Button>}
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={inbox.loading} error={inbox.error} />
      <Stack space="space.100">
        {inbox.items.map((n) => (
          <Box key={n.id} xcss={softPanelStyles}>
            <Inline spread="space-between" alignBlock="center">
              <Stack space="space.050">
                <Text size="small" weight={n.readAt ? "regular" : "semibold"}>
                  {safeText(n.title, 80)}
                </Text>
                {n.body ? (
                  <Text size="small" color="color.text.subtle">{safeText(n.body, 120)}</Text>
                ) : null}
              </Stack>
              {!n.readAt ? (
                <Button appearance="subtle" onClick={() => markRead(n.id)}>Read</Button>
              ) : (
                <StatusBadge status="read" />
              )}
            </Inline>
          </Box>
        ))}
      </Stack>
      <NotificationPreferences />
      <NotificationDelivery />
    </Panel>
  );
}

/**
 * DocumentDownload fetches a short-lived signed URL on demand and
 * renders a real link so the file opens in a new tab - the signed
 * URL itself is never shown to the user.
 */
function DocumentDownload({ id, setError, children }) {
  const [url, setUrl] = useState(null);
  const [busy, setBusy] = useState(false);

  async function fetchUrl() {
    setBusy(true);
    try {
      const res = await apiRequest(
        `${DOCUMENTS}/${encodeURIComponent(id)}/download`,
      );
      const signed = res?.data?.url;
      if (signed) {
        setUrl(signed);
      } else {
        setError("No download URL returned.");
      }
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  if (url) {
    return (
      <Link href={url} openNewTab>
        {children || "Open document"}
      </Link>
    );
  }
  return (
    <Button appearance="subtle" isDisabled={busy} onClick={fetchUrl}>
      {busy ? "Preparing…" : children || "Download"}
    </Button>
  );
}

function DocumentsPanel() {
  const [classFilter, setClassFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const query =
    `${DOCUMENTS}?pageSize=50` +
    (classFilter ? `&classification=${encodeURIComponent(classFilter)}` : "") +
    (categoryFilter.trim() ? `&category=${encodeURIComponent(categoryFilter.trim())}` : "");
  const docs = useApiList(query);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  return (
    <Panel
      title="Documents"
      subtitle="Shared document register with version history and classification controls. For drag-and-drop uploads with progress, open the MATCHDAY OS Documents page under Jira admin - downloads use short-lived signed URLs and storage keys are never exposed."
    >
      {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}
      <LoadingOrError loading={docs.loading} error={docs.error} />
      <Inline shouldWrap space="space.100" alignBlock="center">
        <Box xcss={{ minWidth: "140px" }}>
          <Select
            options={[{ label: "All classifications", value: "" }, ...DOCUMENT_CLASSIFICATIONS.map((c) => ({ label: c, value: c }))]}
            value={optionValue([{ label: "All classifications", value: "" }, ...DOCUMENT_CLASSIFICATIONS.map((c) => ({ label: c, value: c }))], classFilter)}
            onChange={(e) => setClassFilter((e?.value ?? ""))}
          />
        </Box>
        <Box xcss={{ minWidth: "160px" }}>
          <Textfield placeholder="Filter by category…" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} />
        </Box>
      </Inline>
      <Stack space="space.100">
        {docs.items.map((d) => (
          <DocumentRow
            key={d.id}
            doc={d}
            expanded={expandedId === d.id}
            onToggle={() => setExpandedId(expandedId === d.id ? null : d.id)}
            setError={setError}
            onChanged={() => docs.reload()}
          />
        ))}
      </Stack>
    </Panel>
  );
}

/** One register row plus its expandable history/version/edit panel. */
function DocumentRow({ doc, expanded, onToggle, setError, onChanged }) {
  return (
    <Box xcss={softPanelStyles}>
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Stack space="space.050">
          <Inline space="space.100" alignBlock="center">
            <Text size="small" weight="semibold">
              {safeText(doc.title, 80)}{doc.version > 1 ? ` (v${doc.version})` : ""}
            </Text>
            {doc.classification === "confidential" || doc.classification === "restricted" ? (
              <Lozenge appearance="warning">{doc.classification}</Lozenge>
            ) : null}
          </Inline>
          <Text size="small" color="color.text.subtle">
            {doc.category || "uncategorised"} · {doc.classification}
            {doc.contentType ? ` · ${doc.contentType}` : ""}
            {doc.sizeBytes ? ` · ${formatBytes(doc.sizeBytes)}` : ""}
          </Text>
        </Stack>
        <Inline space="space.050" alignBlock="center">
          <StatusBadge status={doc.classification} />
          <DocumentDownload id={doc.id} setError={setError}>Download</DocumentDownload>
          <Button appearance="subtle" onClick={onToggle}>{expanded ? "Hide" : "Manage"}</Button>
        </Inline>
      </Inline>
      {expanded ? (
        <DocumentDetail doc={doc} setError={setError} onChanged={onChanged} />
      ) : null}
    </Box>
  );
}

/** Version history and metadata controls. Uploads live on the
 *  Custom UI Documents page (Jira admin) which has a real file
 *  picker; this panel keeps the register view, edits and signed
 *  downloads. */
function DocumentDetail({ doc, onChanged, setError }) {
  const versions = useApiList(`${DOCUMENTS}/${encodeURIComponent(doc.id)}/versions`);
  const [mode, setMode] = useState(""); // "" | "edit"
  const [editForm, setEditForm] = useState({
    title: doc.title, category: doc.category || "", classification: doc.classification,
  });

  async function saveEdit() {
    setError("");
    try {
      await apiRequest(`${DOCUMENTS}/${encodeURIComponent(doc.id)}`, {
        method: "PATCH",
        body: {
          title: editForm.title.trim() || undefined,
          category: editForm.category.trim() || null,
          classification: editForm.classification || undefined,
        },
      });
      setMode("");
      onChanged();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  return (
    <Stack space="space.150">
      <Inline space="space.100">
        <Text size="small" color="color.text.subtle">
          Upload a new version from the MATCHDAY OS Documents page (Jira admin).
        </Text>
        <Button appearance="subtle" onClick={() => setMode(mode === "edit" ? "" : "edit")}>
          {mode === "edit" ? "Close editor" : "Edit details"}
        </Button>
      </Inline>
      {mode === "edit" ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.100">
            <Inline shouldWrap space="space.100">
              <Box xcss={{ flexGrow: 1, minWidth: "160px" }}>
                <Field label="Title">
                  <Textfield value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                </Field>
              </Box>
              <Box xcss={{ flexGrow: 1, minWidth: "140px" }}>
                <Field label="Category">
                  <Textfield value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "140px" }}>
                <Field label="Classification">
                  <Select
                    options={DOCUMENT_CLASSIFICATIONS.map((c) => ({ label: c, value: c }))}
                    value={optionValue(DOCUMENT_CLASSIFICATIONS.map((c) => ({ label: c, value: c })), editForm.classification)}
                    onChange={(e) => setEditForm({ ...editForm, classification: (e?.value ?? "") })}
                  />
                </Field>
              </Box>
            </Inline>
            <Inline space="space.100">
              <Button appearance="primary" onClick={saveEdit}>Save</Button>
            </Inline>
          </Stack>
        </Box>
      ) : null}
      <Stack space="space.050">
        <Text size="small" weight="semibold" color="color.text.subtle">Version history</Text>
        <LoadingOrError loading={versions.loading} error={versions.error} />
        {versions.items.map((v) => (
          <Inline key={v.id} spread="space-between" alignBlock="center">
            <Text size="small" color="color.text.subtle">
              v{v.version} · {formatDate(v.createdAt || v.created_at)}
              {v.sizeBytes ? ` · ${formatBytes(v.sizeBytes)}` : ""}
              {v.id === doc.id ? " · current" : ""}
            </Text>
            <DocumentDownload id={v.id} setError={setError}>Download</DocumentDownload>
          </Inline>
        ))}
      </Stack>
    </Stack>
  );
}

/**
 * ApprovalsPanel is the shared approval inbox. Approvals created
 * under a multi-stage policy carry step instances; expanding a row
 * loads the chain (GET /approvals/:id/steps) and decisions are
 * recorded per step. Steps sharing a stepOrder form a parallel
 * group - only the earliest undecided group is actionable, and a
 * step pinned to a specific approver rejects decisions from anyone
 * else (the backend enforces this).
 */
function ApprovalsPanel({ roles }) {
  const [statusFilter, setStatusFilter] = useState("pending");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [chains, setChains] = useState({});
  const approvals = useApiList(`${APPROVALS}?pageSize=100`);
  const rows = approvals.items.filter((a) => !statusFilter || a.status === statusFilter);

  async function request() {
    if (!title.trim()) return;
    setError("");
    try {
      await apiRequest(APPROVALS, { method: "POST", body: { title: title.trim() } });
      setTitle("");
      approvals.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  async function toggleChain(approval) {
    if (openId === approval.id) {
      setOpenId(null);
      return;
    }
    setOpenId(approval.id);
    if (chains[approval.id]) return;
    setChains((prev) => ({
      ...prev,
      [approval.id]: { loading: true, error: "" },
    }));
    try {
      const payload = await apiRequest(
        `${APPROVALS}/${encodeURIComponent(approval.id)}/steps`,
      );
      setChains((prev) => ({
        ...prev,
        [approval.id]: {
          loading: false,
          error: "",
          ...(payload?.data || {}),
        },
      }));
    } catch (err) {
      setChains((prev) => ({
        ...prev,
        [approval.id]: { loading: false, error: normaliseError(err) },
      }));
    }
  }

  async function decide(id, action, stepId) {
    setError("");
    try {
      await apiRequest(`${APPROVALS}/${encodeURIComponent(id)}/${action}`, {
        method: "POST",
        body: stepId ? { stepId } : {},
      });
      setChains((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      approvals.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  /** Steps in the earliest undecided group are the only decidable ones. */
  function actionableSteps(steps) {
    const pending = (steps || []).filter((s) => s.status === "pending");
    if (pending.length === 0) return [];
    const earliest = Math.min(...pending.map((s) => s.stepOrder));
    return pending.filter((s) => s.stepOrder === earliest);
  }

  return (
    <Panel
      title="Approvals"
      subtitle="The shared approval engine used by finance, transfers, contracts and discipline workflows."
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={approvals.loading} error={approvals.error} />
      <Inline shouldWrap space="space.100" alignBlock="end">
        <Box xcss={{ flexGrow: 1, minWidth: "200px" }}>
          <Textfield placeholder="New approval request…" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Box>
        <Button appearance="primary" isDisabled={!title.trim()} onClick={request}>Request</Button>
        <Select
          options={["", "pending", "approved", "rejected", "cancelled"].map((s) => ({
            label: s || "All statuses", value: s,
          }))}
          value={optionValue(["", "pending", "approved", "rejected", "cancelled"].map((s) => ({
            label: s || "All statuses", value: s,
          })), statusFilter)}
          onChange={(e) => setStatusFilter((e?.value ?? ""))}
        />
      </Inline>
      <Stack space="space.100">
        {rows.map((a) => {
          const chain = chains[a.id];
          const steps = chain?.steps ?? [];
          const decisions = chain?.decisions ?? [];
          const actionable = a.status === "pending" ? actionableSteps(steps) : [];
          const hasChain = steps.length > 0;
          return (
            <Box key={a.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center" shouldWrap>
                <Stack space="space.050">
                  <Text size="small" weight="semibold">{safeText(a.title, 80)}</Text>
                  <Text size="small" color="color.text.subtle">
                    {a.sourceModule ? `${a.sourceModule} · ` : ""}
                    {formatDate(a.createdAt)}
                    {a.decisionNotes ? ` · ${safeText(a.decisionNotes, 60)}` : ""}
                    {hasChain ? ` · ${steps.length} step(s)` : ""}
                  </Text>
                </Stack>
                <Inline space="space.050" alignBlock="center">
                  <StatusBadge status={a.status} />
                  {hasChain || a.status === "pending" ? (
                    <Button
                      appearance="subtle"
                      onClick={() => void toggleChain(a)}
                    >
                      {openId === a.id ? "Hide chain" : "Chain"}
                    </Button>
                  ) : null}
                  {/* Single-stage approvals decide directly; policy
                      approvals must go through their step chain. */}
                  {a.status === "pending" && !a.policyId ? (
                    <>
                      <Button appearance="primary" onClick={() => decide(a.id, "approve")}>Approve</Button>
                      <Button appearance="subtle" onClick={() => decide(a.id, "reject")}>Reject</Button>
                    </>
                  ) : null}
                </Inline>
              </Inline>

              {openId === a.id ? (
                <Stack space="space.100">
                  {chain?.loading ? (
                    <Text size="small" color="color.text.subtle">Loading approval chain…</Text>
                  ) : chain?.error ? (
                    <SectionMessage appearance="warning">{chain.error}</SectionMessage>
                  ) : hasChain ? (
                    <Stack space="space.050">
                      {[...steps]
                        .sort((x, y) => x.stepOrder - y.stepOrder)
                        .map((step) => {
                          const isActionable = actionable.some((s) => s.id === step.id);
                          const stepDecisions = decisions.filter((d) => d.stepId === step.id);
                          return (
                            <Inline
                              key={step.id}
                              spread="space-between"
                              alignBlock="center"
                              shouldWrap
                            >
                              <Stack space="space.050">
                                <Text size="small">
                                  {step.stepOrder + 1}. {safeText(step.name, 60)}
                                  {step.requiredApprovals > 1
                                    ? ` (${stepDecisions.filter((d) => d.decision === "approved").length}/${step.requiredApprovals} approvals)`
                                    : ""}
                                </Text>
                                {stepDecisions.length > 0 ? (
                                  <Text size="small" color="color.text.subtle">
                                    {stepDecisions
                                      .map((d) => `${d.decision} by ${safeText(d.decidedByUserId ?? "unknown", 12)}`)
                                      .join(" · ")}
                                  </Text>
                                ) : null}
                              </Stack>
                              <Inline space="space.050" alignBlock="center">
                                <StatusBadge status={step.status} />
                                {isActionable ? (
                                  <>
                                    <Button
                                      appearance="primary"
                                      onClick={() => decide(a.id, "approve", step.id)}
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      appearance="subtle"
                                      onClick={() => decide(a.id, "reject", step.id)}
                                    >
                                      Reject
                                    </Button>
                                  </>
                                ) : null}
                              </Inline>
                            </Inline>
                          );
                        })}
                    </Stack>
                  ) : (
                    <Text size="small" color="color.text.subtle">
                      Single-stage approval - use the approve/reject actions above.
                    </Text>
                  )}
                </Stack>
              ) : null}
            </Box>
          );
        })}
      </Stack>
    </Panel>
  );
}

const AUDIT_PAGE_SIZE = 50;

function AuditPanel() {
  const [filters, setFilters] = useState({
    action: "",
    actorId: "",
    resourceType: "",
    resourceId: "",
    from: "",
    to: "",
  });
  const [applied, setApplied] = useState(filters);
  const [cursors, setCursors] = useState([null]); // stack; index = page
  const [pageIndex, setPageIndex] = useState(0);
  const [rows, setRows] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function auditQuery(cursor) {
    const params = new URLSearchParams();
    params.set("limit", String(AUDIT_PAGE_SIZE));
    for (const [key, value] of Object.entries(applied)) {
      if (value.trim()) params.set(key, value.trim());
    }
    if (cursor) params.set("cursor", cursor);
    return `${AUDIT}?${params.toString()}`;
  }

  async function load(cursor, newCursors, newIndex) {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest(auditQuery(cursor));
      const payload = res?.data !== undefined ? res : res;
      const items = Array.isArray(payload?.data)
        ? payload.data
        : extractCollection(payload).items;
      setRows(items);
      const metaCursor = payload?.meta?.nextCursor ?? null;
      setNextCursor(metaCursor);
      setCursors(newCursors);
      setPageIndex(newIndex);
    } catch (err) {
      setError(normaliseError(err));
      setRows([]);
      setNextCursor(null);
    } finally {
      setLoading(false);
    }
  }

  // Initial load + reload whenever applied filters change.
  React.useEffect(() => {
    setCursors([null]);
    setPageIndex(0);
    void load(null, [null], 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(applied)]);

  function applyFilters() {
    setApplied({ ...filters });
  }

  function nextPage() {
    if (!nextCursor) return;
    const newCursors = [...cursors.slice(0, pageIndex + 1), nextCursor];
    void load(nextCursor, newCursors, pageIndex + 1);
  }

  function prevPage() {
    if (pageIndex === 0) return;
    const prevCursor = cursors[pageIndex - 1] ?? null;
    void load(prevCursor, cursors, pageIndex - 1);
  }

  return (
    <Panel
      title="Audit trail"
      subtitle="Shared audit events across all modules. Confidential payloads are redacted server-side."
    >
      <Stack space="space.150">
        <Inline shouldWrap space="space.150" alignBlock="end">
          <Box xcss={{ minWidth: "140px" }}>
            <Field label="Action">
              <Textfield
                value={filters.action}
                placeholder="e.g. documents.upload"
                onChange={(e) =>
                  setFilters((f) => ({ ...f, action: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "140px" }}>
            <Field label="Actor ID">
              <Textfield
                value={filters.actorId}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, actorId: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "140px" }}>
            <Field label="Resource type">
              <Textfield
                value={filters.resourceType}
                placeholder="e.g. documents"
                onChange={(e) =>
                  setFilters((f) => ({ ...f, resourceType: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "140px" }}>
            <Field label="Resource ID">
              <Textfield
                value={filters.resourceId}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, resourceId: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "130px" }}>
            <Field label="From">
              <Textfield
                type="date"
                value={filters.from}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, from: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "130px" }}>
            <Field label="To">
              <Textfield
                type="date"
                value={filters.to}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, to: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Button appearance="primary" onClick={applyFilters}>
            Apply
          </Button>
        </Inline>

        {error ? (
          <SectionMessage appearance="error">{error}</SectionMessage>
        ) : null}
        {loading ? <LoadingOrError loading /> : null}

        {!loading && rows.length === 0 && !error ? (
          <Text color="color.text.subtle" size="small">
            No audit events match these filters.
          </Text>
        ) : null}

        <Stack space="space.100">
          {rows.map((e, i) => (
            <Box key={e.id || i} xcss={softPanelStyles}>
              <Text size="small" weight="semibold">
                {safeText(e.action, 80)}
              </Text>
              <Text size="small" color="color.text.subtle">
                {e.resource_type}{" "}
                {e.resource_id ? `· ${safeText(e.resource_id, 12)}` : ""}
                {e.actor_user_id
                  ? ` · actor ${safeText(e.actor_user_id, 12)}`
                  : ""}{" "}
                · {formatDate(e.created_at || e.createdAt)}
              </Text>
            </Box>
          ))}
        </Stack>

        <Inline space="space.100" alignBlock="center">
          <Button
            appearance="subtle"
            isDisabled={pageIndex === 0 || loading}
            onClick={prevPage}
          >
            ← Previous
          </Button>
          <Text size="small" color="color.text.subtle">
            Page {pageIndex + 1}
          </Text>
          <Button
            appearance="subtle"
            isDisabled={!nextCursor || loading}
            onClick={nextPage}
          >
            Next →
          </Button>
        </Inline>
      </Stack>
    </Panel>
  );
}
