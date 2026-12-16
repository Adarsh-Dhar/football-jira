import React, { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Inline,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  SectionMessage,
  Select,
  Stack,
  Text,
  TextArea,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import ConfirmActionModal from "../shared/ConfirmActionModal";
import StatusBadge from "../shared/StatusBadge";
import {
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

/**
 * DepartmentWorkspace is the shared operational-dashboard engine
 * for department workspaces. Each department supplies a `queues`
 * config: live lists of the module resources that need daily
 * attention, with optional workflow actions.
 *
 * Queue config shape:
 *   {
 *     title, subtitle?, path,           // GET list endpoint
 *     fields: [{ key, label }],         // display columns
 *     actions: [ActionConfig],          // workflow buttons
 *     create?: CreateConfig,            // optional "new record" form
 *     edit?:   CreateConfig,            // optional per-row edit form
 *     pageSize?,                        // records per page (default 25)
 *     limit?,                           // rows shown per page (default pageSize)
 *   }
 *
 * Create config shape:
 *   {
 *     label,                             // button + modal title
 *     endpoint?,                         // defaults to queue.path
 *     method?,                           // default POST
 *     fields: [{ key, label, type?, required?, options?, placeholder? }],
 *     body?,                             // object or (values) => object
 *   }
 * Field types: text, number, date, textarea, select, checkbox.
 *
 * Action config shape:
 *   {
 *     label, when, primary?, danger?,
 *     status?,                          // legacy: PATCH {status}
 *     method?,                          // HTTP method (default PATCH)
 *     endpoint?,                        // path appended to queue.path
 *                                        // with :id replaced by the row id,
 *                                        // e.g. "/approve" or a full path
 *     body?,                            // object or (row, reason) => object
 *     reason?,                          // prompt for a decision reason
 *     confirm?,                         // custom confirmation copy
 *   }
 *
 * Actions that target a dedicated backend endpoint (approve/reject/
 * accept/etc.) MUST use `method` + `endpoint` so the module's own
 * service runs - approval resolution, decision records and business
 * logic - rather than a generic status PATCH. `when` lists the
 * current statuses the action applies to; the backend remains the
 * authority and rejects anything invalid.
 */

export function fieldValue(row, key) {
  // `key` may be a fallback list: first present value wins.
  const keys = Array.isArray(key) ? key : [key];
  let value = null;
  for (const k of keys) {
    const candidate = row?.[k];
    if (candidate !== null && candidate !== undefined && candidate !== "") {
      value = candidate;
      break;
    }
  }
  if (value === null) return null;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") {
    // Structured values (e.g. AI supportingRefs) render as compact JSON.
    try {
      return safeText(JSON.stringify(value), 120);
    } catch {
      return null;
    }
  }
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) {
    const d = new Date(text);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString(undefined, { dateStyle: "medium" });
    }
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  return safeText(text, 60);
}

function actionKey(row, action) {
  return `${row.id}-${action.label}`;
}

/**
 * Resolve where an action sends its request. Returns
 * { url, method, body } ready for apiRequest.
 */
export function resolveActionRequest(queue, row, action, reason) {
  if (action.endpoint || action.method) {
    const method = (action.method || "POST").toUpperCase();
    let url;
    if (action.endpoint) {
      if (action.endpoint.startsWith("/modules") || action.endpoint.startsWith("http")) {
        // Absolute API path; :id is substituted when present.
        url = action.endpoint.replace(":id", encodeURIComponent(row.id));
      } else {
        // Relative segment appended to the record's own URL,
        // e.g. endpoint: "approve" -> {queue.path}/{id}/approve
        url = `${queue.path}/${encodeURIComponent(row.id)}/${action.endpoint.replace(/^\//, "")}`;
      }
    } else {
      url = `${queue.path}/${encodeURIComponent(row.id)}`;
    }
    let body;
    if (typeof action.body === "function") {
      body = action.body(row, reason);
    } else if (action.body !== undefined) {
      body = action.body;
    } else if (reason) {
      body = { reason };
    } else {
      body = {};
    }
    return { url, method, body };
  }

  // Legacy behaviour: generic PATCH status transition.
  return {
    url: `${queue.path}/${encodeURIComponent(row.id)}`,
    method: "PATCH",
    body: { status: action.status },
  };
}

