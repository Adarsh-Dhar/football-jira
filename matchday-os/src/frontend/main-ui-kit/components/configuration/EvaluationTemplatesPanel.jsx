import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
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

const BASE = "/modules/recruitment-scouting-talent-identification";
const TEMPLATES_PATH = `${BASE}/evaluation-templates`;

const EMPTY_ATTRIBUTE = { key: "", name: "", category: "general", weight: "1", required: false };
const EMPTY_FORM = {
  positionKey: "",
  name: "",
  description: "",
  attributes: [{ ...EMPTY_ATTRIBUTE, required: true }],
};

function toAttributeRows(attributes = []) {
  return attributes.map((a) => ({
    key: a.key ?? "",
    name: a.name ?? "",
    category: a.category ?? "general",
    weight: String(a.weight ?? 1),
    required: Boolean(a.required),
  }));
}

function toAttributePayload(rows) {
  return rows.map((row, index) => ({
    key: row.key.trim(),
    name: row.name.trim(),
    category: row.category.trim() || "general",
    weight: Number(row.weight),
    sortOrder: index,
    required: Boolean(row.required),
  }));
}

function validateForm(form) {
  if (!form.positionKey.trim() || !form.name.trim()) {
    return "Position key and template name are required.";
  }
  const attributes = toAttributePayload(form.attributes);
  if (!attributes.length) return "Add at least one attribute.";
  if (attributes.some((a) => !a.key || !a.name)) {
    return "Every attribute needs a key and a name.";
  }
  if (!attributes.some((a) => a.required)) {
    return "At least one attribute must be marked required.";
  }
  if (attributes.some((a) => !Number.isFinite(a.weight) || a.weight < 0 || a.weight > 10)) {
    return "Attribute weights must be between 0 and 10.";
  }
  return "";
}

/**
 * EvaluationTemplatesPanel lets administrators and head scouts
 * manage the position-specific evaluation templates used by scouting
 * reports: create, edit attributes, activate and deactivate. The
 * backend enforces recruit.evaluation-templates.manage on every
 * write; this panel only renders for roles that hold it.
 */
