import React, { useEffect, useMemo, useRef, useState } from "react";
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  Heading,
  Inline,
  Label,
  Lozenge,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
  TextArea,
  Textfield,
  xcss,
} from "@forge/react";

import {
  apiRequest,
  extractCollection,
  setActiveClubId,
  toQueryString,
} from "./api";

import {
  NAV_GROUPS,
  WORKSPACE_MODULES,
} from "./feature-catalog";

import PageRouter from "./components/navigation/PageRouter";

const API = {
  bootstrap: "/forge/bootstrap",
  kpis: "/modules/club-command-centre/kpis?page=1&pageSize=25",
  notifications: "/modules/club-command-centre/notifications?status=unread&page=1&pageSize=25",
  calendar: "/modules/club-command-centre/calendar-events?page=1&pageSize=25",
  briefings: "/modules/club-command-centre/briefings?page=1&pageSize=25",
  reports: "/modules/club-command-centre/reports?page=1&pageSize=25",
  widgets: "/modules/club-command-centre/widgets?page=1&pageSize=25",
  players: "/modules/squad-player-coordination/players?page=1&pageSize=25",
  fixtures: "/modules/fixture-matchweek-manager/fixtures?page=1&pageSize=25",
  injuries: "/modules/injury-management-rehabilitation/injuries?page=1&pageSize=25",
  suspensions: "/modules/suspension-player-eligibility-management/suspensions?page=1&pageSize=25",
  departments: "/modules/department-management/departments?page=1&pageSize=25",
  sessions: "/modules/coaching-training-management/sessions?page=1&pageSize=25",
};

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const softPanelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.200",
});

// Generic cross-module views deliberately use an allowlist rather than
// displaying arbitrary backend fields. This avoids surfacing free-text notes,
// contact details, confidential medical/welfare content or financial terms.
const SAFE_FIELD_PRIORITY = [
  "title",
  "name",
  "displayName",
  "firstName",
  "lastName",
  "metricKey",
  "status",
  "severity",
  "priority",
  "category",
  "type",
  "role",
  "departmentName",
  "teamName",
  "playerName",
  "position",
  "ageGroup",
  "jerseyNumber",
  "competitionName",
  "venue",
  "startsAt",
  "endsAt",
  "startDate",
  "endDate",
  "briefingDate",
  "occurredAt",
  "dueAt",
  "currentValue",
  "targetValue",
  "period",
  "reportType",
  "widgetType",
  "createdAt",
  "updatedAt",
  "id",
];

const SENSITIVE_KEY = /(secret|token|password|email|phone|address|dateOfBirth|birthDate|diagnos|clinical|medicalNote|treatmentNote|counsell|counsel|grievance|safeguard|whistle|bank|salary|wage|contractValue|financialDetail|private|guardian|contact|ipAddress|signature|payload|rawBody|documentUrl|downloadUrl)/i;

function safeText(value, maxLength = 84) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return Number.isFinite(value) ? value.toLocaleString() : "—";
  if (Array.isArray(value)) return value.map((item) => safeText(item, 30)).join(", ");
  if (typeof value === "object") return "—";

  const text = String(value);
  if (/^(\d{4}-\d{2}-\d{2}T)/.test(text)) {
    const date = new Date(text);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
  }
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function statusAppearance(status) {
  const value = String(status || "").toLowerCase();
  if (["active", "approved", "completed", "published", "paid", "clear", "eligible", "resolved"].includes(value)) return "success";
  if (["pending", "requested", "in_progress", "in-progress", "draft", "scheduled", "awaiting_review"].includes(value)) return "warning";
  if (["rejected", "failed", "blocked", "cancelled", "expired", "ineligible", "critical"].includes(value)) return "danger";
  if (["warning", "overdue", "restricted"].includes(value)) return "warning";
  return "neutral";
}

function displayFieldValue(key, value) {
  if (SENSITIVE_KEY.test(key)) return null;
  if (typeof value === "object" && value !== null) return null;
  if (key.toLowerCase() === "id" && typeof value === "string" && value.length > 18) {
    return `${value.slice(0, 8)}…${value.slice(-4)}`;
  }
  return safeText(value);
}

function getSafeColumns(items, limit = 5) {
  if (!items.length) return [];
  const available = new Set();
  items.slice(0, 20).forEach((item) => {
    if (item && typeof item === "object") {
      Object.keys(item).forEach((key) => {
        if (
          SAFE_FIELD_PRIORITY.includes(key) &&
          !SENSITIVE_KEY.test(key) &&
          displayFieldValue(key, item[key]) !== null
        ) {
          available.add(key);
        }
      });
    }
  });

  return SAFE_FIELD_PRIORITY
    .filter((key) => available.has(key))
    .slice(0, limit);
}

function DataTable({ items = [], loading = false, emptyText = "No records to display.", caption = "Records", preferredKeys, onSelect, renderAction }) {
  const columns = preferredKeys
    ? preferredKeys.filter((key) => items.some((item) => item && item[key] !== undefined && !SENSITIVE_KEY.test(key))).slice(0, 6)
    : getSafeColumns(items, 6);

  if (!columns.length) {
    const message = loading
      ? "Loading records…"
      : items.length > 0
        ? "Records were returned, but this general view intentionally hides their fields. Open the dedicated workspace for an authorised, purpose-built view."
        : emptyText;
    return (
      <Box xcss={softPanelStyles}>
        <Text color="color.text.subtle">{message}</Text>
      </Box>
    );
  }

  const head = {
    cells: [
      ...columns.map((key) => ({
        key,
        content: key === "id" ? "Reference" : key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()),
        isSortable: true,
        shouldTruncate: true,
      })),
      ...((onSelect || renderAction) ? [{ key: "actions", content: "Actions" }] : []),
    ],
  };

  const rows = items.map((item, index) => ({
    key: String(item.id || item.reference || index),
    cells: [
      ...columns.map((key) => {
        const value = displayFieldValue(key, item?.[key]);
        if (key.toLowerCase() === "status" && value && value !== "—") {
          return {
            key: String(value),
            content: <Lozenge appearance={statusAppearance(value)}>{value}</Lozenge>,
          };
        }
        return {
          key: value === null ? "" : String(value),
          content: <Text size="small">{value ?? "—"}</Text>,
        };
      }),
      ...((onSelect || renderAction) ? [{
        key: "actions",
        content: (
          <Inline space="space.050">
            {onSelect ? <Button appearance="subtle" onClick={() => onSelect(item)}>View</Button> : null}
            {renderAction ? renderAction(item) : null}
          </Inline>
        ),
      }] : []),
    ],
  }));

  return (
    <DynamicTable
      caption={caption}
      head={head}
      rows={rows}
      rowsPerPage={8}
      isLoading={loading}
      emptyView={emptyText}
      isFixedSize
    />
  );
}

function MetricCard({ label, value, note, appearance = "default" }) {
  return (
    <Box xcss={panelStyles}>
      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center">
          <Text color="color.text.subtle" size="small" weight="semibold">{label}</Text>
          {appearance === "success" ? <Lozenge appearance="success">Live</Lozenge> : null}
        </Inline>
        <Heading as="h2">{value === null || value === undefined ? "—" : String(value)}</Heading>
        <Text color="color.text.subtle" size="small">{note}</Text>
      </Stack>
    </Box>
  );
}

