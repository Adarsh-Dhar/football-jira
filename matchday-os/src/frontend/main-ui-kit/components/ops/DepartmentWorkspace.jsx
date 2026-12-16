import React, { useState } from "react";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Stack,
  Text,
} from "@forge/react";

import { apiRequest } from "../../api";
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
 * for P1 departments. Each department supplies a `queues` config:
 * live lists of the module resources that need daily attention,
 * with optional status-transition actions. Transitions go through
 * the same PATCH endpoints the records UI uses, so backend
 * validation, permissions and audit events all apply - the
 * workspace adds no new write paths.
 *
 * Queue config shape:
 *   {
 *     title, subtitle?, path,           // GET list endpoint
 *     fields: [{ key, label }],         // display columns
 *     actions: [{ label, status, when }], // PATCH {status} buttons
 *     limit?,                           // rows shown (default 8)
 *   }
 * `when` lists the current statuses the action applies to; the
 * backend remains the authority and rejects anything invalid.
 */

function fieldValue(row, key) {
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
  if (typeof value === "object") return null;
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

function QueuePanel({ queue }) {
  const { items, loading, error, reload } = useApiList(queue.path, {
    pageSize: 100,
  });
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");

  const limit = queue.limit ?? 8;
  const visible = items.slice(0, limit);

  // Status histogram for the queue header.
  const counts = {};
  for (const row of items) {
    const s = row.status || "unknown";
    counts[s] = (counts[s] || 0) + 1;
  }

  async function applyAction(row, action) {
    setBusy(`${row.id}-${action.status}`);
    setActionError("");
    try {
      await apiRequest(`${queue.path}/${encodeURIComponent(row.id)}`, {
        method: "PATCH",
        body: { status: action.status },
      });
      reload();
    } catch (err) {
      setActionError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <Panel title={queue.title} subtitle={queue.subtitle}>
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
            const actions = (queue.actions || []).filter((a) =>
              (a.when || []).includes(row.status),
            );
            return (
              <Box key={row.id || index} xcss={softPanelStyles}>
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
                    {actions.map((a) => (
                      <Button
                        key={a.status}
                        appearance={a.primary ? "primary" : "subtle"}
                        isDisabled={busy !== ""}
                        onClick={() => void applyAction(row, a)}
                      >
                        {busy === `${row.id}-${a.status}`
                          ? "…"
                          : a.label}
                      </Button>
                    ))}
                  </Inline>
                </Stack>
              </Box>
            );
          })}
          {items.length > limit ? (
            <Text size="small" color="color.text.subtle">
              Showing {limit} of {items.length} - use All records for the
              full list.
            </Text>
          ) : null}
        </Stack>
      )}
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
