import React, { useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  ProgressBar,
  SectionMessage,
  Select,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest, extractCollection } from "../../api";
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
  const tasks = useApiList(`${TASKS}?pageSize=100`);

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
          assigneeUserId: assignee.trim() || undefined,
          dueOn: dueOn || undefined,
        },
      });
      setTitle("");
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

  return (
    <Panel
      title="Task inbox"
      subtitle="Club-wide tasks projected from every department. Completing a task requires its dependencies to be finished first."
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={tasks.loading} error={tasks.error} />

      <Inline shouldWrap space="space.100" alignBlock="end">
        <Box style={{ flex: 1, minWidth: 200 }}>
          <Textfield
            placeholder="New task title…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Box>
        <Box style={{ minWidth: 160 }}>
          <Textfield
            placeholder="Assignee user id (optional)"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
        </Box>
        <Box style={{ minWidth: 140 }}>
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
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      />

      <Stack space="space.100">
        {rows.slice(0, 25).map((t) => (
          <Box key={t.id} xcss={softPanelStyles}>
            <Inline spread="space-between" alignBlock="center" shouldWrap>
              <Stack space="space.050">
                <Text size="small" weight="semibold">{safeText(t.title, 80)}</Text>
                <Text size="small" color="color.text.subtle">
                  {t.priority !== "normal" ? `${t.priority} · ` : ""}
                  {t.dueOn ? `due ${formatDate(t.dueOn)} · ` : ""}
                  {t.sourceModule ? `${t.sourceModule}` : "manual"}
                  {t.dependsOn?.length ? ` · ${t.dependsOn.length} dependency(ies)` : ""}
                </Text>
              </Stack>
              <Inline space="space.050" alignBlock="center">
                <StatusBadge status={t.status} />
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
          </Box>
        ))}
        {rows.length === 0 && !tasks.loading ? (
          <Text color="color.text.subtle" size="small">No tasks.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}

function CalendarPanel() {
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [eventType, setEventType] = useState("other");
  const [error, setError] = useState("");
  const now = new Date();
  const from = new Date(now.getTime() - 30 * 86400_000).toISOString();
  const to = new Date(now.getTime() + 90 * 86400_000).toISOString();
  const events = useApiList(`/shared/calendar?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

  async function create() {
    if (!title.trim() || !startsAt) return;
    setError("");
    try {
      await apiRequest(CALENDAR, {
        method: "POST",
        body: { title: title.trim(), eventType, startsAt: new Date(startsAt).toISOString() },
      });
      setTitle("");
      setStartsAt("");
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
    <Panel title="Club calendar" subtitle="Fixtures, meetings, governance and maintenance entries in one timeline.">
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={events.loading} error={events.error} />
      <Inline shouldWrap space="space.100" alignBlock="end">
        <Box style={{ flex: 1, minWidth: 180 }}>
          <Textfield placeholder="Event title…" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Box>
        <Box style={{ minWidth: 160 }}>
          <Textfield placeholder="Starts (YYYY-MM-DD)" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </Box>
        <Select
          options={["other", "meeting", "fixture", "governance", "maintenance"].map((t) => ({ label: t, value: t }))}
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
        />
        <Button appearance="primary" isDisabled={!title.trim() || !startsAt} onClick={create}>
          Add
        </Button>
      </Inline>
      <Stack space="space.100">
        {events.items.map((ev) => (
          <Box key={ev.id} xcss={softPanelStyles}>
            <Inline spread="space-between" alignBlock="center">
              <Stack space="space.050">
                <Text size="small" weight="semibold">{safeText(ev.title, 80)}</Text>
                <Text size="small" color="color.text.subtle">
                  {ev.eventType} · {formatDate(ev.startsAt)}
                  {ev.location ? ` · ${safeText(ev.location, 40)}` : ""}
                </Text>
              </Stack>
              <Inline space="space.050" alignBlock="center">
                <StatusBadge status={ev.status} />
                {ev.status !== "cancelled" ? (
                  <Button appearance="subtle" onClick={() => cancel(ev.id)}>Cancel</Button>
                ) : null}
              </Inline>
            </Inline>
          </Box>
        ))}
      </Stack>
    </Panel>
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
    </Panel>
  );
}

function DocumentsPanel() {
  const docs = useApiList(`${DOCUMENTS}?pageSize=50`);
  const [error, setError] = useState("");

  async function download(id) {
    try {
      const res = await apiRequest(`${DOCUMENTS}/${encodeURIComponent(id)}/download`);
      const url = res?.data?.url;
      if (url) {
        // Forge UI Kit cannot open arbitrary URLs directly; surface
        // the signed URL for the user to copy.
        setError("");
        window.prompt?.("Document download URL", url);
      }
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  return (
    <Panel title="Documents" subtitle="Shared document register. Downloads use short-lived signed URLs; storage keys are never exposed.">
      {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}
      <LoadingOrError loading={docs.loading} error={docs.error} />
      <Stack space="space.100">
        {docs.items.map((d) => (
          <Box key={d.id} xcss={softPanelStyles}>
            <Inline spread="space-between" alignBlock="center">
              <Stack space="space.050">
                <Text size="small" weight="semibold">
                  {safeText(d.title, 80)}{d.version > 1 ? ` (v${d.version})` : ""}
                </Text>
                <Text size="small" color="color.text.subtle">
                  {d.category || "uncategorised"} · {d.classification}
                  {d.contentType ? ` · ${d.contentType}` : ""}
                </Text>
              </Stack>
              <Inline space="space.050" alignBlock="center">
                <StatusBadge status={d.classification} />
                <Button appearance="subtle" onClick={() => download(d.id)}>Download</Button>
              </Inline>
            </Inline>
          </Box>
        ))}
      </Stack>
    </Panel>
  );
}

function ApprovalsPanel({ roles }) {
  const [statusFilter, setStatusFilter] = useState("pending");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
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

  async function decide(id, action) {
    setError("");
    try {
      await apiRequest(`${APPROVALS}/${encodeURIComponent(id)}/${action}`, { method: "POST", body: {} });
      approvals.reload();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  return (
    <Panel
      title="Approvals"
      subtitle="The shared approval engine used by finance, transfers, contracts and discipline workflows."
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={approvals.loading} error={approvals.error} />
      <Inline shouldWrap space="space.100" alignBlock="end">
        <Box style={{ flex: 1, minWidth: 200 }}>
          <Textfield placeholder="New approval request…" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Box>
        <Button appearance="primary" isDisabled={!title.trim()} onClick={request}>Request</Button>
        <Select
          options={["", "pending", "approved", "rejected", "cancelled"].map((s) => ({
            label: s || "All statuses", value: s,
          }))}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        />
      </Inline>
      <Stack space="space.100">
        {rows.map((a) => (
          <Box key={a.id} xcss={softPanelStyles}>
            <Inline spread="space-between" alignBlock="center" shouldWrap>
              <Stack space="space.050">
                <Text size="small" weight="semibold">{safeText(a.title, 80)}</Text>
                <Text size="small" color="color.text.subtle">
                  {a.sourceModule ? `${a.sourceModule} · ` : ""}
                  {formatDate(a.createdAt)}
                  {a.decisionNotes ? ` · ${safeText(a.decisionNotes, 60)}` : ""}
                </Text>
              </Stack>
              <Inline space="space.050" alignBlock="center">
                <StatusBadge status={a.status} />
                {a.status === "pending" ? (
                  <>
                    <Button appearance="primary" onClick={() => decide(a.id, "approve")}>Approve</Button>
                    <Button appearance="subtle" onClick={() => decide(a.id, "reject")}>Reject</Button>
                  </>
                ) : null}
              </Inline>
            </Inline>
          </Box>
        ))}
      </Stack>
    </Panel>
  );
}

function AuditPanel() {
  const audit = useApiList(`${AUDIT}?limit=100`);

  return (
    <Panel title="Audit trail" subtitle="Shared audit events across all modules. Confidential payloads are redacted server-side.">
      <LoadingOrError loading={audit.loading} error={audit.error} />
      <Stack space="space.100">
        {audit.items.slice(0, 30).map((e, i) => (
          <Box key={e.id || i} xcss={softPanelStyles}>
            <Text size="small" weight="semibold">{safeText(e.action, 80)}</Text>
            <Text size="small" color="color.text.subtle">
              {e.resource_type} {e.resource_id ? `· ${safeText(e.resource_id, 12)}` : ""} · {formatDate(e.created_at || e.createdAt)}
            </Text>
          </Box>
        ))}
      </Stack>
    </Panel>
  );
}