/** Whether an action should offer a decision-reason prompt. */
export function actionAcceptsReason(action) {
  if (action.reason !== undefined) return Boolean(action.reason);
  return Boolean(action.danger) || /reject|declin|cancel/i.test(action.label);
}

/** Build the request body for a create form from its field values. */
export function buildCreateBody(create, values) {
  if (typeof create.body === "function") return create.body(values);
  if (create.body && typeof create.body === "object") {
    return { ...create.body, ...values };
  }
  const body = {};
  for (const field of create.fields ?? []) {
    const raw = values[field.key];
    if (field.type === "checkbox") {
      body[field.key] = Boolean(raw);
      continue;
    }
    const value = typeof raw === "string" ? raw.trim() : raw;
    if (value !== undefined && value !== null && value !== "") {
      body[field.key] = value;
    }
  }
  return body;
}

/** Resolve a configured endpoint against a record id (:id placeholder
 * or trailing path segment appended to the record URL). */
export function resolveRecordUrl(template, queuePath, recordId) {
  const base = template || queuePath;
  if (base.includes(":id")) {
    return base.replace(":id", encodeURIComponent(recordId));
  }
  if (base.startsWith("/modules") || base.startsWith("http")) {
    return `${base}/${encodeURIComponent(recordId)}`;
  }
  return `${queuePath}/${encodeURIComponent(recordId)}/${base.replace(/^\//, "")}`;
}

export function recordFormValues(fields, record) {
  const values = {};
  for (const field of fields ?? []) {
    const raw = record?.[field.key];
    if (raw === null || raw === undefined) continue;
    if (field.type === "checkbox") {
      values[field.key] = Boolean(raw);
    } else if (field.type === "date" || field.type === "datetime-local") {
      values[field.key] = String(raw).slice(0, field.type === "date" ? 10 : 16);
    } else {
      values[field.key] = raw;
    }
  }
  return values;
}