function SmallList({ title, items, emptyText, primaryKey, secondaryKey, renderAction }) {
  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Heading as="h3">{title}</Heading>
        {items.length === 0 ? (
          <Text color="color.text.subtle" size="small">{emptyText}</Text>
        ) : (
          items.slice(0, 5).map((item, index) => (
            <Box key={String(item.id || index)} xcss={softPanelStyles}>
              <Stack space="space.050">
                <Inline spread="space-between" alignBlock="center">
                  <Text weight="semibold">{safeText(item[primaryKey] || item.name || item.title || "Untitled record", 54)}</Text>
                  {item.status ? <Lozenge appearance={statusAppearance(item.status)}>{safeText(item.status, 20)}</Lozenge> : null}
                </Inline>
                {renderAction ? renderAction(item) : null}
                {secondaryKey && item[secondaryKey] ? <Text size="small" color="color.text.subtle">{safeText(item[secondaryKey], 72)}</Text> : null}
                <Text size="small" color="color.text.subtle">{safeText(item.startsAt || item.briefingDate || item.createdAt || item.updatedAt || "", 48)}</Text>
              </Stack>
            </Box>
          ))
        )}
      </Stack>
    </Box>
  );
}

function normaliseError(error) {
  if (error?.status === 401) return "Your Forge session could not be verified. Refresh Jira and reopen MATCHDAY OS.";
  if (error?.status === 403) return "Your MATCHDAY OS account does not have permission to access this information.";
  if (error?.status === 404) return "This backend resource is not available at the requested endpoint.";
  if (error?.status >= 500) return "The backend encountered an error. Check the backend logs and try again.";
  return error?.message || "An unexpected error occurred.";
}

function toISODate(value) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function createFormDefinition(type) {
  const definitions = {
    kpis: {
      title: "Create KPI",
      fields: [
        { name: "name", label: "KPI name", required: true },
        { name: "metricKey", label: "Metric key", required: true },
        { name: "targetValue", label: "Target value", type: "number" },
        { name: "currentValue", label: "Current value", type: "number" },
        { name: "period", label: "Reporting period" },
      ],
      build(values) {
        return {
          name: values.name.trim(),
          metricKey: values.metricKey.trim(),
          ...(values.targetValue !== "" ? { targetValue: Number(values.targetValue) } : {}),
          ...(values.currentValue !== "" ? { currentValue: Number(values.currentValue) } : {}),
          ...(values.period ? { period: values.period.trim() } : {}),
        };
      },
    },
    "calendar-events": {
      title: "Create calendar event",
      fields: [
        { name: "title", label: "Event title", required: true },
        { name: "startsAt", label: "Starts at", type: "datetime-local", required: true },
        { name: "endsAt", label: "Ends at", type: "datetime-local" },
        { name: "location", label: "Location" },
        { name: "moduleRef", label: "Related module or record" },
      ],
      build(values) {
        const startsAt = toISODate(values.startsAt);
        const endsAt = toISODate(values.endsAt);
        if (!startsAt) throw new Error("A valid start date and time is required.");
        return {
          title: values.title.trim(),
          startsAt,
          ...(endsAt ? { endsAt } : {}),
          ...(values.location ? { location: values.location.trim() } : {}),
          ...(values.moduleRef ? { moduleRef: values.moduleRef.trim() } : {}),
        };
      },
    },
    briefings: {
      title: "Create management briefing",
      fields: [
        { name: "title", label: "Briefing title", required: true },
        { name: "briefingDate", label: "Briefing date", type: "date", required: true },
        { name: "summary", label: "Summary" },
        { name: "audienceRole", label: "Audience role" },
      ],
      build(values) {
        return {
          title: values.title.trim(),
          briefingDate: values.briefingDate,
          ...(values.summary ? { summary: values.summary.trim() } : {}),
          ...(values.audienceRole ? { audienceRole: values.audienceRole.trim() } : {}),
        };
      },
    },
    notifications: {
      title: "Create notification",
      fields: [
        { name: "title", label: "Notification title", required: true },
        { name: "body", label: "Message" },
        { name: "recipientId", label: "Recipient user ID" },
      ],
      build(values) {
        return {
          title: values.title.trim(),
          ...(values.body ? { body: values.body.trim() } : {}),
          ...(values.recipientId ? { recipientId: values.recipientId.trim() } : {}),
          severity: values.severity || "info",
        };
      },
    },
    reports: {
      title: "Request report",
      fields: [
        { name: "title", label: "Report title", required: true },
        { name: "reportType", label: "Report type", required: true },
        { name: "periodStart", label: "Period start", type: "date" },
        { name: "periodEnd", label: "Period end", type: "date" },
      ],
      build(values) {
        return {
          title: values.title.trim(),
          reportType: values.reportType.trim(),
          ...(values.periodStart ? { periodStart: values.periodStart } : {}),
          ...(values.periodEnd ? { periodEnd: values.periodEnd } : {}),
        };
      },
    },
    widgets: {
      title: "Create dashboard widget",
      fields: [
        { name: "title", label: "Widget title", required: true },
        { name: "widgetType", label: "Widget type", required: true },
      ],
      build(values) {
        return {
          title: values.title.trim(),
          widgetType: values.widgetType.trim(),
        };
      },
    },
  };
  return definitions[type] || null;
}

function CreatePanel({ type, onClose, onCreated }) {
  const definition = createFormDefinition(type);
  const [values, setValues] = useState({ severity: "info" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!definition) return null;

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit() {
    setError("");
    try {
      const body = definition.build(values);
      setSaving(true);
      await apiRequest(`/modules/club-command-centre/${type}`, {
        method: "POST",
        body,
      });
      setSaving(false);
      onCreated();
    } catch (submitError) {
      setSaving(false);
      setError(normaliseError(submitError));
    }
  }

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">{definition.title}</Heading>
          <Button appearance="subtle" onClick={onClose}>Close</Button>
        </Inline>
        {definition.fields.map((field) => (
          <Stack key={field.name} space="space.050">
            <Label labelFor={`create-${type}-${field.name}`}>{field.label}{field.required ? " *" : ""}</Label>
            <Textfield
              id={`create-${type}-${field.name}`}
              name={field.name}
              type={field.type || "text"}
              value={values[field.name] || ""}
              isRequired={Boolean(field.required)}
              onChange={(event) => updateField(field.name, event.target.value)}
            />
          </Stack>
        ))}
        {type === "notifications" ? (
          <Stack space="space.050">
            <Label labelFor="notification-severity">Severity</Label>
            <Select
              id="notification-severity"
              value={{ label: values.severity || "info", value: values.severity || "info" }}
              options={[
                { label: "Info", value: "info" },
                { label: "Warning", value: "warning" },
                { label: "Critical", value: "critical" },
              ]}
              onChange={(option) => updateField("severity", option?.value || "info")}
            />
          </Stack>
        ) : null}
        {type === "briefings" ? (
          <Stack space="space.050">
            <Label labelFor="briefing-summary">Briefing summary</Label>
            <TextArea
              id="briefing-summary"
              name="summary"
              value={values.summary || ""}
              onChange={(event) => updateField("summary", event.target.value)}
            />
          </Stack>
        ) : null}
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        <Inline space="space.100">
          <Button appearance="primary" isDisabled={saving} onClick={submit}>
            {saving ? "Saving…" : "Create"}
          </Button>
          <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        </Inline>
      </Stack>
    </Box>
  );
}