export default function EvaluationTemplatesPanel({ roles = [] }) {
  const templates = useApiList(`${TEMPLATES_PATH}?activeOnly=false`, {
    pageSize: 100,
  });

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [mode, setMode] = useState("view"); // view | create | edit
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return undefined;
    }
    let cancelled = false;
    setDetailLoading(true);
    apiRequest(`${TEMPLATES_PATH}/${encodeURIComponent(selectedId)}`)
      .then((res) => {
        if (!cancelled) setDetail(res?.data ?? res);
      })
      .catch((err) => {
        if (!cancelled) setError(normaliseError(err));
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, templates.meta?.total]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setAttribute(index, key, value) {
    setForm((prev) => ({
      ...prev,
      attributes: prev.attributes.map((row, i) =>
        i === index ? { ...row, [key]: value } : row,
      ),
    }));
  }

  function startCreate() {
    setForm(EMPTY_FORM);
    setSelectedId(null);
    setDetail(null);
    setMode("create");
    setError("");
    setNotice("");
  }

  function startEdit() {
    if (!detail) return;
    setForm({
      positionKey: detail.positionKey ?? "",
      name: detail.name ?? "",
      description: detail.description ?? "",
      attributes: toAttributeRows(detail.attributes),
    });
    setMode("edit");
    setError("");
    setNotice("");
  }

  function cancelEdit() {
    setMode("view");
    setError("");
  }

  async function save() {
    const validation = validateForm(form);
    if (validation) {
      setError(validation);
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const attributes = toAttributePayload(form.attributes);
      if (mode === "create") {
        const res = await apiRequest(TEMPLATES_PATH, {
          method: "POST",
          body: {
            positionKey: form.positionKey.trim(),
            name: form.name.trim(),
            description: form.description.trim() || undefined,
            attributes,
          },
        });
        const created = res?.data ?? res;
        setNotice(`Template “${safeText(created?.name, 80)}” created.`);
        setSelectedId(created?.id ?? null);
      } else {
        const res = await apiRequest(`${TEMPLATES_PATH}/${encodeURIComponent(selectedId)}`, {
          method: "PATCH",
          body: {
            name: form.name.trim(),
            description: form.description.trim() || null,
            attributes,
          },
        });
        setDetail(res?.data ?? res);
        setNotice("Template updated.");
      }
      setMode("view");
      await templates.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive() {
    if (!detail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await apiRequest(
        `${TEMPLATES_PATH}/${encodeURIComponent(detail.id)}`,
        {
          method: "PATCH",
          body: { isActive: !detail.isActive },
        },
      );
      setDetail(res?.data ?? res);
      setNotice(detail.isActive ? "Template deactivated." : "Template activated.");
      await templates.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function activateVersion() {
    if (!detail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await apiRequest(
        `${TEMPLATES_PATH}/${encodeURIComponent(detail.id)}/activate`,
        { method: "POST" },
      );
      setDetail(res?.data ?? res);
      setNotice("Template version activated for its position.");
      await templates.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  const editing = mode !== "view";

  return (
    <Panel
      title="Evaluation templates"
      subtitle="Position-specific attribute templates used by scouting reports. Activating a version makes it the default for its position; reports keep the version they were written against."
      action={
        editing ? null : (
          <Button appearance="primary" onClick={startCreate}>
            New template
          </Button>
        )
      }
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      {notice ? <SectionMessage appearance="success">{notice}</SectionMessage> : null}

      {editing ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.150">
            <Text size="small" weight="semibold">
              {mode === "create" ? "Create template" : `Edit “${safeText(detail?.name, 60)}”`}
            </Text>
            <Inline shouldWrap space="space.100">
              <Box xcss={{ minWidth: "160px" }}>
                <Field label="Position key">
                  <Textfield
                    value={form.positionKey}
                    placeholder="e.g. central_midfielder"
                    isDisabled={mode === "edit"}
                    onChange={(e) => setField("positionKey", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "220px", flexGrow: 1 }}>
                <Field label="Template name">
                  <Textfield
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                  />
                </Field>
              </Box>
            </Inline>
            <Field label="Description">
              <Textfield
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
              />
            </Field>

            <Text size="small" weight="semibold">Attributes</Text>
            {form.attributes.map((row, index) => (
              <Box key={index} xcss={softPanelStyles}>
                <Stack space="space.050">
                  <Inline shouldWrap space="space.050" alignBlock="center">
                    <Box xcss={{ minWidth: "140px", flexGrow: 1 }}>
                      <Field label="Key">
                        <Textfield
                          value={row.key}
                          placeholder="e.g. vision"
                          onChange={(e) => setAttribute(index, "key", e.target.value)}
                        />
                      </Field>
                    </Box>
                    <Box xcss={{ minWidth: "180px", flexGrow: 2 }}>
                      <Field label="Name">
                        <Textfield
                          value={row.name}
                          placeholder="e.g. Vision and passing range"
                          onChange={(e) => setAttribute(index, "name", e.target.value)}
                        />
                      </Field>
                    </Box>
                    <Box xcss={{ minWidth: "120px" }}>
                      <Field label="Category">
                        <Textfield
                          value={row.category}
                          onChange={(e) => setAttribute(index, "category", e.target.value)}
                        />
                      </Field>
                    </Box>
                    <Box xcss={{ minWidth: "80px" }}>
                      <Field label="Weight">
                        <Textfield
                          value={row.weight}
                          onChange={(e) => setAttribute(index, "weight", e.target.value)}
                        />
                      </Field>
                    </Box>
                    <Checkbox
                      label="Required"
                      isChecked={row.required}
                      onChange={() => setAttribute(index, "required", !row.required)}
                    />
                    <Button
                      appearance="subtle"
                      isDisabled={form.attributes.length <= 1}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          attributes: prev.attributes.filter((_, i) => i !== index),
                        }))
                      }
                    >
                      Remove
                    </Button>
                  </Inline>
                </Stack>
              </Box>
            ))}
            <Inline>
              <Button
                appearance="subtle"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    attributes: [...prev.attributes, { ...EMPTY_ATTRIBUTE }],
                  }))
                }
              >
                Add attribute
              </Button>
            </Inline>

            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busy}
                onClick={() => void save()}
              >
                {busy ? "Saving…" : mode === "create" ? "Create template" : "Save changes"}
              </Button>
              <Button appearance="subtle" isDisabled={busy} onClick={cancelEdit}>
                Cancel
              </Button>
            </Inline>
          </Stack>
        </Box>
      ) : (
        <Stack space="space.200">
          <LoadingOrError loading={templates.loading} error={templates.error} />
          {templates.items.length === 0 && !templates.loading ? (
            <Text size="small" color="color.text.subtle">
              No evaluation templates yet. Create one to customise how
              position-specific scouting reports are scored.
            </Text>
          ) : (
            <Inline shouldWrap space="space.100">
              {templates.items.map((t) => (
                <Button
                  key={t.id}
                  appearance={selectedId === t.id ? "primary" : "subtle"}
                  onClick={() => setSelectedId(t.id)}
                >
                  {safeText(t.name, 50)}
                  {t.isActive ? "" : " (inactive)"}
                </Button>
              ))}
            </Inline>
          )}

          {detailLoading ? (
            <LoadingOrError loading error="" />
          ) : detail ? (
            <Box xcss={softPanelStyles}>
              <Stack space="space.100">
                <Inline spread="space-between" alignBlock="center" shouldWrap>
                  <Stack space="space.050">
                    <Inline space="space.100" alignBlock="center">
                      <Heading as="h4">{safeText(detail.name, 100)}</Heading>
                      <Lozenge appearance={detail.isActive ? "success" : "default"}>
                        {detail.isActive ? "Active" : "Inactive"}
                      </Lozenge>
                      {detail.isSystem ? (
                        <Lozenge appearance="inprogress">System</Lozenge>
                      ) : null}
                    </Inline>
                    <Text size="small" color="color.text.subtle">
                      Position: {safeText(detail.positionKey, 60)} · v
                      {detail.version ?? 1}
                      {detail.updatedAt ? ` · updated ${formatDate(detail.updatedAt)}` : ""}
                    </Text>
                    {detail.description ? (
                      <Text size="small">{safeText(detail.description, 300)}</Text>
                    ) : null}
                  </Stack>
                  <Inline space="space.050">
                    <Button appearance="subtle" onClick={startEdit}>
                      Edit
                    </Button>
                    <Button
                      appearance="subtle"
                      isDisabled={busy}
                      onClick={() => void toggleActive()}
                    >
                      {detail.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    {!detail.isActive ? (
                      <Button
                        appearance="subtle"
                        isDisabled={busy}
                        onClick={() => void activateVersion()}
                      >
                        Make default
                      </Button>
                    ) : null}
                  </Inline>
                </Inline>

                <Stack space="space.050">
                  {(detail.attributes ?? []).map((a) => (
                    <Inline
                      key={a.id ?? a.key}
                      spread="space-between"
                      alignBlock="center"
                      shouldWrap
                    >
                      <Text size="small">
                        {safeText(a.name, 80)}
                        <Text size="small" color="color.text.subtle">
                          {" "}· {safeText(a.key, 40)}
                          {a.category ? ` · ${safeText(a.category, 40)}` : ""}
                        </Text>
                      </Text>
                      <Text size="small" color="color.text.subtle">
                        weight {a.weight}
                        {a.required ? " · required" : ""}
                      </Text>
                    </Inline>
                  ))}
                </Stack>
              </Stack>
            </Box>
          ) : null}
        </Stack>
      )}
    </Panel>
  );
}