function CreateRecordModal({ queue, record, open, onClose, onCreated }) {
  // `record` switches the modal into edit mode using queue.edit.
  const isEdit = Boolean(record?.id);
  const config = isEdit ? queue.edit : queue.create;
  const fields = config?.fields ?? [];
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  React.useEffect(() => {
    if (open) {
      setValues(isEdit ? recordFormValues(fields, record) : {});
      setError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, record?.id]);

  if (!config) return null;

  const missing = fields
    .filter((f) => f.required)
    .filter((f) => {
      const v = values[f.key];
      return v === undefined || v === null || v === "";
    })
    .map((f) => f.label);

  async function submit() {
    if (missing.length) {
      setError(`Required fields missing: ${missing.join(", ")}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      let url;
      let method;
      if (isEdit) {
        url = resolveRecordUrl(config.endpoint, queue.path, record.id);
        method = (config.method || "PATCH").toUpperCase();
      } else {
        url = config.endpoint || queue.path;
        method = (config.method || "POST").toUpperCase();
      }
      await apiRequest(url, {
        method,
        body: buildCreateBody(config, values),
      });
      onCreated?.();
      onClose?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalTransition>
      {open ? (
        <Modal onClose={() => { if (!busy) onClose?.(); }} width="small">
          <ModalHeader>
            <ModalTitle>{config.label}</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <Stack space="space.150">
              {fields.map((field) => {
                const id = `create-${queue.path}-${field.key}`;
                const value = values[field.key];
                return (
                  <Stack key={field.key} space="space.050">
                    {field.type !== "checkbox" ? (
                      <Label labelFor={id}>
                        {field.label}
                        {field.required ? " *" : ""}
                      </Label>
                    ) : null}
                    {field.type === "textarea" ? (
                      <TextArea
                        id={id}
                        placeholder={field.placeholder}
                        value={value ?? ""}
                        onChange={(e) =>
                          setValues((v) => ({ ...v, [field.key]: e.target.value }))
                        }
                      />
                    ) : field.type === "select" ? (
                      <Select
                        id={id}
                        placeholder={field.placeholder || `Choose ${field.label.toLowerCase()}…`}
                        options={field.options ?? []}
                        value={
                          value
                            ? (field.options ?? []).find(
                                (o) => String(o.value) === String(value),
                              ) || null
                            : null
                        }
                        onChange={(option) =>
                          setValues((v) => ({ ...v, [field.key]: option?.value ?? "" }))
                        }
                      />
                    ) : field.type === "checkbox" ? (
                      <Checkbox
                        id={id}
                        label={field.label}
                        isChecked={Boolean(value)}
                        onChange={(e) =>
                          setValues((v) => ({ ...v, [field.key]: e.target.checked }))
                        }
                      />
                    ) : (
                      <Textfield
                        id={id}
                        type={field.type || "text"}
                        placeholder={field.placeholder}
                        value={value ?? ""}
                        onChange={(e) =>
                          setValues((v) => ({ ...v, [field.key]: e.target.value }))
                        }
                      />
                    )}
                  </Stack>
                );
              })}
              {error ? (
                <SectionMessage appearance="error">{error}</SectionMessage>
              ) : null}
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="primary" isDisabled={busy} onClick={submit}>
              {busy ? "Saving…" : isEdit ? "Save changes" : "Create"}
            </Button>
            <Button appearance="subtle" isDisabled={busy} onClick={onClose}>
              Cancel
            </Button>
          </ModalFooter>
        </Modal>
      ) : null}
    </ModalTransition>
  );
}

function QueuePanel({ queue }) {
  const pageSize = queue.pageSize ?? 25;
  const [page, setPage] = useState(1);
  const { items, meta, loading, error, reload } = useApiList(queue.path, {
    pageSize,
    page,
  });
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [pending, setPending] = useState(null); // { row, action }
  const [createOpen, setCreateOpen] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [expandedId, setExpandedId] = useState("");

  const limit = queue.limit ?? pageSize;
  const visible = items.slice(0, limit);
  const totalPages = Math.max(1, Math.ceil((meta?.total ?? items.length) / pageSize));

  // Detail rows: every scalar field on the record, for the expanded view.
  function detailEntries(row) {
    const shown = new Set(
      (queue.fields || []).flatMap((col) =>
        Array.isArray(col.key) ? col.key : [col.key],
      ),
    );
    return Object.entries(row)
      .filter(
        ([key, value]) =>
          !shown.has(key) && value !== null && value !== undefined,
      )
      .slice(0, 30);
  }

  // Status histogram for the queue header.
  const counts = {};
  for (const row of items) {
    const s = row.status || "unknown";
    counts[s] = (counts[s] || 0) + 1;
  }

  async function runAction(row, action, reason) {
    const request = resolveActionRequest(queue, row, action, reason);
    setBusy(actionKey(row, action));
    setActionError("");
    try {
      await apiRequest(request.url, {
        method: request.method,
        body: request.body,
      });
      setPending(null);
      reload();
    } catch (err) {
      setActionError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  function requestAction(row, action) {
    setActionError("");
    setPending({ row, action });
  }

  return (
    <Panel
      title={queue.title}
      subtitle={queue.subtitle}
      action={
        queue.create ? (
          <Button appearance="subtle" onClick={() => setCreateOpen(true)}>
            + {queue.create.label}
          </Button>
        ) : undefined
      }
    >
      <LoadingOrError loading={loading} error={error} />
      {actionError ? (
        <SectionMessage appearance="warning">{actionError}</SectionMessage>
      ) : null}
      {!loading && items.length === 0 ? (
        <Text color="color.text.subtle" size="small">
          Nothing here right now.
        </Text>
      ) : (
        <Stack space="space.100">
          <Text size="small" color="color.text.subtle">
            {Object.entries(counts)
              .map(([s, n]) => `${n} ${s}`)
              .join(" · ")}
          </Text>
          {visible.map((row, index) => {
            const rowKey = row.id || `${page}-${index}`;
            const actions = (queue.actions || []).filter((a) =>
              (a.when || []).includes(row.status),
            );
            const expanded = expandedId === rowKey;
            return (
              <Box key={rowKey} xcss={softPanelStyles}>
                <Stack space="space.050">
                  {(queue.fields || []).map((col) => {
                    const value = fieldValue(row, col.key);
                    if (value === null) return null;
                    return (
                      <Text key={col.key} size="small">
                        <Text color="color.text.subtle">{col.label}: </Text>
                        {value}
                      </Text>
                    );
                  })}
                  <Inline space="space.100" alignBlock="center" shouldWrap>
                    {row.status ? <StatusBadge status={row.status} /> : null}
                    {row.updatedAt || row.createdAt ? (
                      <Text size="small" color="color.text.subtle">
                        {formatDate(row.updatedAt || row.createdAt)}
                      </Text>
                    ) : null}
                    <Button
                      appearance="subtle"
                      onClick={() => setExpandedId(expanded ? "" : rowKey)}
                    >
                      {expanded ? "Hide details" : "Details"}
                    </Button>
                    {queue.edit ? (
                      <Button
                        appearance="subtle"
                        onClick={() => setEditRecord(row)}
                      >
                        Edit
                      </Button>
                    ) : null}
                    {actions.map((a) => (
                      <Button
                        key={a.label}
                        appearance={a.primary ? "primary" : "subtle"}
                        isDisabled={busy !== ""}
                        onClick={() => requestAction(row, a)}
                      >
                        {busy === actionKey(row, a) ? "…" : a.label}
                      </Button>
                    ))}
                  </Inline>
                  {expanded ? (
                    <Stack space="space.050">
                      {detailEntries(row).map(([key, value]) => (
                        <Text key={key} size="small">
                          <Text color="color.text.subtle">
                            {key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}:{" "}
                          </Text>
                          {fieldValue(row, key) ?? String(value)}
                        </Text>
                      ))}
                    </Stack>
                  ) : null}
                </Stack>
              </Box>
            );
          })}
          {items.length > limit ? (
            <Text size="small" color="color.text.subtle">
              Showing {limit} of {items.length} on this page.
            </Text>
          ) : null}
          {totalPages > 1 ? (
            <Inline space="space.100" alignBlock="center">
              <Button
                appearance="subtle"
                isDisabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Text size="small" color="color.text.subtle">
                Page {page} of {totalPages} ({meta?.total ?? items.length} total)
              </Text>
              <Button
                appearance="subtle"
                isDisabled={page >= totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </Inline>
          ) : null}
        </Stack>
      )}
      <ConfirmActionModal
        open={pending !== null}
        title={pending ? pending.action.label : ""}
        description={
          pending
            ? pending.action.confirm ||
              `Apply "${pending.action.label}" to this record?`
            : ""
        }
        confirmLabel={pending ? pending.action.label : "Confirm"}
        danger={Boolean(pending?.action.danger)}
        acceptsReason={pending ? actionAcceptsReason(pending.action) : false}
        busy={pending ? busy === actionKey(pending.row, pending.action) : false}
        onConfirm={(reason) => {
          if (pending) void runAction(pending.row, pending.action, reason);
        }}
        onClose={() => {
          if (busy === "") setPending(null);
        }}
      />
      <CreateRecordModal
        queue={queue}
        record={editRecord}
        open={createOpen || editRecord !== null}
        onClose={() => {
          setCreateOpen(false);
          setEditRecord(null);
        }}
        onCreated={reload}
      />
    </Panel>
  );
}

export default function DepartmentWorkspace({ title, subtitle, queues }) {
  return (
    <Stack space="space.200">
      {subtitle ? (
        <Text color="color.text.subtle" size="small">
          {subtitle}
        </Text>
      ) : null}
      <Inline shouldWrap space="space.200" alignBlock="start">
        {queues.map((queue) => (
          <Box
            key={queue.path + queue.title}
            style={{ minWidth: 280, flex: "1 1 320px" }}
          >
            <QueuePanel queue={queue} />
          </Box>
        ))}
      </Inline>
    </Stack>
  );
}