function GenericUpdatePanel({ resource, record, onClose, onUpdated }) {
  const initialPayload = editableRecordPayload(record);
  const [payload, setPayload] = useState(JSON.stringify(initialPayload, null, 2));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    let body;

    try {
      body = JSON.parse(payload);
    } catch {
      setError("The request body must be valid JSON.");
      return;
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      setError("The update must be a JSON object.");
      return;
    }

    const unsupported = Object.keys(body).filter(
      (key) => !SAFE_PATCH_FIELDS.includes(key) || SENSITIVE_KEY.test(key),
    );

    if (unsupported.length) {
      setError(`These fields are not editable in the generic workspace: ${unsupported.join(", ")}`);
      return;
    }

    if (!Object.keys(body).length) {
      setError("Enter at least one editable field.");
      return;
    }

    setSaving(true);
    try {
      const path = resource.updatePath.replace(
        ":id",
        encodeURIComponent(record.id),
      );
      await apiRequest(path, { method: "PATCH", body });
      onUpdated();
    } catch (updateError) {
      setError(normaliseError(updateError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">Edit {resource.label.toLowerCase()}</Heading>
          <Button appearance="subtle" onClick={onClose}>Close</Button>
        </Inline>
        <Text color="color.text.subtle" size="small">
          Only the generic workspace's allowlisted, non-sensitive fields can be edited here. The backend remains responsible for schema validation and authorisation. Use the dedicated module workflow for complex approvals and state transitions.
        </Text>
        <TextArea
          value={payload}
          onChange={(event) => setPayload(event.target.value)}
          resize="vertical"
          isMonospaced
          minimumRows={8}
        />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        <Inline space="space.100">
          <Button appearance="primary" onClick={submit} isDisabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        </Inline>
      </Stack>
    </Box>
  );
}

function GenericCreatePanel({ resource, onClose, onCreated }) {
  const [payload, setPayload] = useState("{\n  \n}");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    let body;

    try {
      body = JSON.parse(payload);
    } catch {
      setError("The request body must be valid JSON.");
      return;
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      setError("The request body must be a JSON object.");
      return;
    }

    setSaving(true);
    try {
      await apiRequest(resource.createPath, {
        method: "POST",
        body,
      });
      onCreated();
    } catch (submitError) {
      setError(normaliseError(submitError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">Create {resource.label.toLowerCase()}</Heading>
          <Button appearance="subtle" onClick={onClose}>Close</Button>
        </Inline>
        <Text color="color.text.subtle" size="small">
          This resource exposes a POST endpoint. Enter a JSON object matching its backend request schema. The backend remains responsible for validation and permissions.
        </Text>
        <TextArea
          value={payload}
          onChange={(event) => setPayload(event.target.value)}
          resize="vertical"
        />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        <Inline space="space.100">
          <Button appearance="primary" onClick={submit} isDisabled={saving}>
            {saving ? "Creating…" : "Create record"}
          </Button>
          <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        </Inline>
      </Stack>
    </Box>
  );
}

const DASHBOARD_ENDPOINTS = [
  ["kpis", API.kpis],
  ["notifications", API.notifications],
  ["calendar", API.calendar],
  ["briefings", API.briefings],
  ["reports", API.reports],
  ["widgets", API.widgets],
  ["players", API.players],
  ["fixtures", API.fixtures],
  ["injuries", API.injuries],
  ["suspensions", API.suspensions],
  ["departments", API.departments],
  ["sessions", API.sessions],
];

async function fetchDashboardData() {
  const result = {};
  await Promise.all(DASHBOARD_ENDPOINTS.map(async ([key, path]) => {
    try {
      const payload = await apiRequest(path);
      result[key] = { ...extractCollection(payload), available: true, error: null };
    } catch (error) {
      result[key] = {
        items: [],
        meta: { total: 0 },
        available: false,
        error: normaliseError(error),
        status: error?.status,
      };
    }
  }));
  return result;
}

const STALE_AFTER_MS = 5 * 60 * 1000;

/**
 * Honest data-health summary for the dashboard. A source counts as
 * available only if its request actually succeeded, so a page where
 * every request failed can never be reported as live.
 */
function summariseDashboardHealth(dashboard, lastRefreshed, now) {
  const total = DASHBOARD_ENDPOINTS.length;
  const failed = DASHBOARD_ENDPOINTS.filter(([key]) => dashboard?.[key] && dashboard[key].available === false).map(([key]) => key);
  const loaded = DASHBOARD_ENDPOINTS.filter(([key]) => dashboard?.[key]?.available === true).length;

  if (loaded + failed.length === 0) {
    return { level: "unknown", label: "No data loaded yet", appearance: "default", loaded, total, failed };
  }
  if (loaded === 0) {
    return { level: "unavailable", label: "Backend unavailable", appearance: "removed", loaded, total, failed };
  }
  const age = lastRefreshed ? now - new Date(lastRefreshed).getTime() : 0;
  if (age > STALE_AFTER_MS) {
    return { level: "stale", label: "Data may be stale", appearance: "moved", loaded, total, failed };
  }
  if (failed.length > 0) {
    return { level: "partial", label: `Partial data (${loaded}/${total} sources)`, appearance: "inprogress", loaded, total, failed };
  }
  return { level: "live", label: "Live data", appearance: "success", loaded, total, failed };
}

const SAFE_PATCH_FIELDS = [
  "title",
  "name",
  "status",
  "severity",
  "priority",
  "metricKey",
  "currentValue",
  "targetValue",
  "period",
  "startsAt",
  "endsAt",
  "location",
  "moduleRef",
  "briefingDate",
  "audienceRole",
  "reportType",
  "periodStart",
  "periodEnd",
  "widgetType",
];

function editableRecordPayload(record) {
  return Object.fromEntries(
    Object.entries(record || {}).filter(([key, value]) =>
      SAFE_PATCH_FIELDS.includes(key) &&
      !SENSITIVE_KEY.test(key) &&
      value !== undefined &&
      value !== null &&
      typeof value !== "object"
    ),
  );
}

function RecordDetails({ record, onClose, onEdit }) {
  if (!record) return null;
  const entries = Object.entries(record)
    .filter(([key, value]) => SAFE_FIELD_PRIORITY.includes(key) && !SENSITIVE_KEY.test(key) && displayFieldValue(key, value) !== null)
    .slice(0, 24);

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">Record details</Heading>
          <Inline space="space.100">
            {onEdit ? <Button appearance="default" onClick={() => onEdit(record)}>Edit safe fields</Button> : null}
            <Button appearance="subtle" onClick={onClose}>Close</Button>
          </Inline>
        </Inline>
        {entries.length ? entries.map(([key, value]) => (
          <Inline key={key} spread="space-between" alignBlock="start">
            <Text color="color.text.subtle" size="small">{key.replace(/([A-Z])/g, " $1")}</Text>
            <Text size="small" weight="medium">{safeText(value, 100)}</Text>
          </Inline>
        )) : (
          <Text color="color.text.subtle" size="small">
            No fields from this record are available in the generic summary view.
          </Text>
        )}
      </Stack>
    </Box>
  );
}

const App = () => {
  const [tabIndex, setTabIndex] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [status, setStatus] = useState("Connecting to MATCHDAY OS…");
  const [bootstrap, setBootstrap] = useState(null);
  const [activeClub, setActiveClub] = useState(null);
  const [dashboard, setDashboard] = useState({});
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  // Incremented on every club switch / dashboard refresh so responses
  // that belong to a previous club or request are discarded.
  const clubEpoch = useRef(0);
  const refreshSeq = useRef(0);
  const [activePageId, setActivePageId] = useState("management");

  const [selectedGroupId, setSelectedGroupId] = useState("football");
  const [selectedModuleId, setSelectedModuleId] = useState("fixture-matchweek-manager");
  const [selectedResourceId, setSelectedResourceId] = useState("fixtures");
  const [workspaceData, setWorkspaceData] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState("");
  const [workspaceSearch, setWorkspaceSearch] = useState("");
  const [workspacePage, setWorkspacePage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [genericCreateOpen, setGenericCreateOpen] = useState(false);

  const [createType, setCreateType] = useState("");
  const [createRefreshToken, setCreateRefreshToken] = useState(0);

  const [linkMode, setLinkMode] = useState("new");
  const [linkClubId, setLinkClubId] = useState("");
  const [linkClubName, setLinkClubName] = useState("");
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState("");

  const [clubNameDraft, setClubNameDraft] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [renameMessage, setRenameMessage] = useState("");

  const selectedGroup = NAV_GROUPS.find((group) => group.id === selectedGroupId) || NAV_GROUPS[0];
  const groupModules = useMemo(
    () => selectedGroup.moduleIds.map((id) => WORKSPACE_MODULES.find((module) => module.id === id)).filter(Boolean),
    [selectedGroup],
  );
  const selectedModule = WORKSPACE_MODULES.find((module) => module.id === selectedModuleId) || groupModules[0];
  const selectedResource = selectedModule?.resources.find((resource) => resource.id === selectedResourceId) || selectedModule?.resources[0];

  async function refreshDashboard(clubId = activeClub?.clubId) {
    if (!clubId) return;
    const epoch = clubEpoch.current;
    const seq = ++refreshSeq.current;
    setDashboardLoading(true);
    setDashboardError("");
    setActiveClubId(clubId);

    try {
      const data = await fetchDashboardData();
      // Ignore responses that belong to a previous club or an older refresh.
      if (epoch !== clubEpoch.current || seq !== refreshSeq.current) return;

      const sources = DASHBOARD_ENDPOINTS.map(([key]) => data[key]);
      const loaded = sources.filter((source) => source?.available).length;
      setDashboard(data);

      if (loaded === 0) {
        // Every request failed: keep the failure visible, do not claim a connection.
        const firstError = sources.find((source) => source?.error)?.error;
        setDashboardError(firstError || "The MATCHDAY OS backend did not respond.");
        setStatus("Backend unavailable — no live club data");
      } else {
        setLastRefreshed(new Date().toISOString());
        setNowTick(Date.now());
        setStatus(
          loaded === sources.length
            ? "Connected to live club data"
            : `Partially connected: ${loaded} of ${sources.length} data sources responded`,
        );
      }
    } catch (error) {
      if (epoch !== clubEpoch.current || seq !== refreshSeq.current) return;
      setDashboardError(normaliseError(error));
      setStatus("Backend connection needs attention");
    } finally {
      if (epoch === clubEpoch.current && seq === refreshSeq.current) {
        setDashboardLoading(false);
      }
    }
  }

  /**
   * Switching clubs clears every piece of club-specific UI state
   * BEFORE anything is fetched, so no record from the previous club
   * can remain visible, selected or editable.
   */
  async function switchClub(club) {
    if (!club || club.clubId === activeClub?.clubId) return;
    clubEpoch.current += 1;
    refreshSeq.current += 1;
    setDashboard({});
    setDashboardError("");
    setLastRefreshed(null);
    setWorkspaceData(null);
    setWorkspaceError("");
    setWorkspaceLoading(false);
    setWorkspaceSearch("");
    setWorkspacePage(1);
    setSelectedRecord(null);
    setEditingRecord(null);
    setGenericCreateOpen(false);
    setCreateType("");
    setClubNameDraft("");
    setRenameMessage("");
    setStatus("Switching club…");
    setActiveClub(club);
    setActiveClubId(club.clubId);
    // Persist the selection server-side so the backend's active-club
    // principal (roles/permissions) matches on the next request.
    // Requests still carry x-club-id, but the persisted selection is
    // what authorises them.
    try {
      const context = await apiRequest("/forge/club/active", {
        method: "POST",
        body: { clubId: club.clubId },
      });
      if (context?.clubs) {
        setBootstrap((current) => ({ ...(current || {}), ...context }));
      }
    } catch (error) {
      setStatus(`Club switched locally; server-side selection failed: ${normaliseError(error)}`);
    }
    void refreshDashboard(club.clubId);
  }

  async function updateCommandCentreRecord(resource, record, patch) {
    if (!record?.id) return;
    try {
      await apiRequest(
        `/modules/club-command-centre/${resource}/${encodeURIComponent(record.id)}`,
        {
          method: "PATCH",
          body: patch,
        },
      );
      await refreshDashboard();
    } catch (error) {
      setDashboardError(normaliseError(error));
    }
  }

  function renderNotificationAction(item) {
    if (item.status !== "unread") return null;
    return (
      <Button
        appearance="subtle"
        onClick={() => void updateCommandCentreRecord("notifications", item, { status: "read" })}
      >
        Mark read
      </Button>
    );
  }

  function renderBriefingAction(item) {
    if (item.status === "draft") {
      return (
        <Button
          appearance="subtle"
          onClick={() => void updateCommandCentreRecord("briefings", item, { status: "published" })}
        >
          Publish
        </Button>
      );
    }
    if (item.status === "published") {
      return (
        <Button
          appearance="subtle"
          onClick={() => void updateCommandCentreRecord("briefings", item, { status: "archived" })}
        >
          Archive
        </Button>
      );
    }
    return null;
  }

  function renderCalendarAction(item) {
    if (item.status !== "scheduled") return null;
    return (
      <Inline space="space.050">
        <Button
          appearance="subtle"
          onClick={() => void updateCommandCentreRecord("calendar-events", item, { status: "completed" })}
        >
          Complete
        </Button>
        <Button
          appearance="subtle"
          onClick={() => void updateCommandCentreRecord("calendar-events", item, { status: "cancelled" })}
        >
          Cancel
        </Button>
      </Inline>
    );
  }

  function renderKpiAction(item) {
    if (item.status !== "active") return null;
    return (
      <Button
        appearance="subtle"
        onClick={() => void updateCommandCentreRecord("kpis", item, { status: "archived" })}
      >
        Archive
      </Button>
    );
  }

  function renderWidgetAction(item) {
    const nextStatus = item.status === "disabled" ? "active" : "disabled";
    return (
      <Button
        appearance="subtle"
        onClick={() => void updateCommandCentreRecord("widgets", item, { status: nextStatus })}
      >
        {nextStatus === "active" ? "Enable" : "Disable"}
      </Button>
    );
  }

  /** Accept a pending club invitation while already provisioned. */
  async function joinInvitedClub(invitation) {
    setLinking(true);
    setLinkError("");
    try {
      const context = await apiRequest("/forge/claim-club", {
        method: "POST",
        skipClubContext: true,
        body: {
          clubId: invitation.clubId,
          invitationId: invitation.invitationId,
        },
      });
      setBootstrap(context);
      const memberships = context.clubs || [];
      const club =
        memberships.find((item) => item.clubId === context.activeClubId) ||
        memberships.find((item) => item.clubId === invitation.clubId) ||
        memberships[0];
      if (club) {
        setActiveClub(club);
        setActiveClubId(club.clubId);
        await refreshDashboard(club.clubId);
      }
      setStatus(`Joined ${invitation.clubName}.`);
    } catch (error) {
      setLinkError(normaliseError(error));
    } finally {
      setLinking(false);
    }
  }

  async function claimClub() {
    setLinking(true);
    setLinkError("");

    try {
      const context = await apiRequest("/forge/claim-club", {
        method: "POST",
        skipClubContext: true,
        body:
          linkMode === "existing" && linkClubId
            ? { clubId: linkClubId, invitationId: (bootstrap?.directory || []).find((item) => item.clubId === linkClubId)?.invitationId }
            : { name: linkClubName },
      });

      setBootstrap(context);

      const memberships = context.clubs || [];
      const club =
        memberships.find((item) => item.clubId === context.activeClubId) ||
        memberships[0];

      if (club) {
        setActiveClub(club);
        setActiveClubId(club.clubId);
        await refreshDashboard(club.clubId);
      }
    } catch (error) {
      setLinkError(normaliseError(error));
    } finally {
      setLinking(false);
    }
  }

  async function renameClub() {
    const name = clubNameDraft.trim();
    if (!name || !activeClub) return;

    setRenaming(true);
    setRenameMessage("");

    try {
      const result = await apiRequest("/forge/club", {
        method: "PATCH",
        body: { name },
      });

      const newName = result?.club?.name || name;

      setActiveClub((current) =>
        current ? { ...current, clubName: newName } : current,
      );
      setBootstrap((current) =>
        current
          ? {
              ...current,
              clubs: (current.clubs || []).map((club) =>
                club.clubId === activeClub.clubId
                  ? { ...club, clubName: newName }
                  : club,
              ),
            }
          : current,
      );
      setClubNameDraft("");
      setRenameMessage("Club name updated.");
    } catch (error) {
      setRenameMessage(normaliseError(error));
    } finally {
      setRenaming(false);
    }
  }

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const dashboardHealth = summariseDashboardHealth(dashboard, lastRefreshed, nowTick);

  useEffect(() => {
    let alive = true;

    async function initialise() {
      try {
        setActiveClubId(null);
        setStatus("Verifying your Atlassian identity…");
        const context = await apiRequest(API.bootstrap, {
          skipClubContext: true,
        });
        if (!alive) return;
        setBootstrap(context);

        const memberships = context.clubs || [];
        if (!memberships.length) {
          setStatus("Your Atlassian account is verified but has not been assigned to a MATCHDAY OS club.");
          return;
        }

        const club = memberships.find((item) => item.clubId === context.activeClubId) || memberships[0];
        setActiveClub(club);
        setActiveClubId(club.clubId);
        setStatus("Forge identity verified");
        await refreshDashboard(club.clubId);
      } catch (error) {
        if (!alive) return;
        setDashboardError(normaliseError(error));
        setStatus(normaliseError(error));
      }
    }

    void initialise();
    return () => { alive = false; };
  }, [retryCount]);

  async function loadWorkspace(page = workspacePage) {
    if (!selectedResource) return;
    const epoch = clubEpoch.current;
    setWorkspaceLoading(true);
    setWorkspaceError("");
    setWorkspaceData(null);
    setSelectedRecord(null);
    setEditingRecord(null);

    try {
      const payload = await apiRequest(
        `${selectedResource.listPath}${toQueryString({ page, pageSize: 25 })}`,
      );
      if (epoch !== clubEpoch.current) return;
      setWorkspaceData(extractCollection(payload));
      setWorkspacePage(page);
    } catch (error) {
      if (epoch !== clubEpoch.current) return;
      setWorkspaceError(normaliseError(error));
    } finally {
      if (epoch === clubEpoch.current) setWorkspaceLoading(false);
    }
  }

  async function loadRecordDetails(record) {
    if (!selectedResource || !record?.id) return;
    if (!selectedResource.detailPath) {
      setSelectedRecord(record);
      return;
    }
    try {
      const detailPath = selectedResource.detailPath.replace(
        ":id",
        encodeURIComponent(record.id),
      );
      const payload = await apiRequest(detailPath);
      setSelectedRecord(payload?.data || payload);
    } catch (error) {
      setWorkspaceError(normaliseError(error));
    }
  }

  function changeGroup(option) {
    const nextGroupId = option?.value || NAV_GROUPS[0].id;
    setSelectedGroupId(nextGroupId);
    const group = NAV_GROUPS.find((item) => item.id === nextGroupId) || NAV_GROUPS[0];
    const firstModule = WORKSPACE_MODULES.find((module) => module.id === group.moduleIds[0]);
    setSelectedModuleId(firstModule?.id || "");
    setSelectedResourceId(firstModule?.resources[0]?.id || "");
    setWorkspaceData(null);
    setSelectedRecord(null);
    setEditingRecord(null);
    setWorkspacePage(1);
    setGenericCreateOpen(false);
    setWorkspaceError("");
  }

  function changeModule(option) {
    const nextModule = WORKSPACE_MODULES.find((module) => module.id === option?.value);
    setSelectedModuleId(nextModule?.id || "");
    setSelectedResourceId(nextModule?.resources[0]?.id || "");
    setWorkspaceData(null);
    setSelectedRecord(null);
    setEditingRecord(null);
    setWorkspacePage(1);
    setGenericCreateOpen(false);
    setWorkspaceError("");
  }

  function changeResource(option) {
    setSelectedResourceId(option?.value || "");
    setWorkspaceData(null);
    setSelectedRecord(null);
    setEditingRecord(null);
    setWorkspacePage(1);
    setGenericCreateOpen(false);
    setWorkspaceError("");
  }

  const filteredWorkspaceItems = useMemo(() => {
    const items = workspaceData?.items || [];
    if (!workspaceSearch.trim()) return items;
    const term = workspaceSearch.trim().toLowerCase();
    return items.filter((item) => {
      return Object.entries(item || {}).some(([key, value]) => {
        if (SENSITIVE_KEY.test(key)) return false;
        if (typeof value === "string" || typeof value === "number") {
          return String(value).toLowerCase().includes(term);
        }
        return false;
      });
    });
  }, [workspaceData, workspaceSearch]);

  function renderDashboard() {
    const kpis = dashboard.kpis?.items || [];
    const notifications = dashboard.notifications?.items || [];
    const events = dashboard.calendar?.items || [];
    const briefings = dashboard.briefings?.items || [];
    const moduleStatuses = ["players", "fixtures", "injuries", "suspensions", "departments", "sessions"];
    const connectedModules = moduleStatuses.filter((key) => dashboard[key]?.available).length;

    return (
      <Stack space="space.300">
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Stack space="space.050">
                <Heading as="h2">Good to see you.</Heading>
                <Text color="color.text.subtle">Your club, its people and operations — brought into one command centre.</Text>
              </Stack>
              <Lozenge appearance={dashboardHealth.appearance}>{dashboardHealth.label}</Lozenge>
            </Inline>
            <Inline space="space.100" shouldWrap alignBlock="center">
              <Lozenge appearance="information">{WORKSPACE_MODULES.length} workspaces</Lozenge>
              <Text color="color.text.subtle" size="small">Last refreshed: {lastRefreshed ? new Date(lastRefreshed).toLocaleTimeString() : "Not yet"}</Text>
              <Button appearance="primary" onClick={() => refreshDashboard() } isDisabled={dashboardLoading}>
                {dashboardLoading ? "Refreshing…" : "Refresh data"}
              </Button>
            </Inline>
          </Stack>
        </Box>

        {dashboardError ? <SectionMessage appearance="error">{dashboardError}</SectionMessage> : null}
        {connectedModules < moduleStatuses.length ? (
          <SectionMessage appearance="information">
            Some football workspaces are not available to this account yet. Their APIs will appear here when the relevant club permissions are granted. Command Centre data is loaded independently.
          </SectionMessage>
        ) : null}

        <Inline shouldWrap space="space.150">
          <Box xcss={panelStyles}>
            <MetricCard label="Club KPIs" value={dashboard.kpis?.available ? (dashboard.kpis.meta?.total ?? kpis.length) : "—"} note="Operational indicators" />
          </Box>
          <Box xcss={panelStyles}>
            <MetricCard label="Unread notifications" value={dashboard.notifications?.available ? (dashboard.notifications.meta?.total ?? notifications.length) : "—"} note="Requiring attention" />
          </Box>
          <Box xcss={panelStyles}>
            <MetricCard label="Calendar events" value={dashboard.calendar?.available ? (dashboard.calendar.meta?.total ?? events.length) : "—"} note="Club-wide schedule" />
          </Box>
          <Box xcss={panelStyles}>
            <MetricCard label="Briefings" value={dashboard.briefings?.available ? (dashboard.briefings.meta?.total ?? briefings.length) : "—"} note="Management updates" />
          </Box>
        </Inline>

        <Inline shouldWrap space="space.200">
          <Box xcss={panelStyles}>
            <SmallList
              title="Priority inbox"
              items={notifications}
              emptyText={dashboard.notifications?.available === false ? "Notifications are not accessible for this account." : "You're clear. No unread notifications."}
              primaryKey="title"
              renderAction={renderNotificationAction}
            />
          </Box>
          <Box xcss={panelStyles}>
            <SmallList
              title="Upcoming schedule"
              items={events}
              emptyText={dashboard.calendar?.available === false ? "Calendar data is not accessible for this account." : "No calendar events have been scheduled."}
              primaryKey="title"
              secondaryKey="location"
            />
          </Box>
        </Inline>

        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h3">Club performance indicators</Heading>
              <Button appearance="subtle" onClick={() => setTabIndex(4)}>View reports</Button>
            </Inline>
            <DataTable
              items={kpis}
              loading={dashboardLoading}
              emptyText={dashboard.kpis?.available === false ? "KPI records are not accessible." : "No KPI records have been created yet."}
              caption="Club KPIs"
              preferredKeys={["name", "metricKey", "currentValue", "targetValue", "period", "status"]}
            />
          </Stack>
        </Box>

        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h3">Management briefings</Heading>
              <Button appearance="subtle" onClick={() => setTabIndex(3)}>Open briefings</Button>
            </Inline>
            <DataTable
              items={briefings}
              loading={dashboardLoading}
              emptyText={dashboard.briefings?.available === false ? "Briefings are not accessible." : "No management briefings yet."}
              caption="Management briefings"
              preferredKeys={["title", "briefingDate", "status", "createdAt"]}
              renderAction={renderBriefingAction}
            />
          </Stack>
        </Box>

        <Box xcss={softPanelStyles}>
          <Stack space="space.100">
            <Heading as="h4">Quick access</Heading>
            <Text color="color.text.subtle" size="small">Open a connected workspace to browse its backend records.</Text>
            <Inline shouldWrap space="space.100">
              {[
                ["fixture-matchweek-manager", "Fixtures"],
                ["squad-player-coordination", "Squad"],
                ["injury-management-rehabilitation", "Injuries"],
                ["finance-budgets-club-expenditure", "Finance"],
                ["recruitment-scouting-talent-identification", "Recruitment"],
                ["academy-youth-development", "Academy"],
              ].map(([moduleId, label]) => (
                <Button key={moduleId} appearance="subtle" onClick={() => {
                  const module = WORKSPACE_MODULES.find((item) => item.id === moduleId);
                  if (!module) return;
                  const nav = NAV_GROUPS.find((item) => item.moduleIds.includes(moduleId));
                  setSelectedGroupId(nav?.id || "football");
                  setSelectedModuleId(moduleId);
                  setSelectedResourceId(module.resources[0]?.id || "");
                  setWorkspaceData(null);
                  setSelectedRecord(null);
                  setEditingRecord(null);
                  setWorkspacePage(1);
                  setGenericCreateOpen(false);
                  setWorkspaceError("");
                  setTabIndex(1);
                }}>{label}</Button>
              ))}
            </Inline>
          </Stack>
        </Box>
      </Stack>
    );
  }

  function renderWorkspaces() {
    const groupOptions = NAV_GROUPS.map((group) => ({ label: group.label, value: group.id }));
    const moduleOptions = groupModules.map((module) => ({ label: module.title, value: module.id }));
    const resourceOptions = (selectedModule?.resources || []).map((resource) => ({ label: resource.label, value: resource.id }));

    return (
      <Stack space="space.250">
        <Stack space="space.050">
          <Heading as="h2">Club workspaces</Heading>
          <Text color="color.text.subtle">Browse the live records exposed by your 40 backend feature modules. Access is still enforced by the backend's club permissions.</Text>
        </Stack>

        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Heading as="h3">Choose a workspace</Heading>
            <Inline shouldWrap space="space.150">
              <Box>
                <Label labelFor="workspace-group">Area</Label>
                <Select
                  id="workspace-group"
                  value={groupOptions.find((option) => option.value === selectedGroupId) || null}
                  options={groupOptions}
                  onChange={changeGroup}
                />
              </Box>
              <Box>
                <Label labelFor="workspace-module">Workspace</Label>
                <Select
                  id="workspace-module"
                  value={moduleOptions.find((option) => option.value === selectedModuleId) || null}
                  options={moduleOptions}
                  onChange={changeModule}
                />
              </Box>
              <Box>
                <Label labelFor="workspace-resource">Records</Label>
                <Select
                  id="workspace-resource"
                  value={resourceOptions.find((option) => option.value === selectedResourceId) || null}
                  options={resourceOptions}
                  onChange={changeResource}
                  isDisabled={!resourceOptions.length}
                />
              </Box>
            </Inline>
            <Inline alignBlock="center" space="space.100">
              <Button appearance="primary" onClick={loadWorkspace} isDisabled={!selectedResource || workspaceLoading}>
                {workspaceLoading ? "Loading…" : "Load records"}
              </Button>
              {selectedResource?.createPath ? (
                <Button appearance="default" onClick={() => setGenericCreateOpen(true)}>
                  Create record
                </Button>
              ) : null}
              <Text color="color.text.subtle" size="small">{selectedResource ? selectedResource.listPath : "No list endpoint available"}</Text>
            </Inline>
            {selectedGroup ? <Text color="color.text.subtle" size="small">{selectedGroup.description}</Text> : null}
          </Stack>
        </Box>

        {genericCreateOpen && selectedResource?.createPath ? (
          <GenericCreatePanel
            resource={selectedResource}
            onClose={() => setGenericCreateOpen(false)}
            onCreated={() => {
              setGenericCreateOpen(false);
              void loadWorkspace();
            }}
          />
        ) : null}

        {workspaceError ? <SectionMessage appearance="warning">{workspaceError}</SectionMessage> : null}

        {workspaceData ? (
          <Box xcss={panelStyles}>
            <Stack space="space.150">
              <Inline spread="space-between" alignBlock="center">
                <Stack space="space.050">
                  <Heading as="h3">{selectedModule?.title} · {selectedResource?.label}</Heading>
                  <Text color="color.text.subtle" size="small">{workspaceData.meta?.total ?? workspaceData.items.length} records returned by the backend</Text>
                </Stack>
                <Lozenge appearance="success">Live API</Lozenge>
              </Inline>
              <Textfield
                placeholder="Filter loaded records"
                value={workspaceSearch}
                onChange={(event) => setWorkspaceSearch(event.target.value)}
              />
              <DataTable
                items={filteredWorkspaceItems}
                loading={workspaceLoading}
                emptyText="No records match this view."
                caption={`${selectedModule?.title} ${selectedResource?.label}`}
                onSelect={loadRecordDetails}
              />
              <Inline spread="space-between" alignBlock="center">
                <Text color="color.text.subtle" size="small">
                  Page {workspacePage} · {workspaceData.meta?.total ?? workspaceData.items.length} total records
                </Text>
                <Inline space="space.100">
                  <Button
                    appearance="subtle"
                    isDisabled={workspaceLoading || workspacePage <= 1}
                    onClick={() => void loadWorkspace(workspacePage - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    appearance="subtle"
                    isDisabled={workspaceLoading || workspacePage * (workspaceData.meta?.pageSize || 25) >= (workspaceData.meta?.total ?? workspaceData.items.length)}
                    onClick={() => void loadWorkspace(workspacePage + 1)}
                  >
                    Next
                  </Button>
                </Inline>
              </Inline>
              {selectedRecord ? (
                <RecordDetails
                  record={selectedRecord}
                  onClose={() => setSelectedRecord(null)}
                  onEdit={selectedResource?.updatePath ? (record) => setEditingRecord(record) : null}
                />
              ) : null}
              {editingRecord && selectedResource?.updatePath ? (
                <GenericUpdatePanel
                  resource={selectedResource}
                  record={editingRecord}
                  onClose={() => setEditingRecord(null)}
                  onUpdated={() => {
                    setEditingRecord(null);
                    setSelectedRecord(null);
                    void loadWorkspace(workspacePage);
                  }}
                />
              ) : null}
              <Text color="color.text.subtle" size="small">The table and generic editor intentionally expose only allowlisted, non-sensitive fields. Use dedicated domain workflows for medical, welfare, safeguarding, contract and other restricted operations.</Text>
            </Stack>
          </Box>
        ) : (
          <Box xcss={softPanelStyles}>
            <Stack space="space.100">
              <Heading as="h3">Select a resource to begin</Heading>
              <Text color="color.text.subtle">Choose an area, workspace and record type, then load its records. A permission error means your user needs that feature's backend permission.</Text>
            </Stack>
          </Box>
        )}
      </Stack>
    );
  }

  function renderCalendar() {
    const items = dashboard.calendar?.items || [];
    return (
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h2">Club calendar</Heading>
            <Text color="color.text.subtle">Fixtures, training, meetings, deadlines and club events consolidated from connected modules.</Text>
          </Stack>
          <Button appearance="primary" onClick={() => setCreateType("calendar-events")}>New event</Button>
        </Inline>
        {createType === "calendar-events" ? <CreatePanel type={createType} onClose={() => setCreateType("")} onCreated={() => { setCreateType(""); void refreshDashboard(); }} /> : null}
        <Box xcss={panelStyles}>
          <DataTable
            items={items}
            loading={dashboardLoading}
            emptyText={dashboard.calendar?.available === false ? "Calendar permission is missing or the calendar endpoint is unavailable." : "No calendar events have been created."}
            caption="Club calendar events"
            preferredKeys={["title", "startsAt", "endsAt", "location", "status"]}
            renderAction={renderCalendarAction}
          />
        </Box>
      </Stack>
    );
  }

  function renderBriefings() {
    const items = dashboard.briefings?.items || [];
    return (
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h2">Manager's briefing</Heading>
            <Text color="color.text.subtle">Create and manage management briefings using the Command Centre API.</Text>
          </Stack>
          <Button appearance="primary" onClick={() => setCreateType("briefings")}>New briefing</Button>
        </Inline>
        {createType === "briefings" ? <CreatePanel type={createType} onClose={() => setCreateType("")} onCreated={() => { setCreateType(""); void refreshDashboard(); }} /> : null}
        <Box xcss={panelStyles}>
          <DataTable
            items={items}
            loading={dashboardLoading}
            emptyText={dashboard.briefings?.available === false ? "Briefings are not accessible to this account." : "No briefings have been created."}
            caption="Management briefings"
            preferredKeys={["title", "briefingDate", "status", "audienceRole", "createdAt"]}
            renderAction={renderBriefingAction}
          />
        </Box>
      </Stack>
    );
  }

  function renderReports() {
    const reports = dashboard.reports?.items || [];
    const widgets = dashboard.widgets?.items || [];
    const kpis = dashboard.kpis?.items || [];
    return (
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h2">Reports & insights</Heading>
            <Text color="color.text.subtle">Club KPIs, generated reports and dashboard widget configuration.</Text>
          </Stack>
          <Inline space="space.100">
            <Button appearance="default" onClick={() => setCreateType("kpis")}>New KPI</Button>
            <Button appearance="primary" onClick={() => setCreateType("reports")}>Request report</Button>
          </Inline>
        </Inline>
        {createType ? (
          <CreatePanel type={createType} onClose={() => setCreateType("")} onCreated={() => { setCreateType(""); void refreshDashboard(); }} />
        ) : null}
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h3">KPI register</Heading>
              <Button appearance="subtle" onClick={() => setCreateType("kpis")}>Add KPI</Button>
            </Inline>
            <DataTable items={kpis} loading={dashboardLoading} emptyText="No KPIs available." caption="KPIs" preferredKeys={["name", "metricKey", "currentValue", "targetValue", "period", "status"]} renderAction={renderKpiAction} />
          </Stack>
        </Box>
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h3">Generated reports</Heading>
              <Button appearance="subtle" onClick={() => setCreateType("reports")}>Request report</Button>
            </Inline>
            <DataTable items={reports} loading={dashboardLoading} emptyText="No reports have been requested." caption="Reports" preferredKeys={["title", "reportType", "status", "periodStart", "periodEnd", "createdAt"]} />
          </Stack>
        </Box>
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h3">Dashboard widgets</Heading>
              <Button appearance="subtle" onClick={() => setCreateType("widgets")}>Add widget</Button>
            </Inline>
            <DataTable items={widgets} loading={dashboardLoading} emptyText="No widgets have been configured." caption="Widgets" preferredKeys={["title", "widgetType", "status", "createdAt"]} renderAction={renderWidgetAction} />
          </Stack>
        </Box>
      </Stack>
    );
  }

  function renderSettings() {
    return (
      <Stack space="space.250">
        <Stack space="space.050">
          <Heading as="h2">Connection & access</Heading>
          <Text color="color.text.subtle">Verified Forge identity, active club membership and backend connection details.</Text>
        </Stack>
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h3">Backend connection</Heading>
              <Lozenge appearance={activeClub ? "success" : "removed"}>{activeClub ? "Connected" : "Not connected"}</Lozenge>
            </Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Application</Text><Text weight="medium">MATCHDAY OS</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Forge account</Text><Text weight="medium">{bootstrap?.accountId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Jira Cloud ID</Text><Text weight="medium">{bootstrap?.cloudId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Installation</Text><Text weight="medium">{bootstrap?.installationId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Active club</Text><Text weight="medium">{activeClub?.clubName || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Club reference</Text><Text weight="medium">{activeClub?.clubId || "—"}</Text></Inline>
            <Inline spread="space-between"><Text color="color.text.subtle">Club role(s)</Text><Text weight="medium">{(activeClub?.roles || []).join(", ") || "Not assigned"}</Text></Inline>
          </Stack>
        </Box>
        <Box xcss={panelStyles}>
          <Stack space="space.150">
            <Heading as="h3">Accessible clubs</Heading>
            {(bootstrap?.clubs || []).length ? bootstrap.clubs.map((club) => (
              <Inline key={club.clubId} spread="space-between" alignBlock="center">
                <Stack space="space.050">
                  <Text weight="semibold">{club.clubName}</Text>
                  <Text color="color.text.subtle" size="small">{club.clubId}</Text>
                </Stack>
                {activeClub?.clubId === club.clubId ? <Lozenge appearance="success">Active</Lozenge> : <Button appearance="subtle" onClick={() => switchClub(club)}>Switch club</Button>}
              </Inline>
            )) : <Text color="color.text.subtle">No club membership is assigned to this Forge account.</Text>}
          </Stack>
        </Box>
        {activeClub ? (
          <Box xcss={panelStyles}>
            <Stack space="space.150">
              <Inline spread="space-between" alignBlock="center">
                <Heading as="h3">Club profile</Heading>
                {(activeClub?.roles || []).includes("admin") ? (
                  <Lozenge appearance="inprogress">Administrator</Lozenge>
                ) : (
                  <Lozenge appearance="default">Member</Lozenge>
                )}
              </Inline>
              <Inline spread="space-between">
                <Text color="color.text.subtle">Current name</Text>
                <Text weight="medium">{activeClub.clubName}</Text>
              </Inline>
              {(activeClub?.roles || []).includes("admin") ? (
                <>
                  <Label labelFor="club-name-field">Rename club</Label>
                  <Textfield
                    id="club-name-field"
                    value={clubNameDraft}
                    onChange={(event) => setClubNameDraft(event.target.value)}
                    placeholder={activeClub.clubName}
                  />
                  {renameMessage ? (
                    <SectionMessage
                      appearance={
                        renameMessage === "Club name updated."
                          ? "success"
                          : "error"
                      }
                    >
                      {renameMessage}
                    </SectionMessage>
                  ) : null}
                  <Inline>
                    <Button
                      appearance="subtle"
                      isDisabled={renaming || !clubNameDraft.trim()}
                      onClick={() => void renameClub()}
                    >
                      {renaming ? "Saving…" : "Save name"}
                    </Button>
                  </Inline>
                </>
              ) : (
                <Text color="color.text.subtle" size="small">
                  Only a club administrator can rename the club.
                </Text>
              )}
            </Stack>
          </Box>
        ) : null}
        <SectionMessage appearance="information">
          Access to every feature is checked by the backend. A workspace that returns 403 requires an authorised role or permission assignment; the frontend does not bypass those checks.
        </SectionMessage>
      </Stack>
    );
  }

  if (!bootstrap && !dashboardError) {
    return (
      <Box padding="space.300">
        <Stack space="space.200" alignInline="center">
          <Spinner size="large" />
          <Heading as="h2">MATCHDAY OS</Heading>
          <Text color="color.text.subtle">Verifying your Jira identity and connecting to club data…</Text>
        </Stack>
      </Box>
    );
  }

  if (bootstrap?.needsProvisioning) {
    const directory = bootstrap?.directory || [];
    const canSubmit =
      !linking &&
      (linkMode === "existing"
        ? Boolean(linkClubId)
        : linkClubName.trim().length > 0);

    return (
      <Box padding="space.300">
        <Stack space="space.200">
          <Heading as="h1">MATCHDAY OS</Heading>
          <SectionMessage appearance="information">
            Your Atlassian account is verified. Create a new club (you will become its administrator), or accept an invitation from an existing club's administrator to join it.
          </SectionMessage>
          <Text color="color.text.subtle">Atlassian account: {bootstrap.accountId}</Text>

          <Box xcss={panelStyles}>
            <Stack space="space.150">
              <Heading as="h3">Create or join a club</Heading>
              {!directory.length ? (
                <Text color="color.text.subtle" size="small">No club has invited this account. To join an existing club, ask its administrator to invite Atlassian account {bootstrap.accountId}.</Text>
              ) : null}

              {directory.length ? (
                <>
                  <Label labelFor="link-mode">Club source</Label>
                  <Select
                    id="link-mode"
                    value={{
                      label:
                        linkMode === "existing"
                          ? "Accept an invitation"
                          : "Create a new club",
                      value: linkMode,
                    }}
                    options={[
                      { label: "Create a new club", value: "new" },
                      { label: "Accept an invitation", value: "existing" },
                    ]}
                    onChange={(option) => {
                      setLinkMode(option?.value || "new");
                      setLinkError("");
                    }}
                  />

                  {linkMode === "existing" ? (
                    <>
                      <Label labelFor="link-club">Club</Label>
                      <Select
                        id="link-club"
                        value={{
                          label:
                            directory.find((club) => club.clubId === linkClubId)?.clubName ||
                            "Choose a club",
                          value: linkClubId,
                        }}
                        options={directory.map((club) => ({
                          label: club.clubName,
                          value: club.clubId,
                        }))}
                        onChange={(option) => setLinkClubId(option?.value || "")}
                      />
                    </>
                  ) : (
                    <>
                      <Label labelFor="link-club-name">Club name</Label>
                      <Textfield
                        id="link-club-name"
                        value={linkClubName}
                        onChange={(event) => setLinkClubName(event.target.value)}
                        placeholder="e.g. Northgate FC"
                      />
                    </>
                  )}
                </>
              ) : (
                <>
                  <Label labelFor="link-club-name">Club name</Label>
                  <Textfield
                    id="link-club-name"
                    value={linkClubName}
                    onChange={(event) => setLinkClubName(event.target.value)}
                    placeholder="e.g. Northgate FC"
                  />
                </>
              )}

              {linkError ? (
                <SectionMessage appearance="error">{linkError}</SectionMessage>
              ) : null}

              <Inline>
                <Button
                  appearance="primary"
                  isDisabled={!canSubmit}
                  onClick={() => void claimClub()}
                >
                  {linking
                    ? "Linking…"
                    : linkMode === "existing"
                      ? "Link club"
                      : "Create & link club"}
                </Button>
              </Inline>
            </Stack>
          </Box>
        </Stack>
      </Box>
    );
  }

  if (dashboardError && !bootstrap) {
    return (
      <Box padding="space.300">
        <Stack space="space.200">
          <Heading as="h1">MATCHDAY OS</Heading>
          <SectionMessage appearance="error">{dashboardError}</SectionMessage>
          <Button appearance="primary" onClick={() => { setDashboardError(""); setStatus("Reconnecting…"); setRetryCount((count) => count + 1); }}>Retry connection</Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box padding="space.300">
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.025">
            <Heading as="h1">MATCHDAY OS</Heading>
            <Text color="color.text.subtle" size="small">PROFESSIONAL FOOTBALL CLUB OPERATIONS</Text>
          </Stack>
          <Stack space="space.050" alignInline="end">
            <Lozenge appearance={activeClub ? dashboardHealth.appearance : "removed"}>{activeClub ? dashboardHealth.label : "Disconnected"}</Lozenge>
            <Text color="color.text.subtle" size="small">{activeClub?.clubName || "No active club"}</Text>
          </Stack>
        </Inline>

        {bootstrap?.clubs?.length > 1 ? (
          <Inline alignBlock="center" space="space.100">
            <Label labelFor="active-club-select">Active club</Label>
            <Select
              id="active-club-select"
              value={{ label: activeClub?.clubName || "Choose club", value: activeClub?.clubId || "" }}
              options={bootstrap.clubs.map((club) => ({ label: club.clubName, value: club.clubId }))}
              onChange={(option) => {
                const club = bootstrap.clubs.find((item) => item.clubId === option?.value);
                if (club) switchClub(club);
              }}
            />
          </Inline>
        ) : null}

        {(bootstrap?.directory || []).length ? (
          <Inline alignBlock="center" space="space.100">
            <Label labelFor="join-club-select">Club invitations</Label>
            <Select
              id="join-club-select"
              value={{ label: "Join an invited club", value: "" }}
              options={(bootstrap.directory || []).map((invitation) => ({
                label: `${invitation.clubName} (${(invitation.roles || []).join(", ")})`,
                value: invitation.clubId,
              }))}
              onChange={(option) => {
                const invitation = (bootstrap.directory || []).find(
                  (item) => item.clubId === option?.value,
                );
                if (invitation) void joinInvitedClub(invitation);
              }}
            />
          </Inline>
        ) : null}

        <Tabs id="matchday-os-primary-navigation" selected={tabIndex} onChange={setTabIndex} shouldUnmountTabPanelOnChange>
          <TabList>
            <Tab>Overview</Tab>
            <Tab>Club pages</Tab>
            <Tab>Workspaces</Tab>
            <Tab>Calendar</Tab>
            <Tab>Briefings</Tab>
            <Tab>Reports & Insights</Tab>
            <Tab>Settings</Tab>
          </TabList>
          <TabPanel>{renderDashboard()}</TabPanel>
          <TabPanel>
            <PageRouter
              activePageId={activePageId}
              onSelectPage={setActivePageId}
              roles={activeClub?.roles || []}
              dashboard={dashboard}
              clubEpochRef={clubEpoch}
            />
          </TabPanel>
          <TabPanel>{renderWorkspaces()}</TabPanel>
          <TabPanel>{renderCalendar()}</TabPanel>
          <TabPanel>{renderBriefings()}</TabPanel>
          <TabPanel>{renderReports()}</TabPanel>
          <TabPanel>{renderSettings()}</TabPanel>
        </Tabs>

        <Inline spread="space-between" alignBlock="center">
          <Text color="color.text.subtle" size="small">{status}</Text>
          <Text color="color.text.subtle" size="small">MATCHDAY OS · Connected to your club backend</Text>
        </Inline>
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(<App />);
