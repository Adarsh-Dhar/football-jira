import React, { useEffect, useState } from "react";
import { Box, Button, Heading, Inline, Label, SectionMessage, Select, Spinner, Stack, Text, TextArea, Textfield, xcss } from "@forge/react";

import { apiRequest } from "../../api";
import { getFormDefinition } from "../../workflows/form-definitions";
import EntitySelect from "./EntitySelect";
import { clearDraft, draftKey, hasDraft, readDraft, saveDraft } from "./draft-store";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

function normaliseError(error) {
  if (error?.status === 403) return "You do not have permission to perform this action.";
  if (error?.status === 404) return "This record or endpoint was not found.";
  return error?.message || "The request failed.";
}

// Converts a stored record value into the string format the HTML
// input expects. Dates arrive as ISO strings; date inputs need
// YYYY-MM-DD and datetime-local needs YYYY-MM-DDTHH:mm in local time.
function toInputValue(value, type) {
  if (value === null || value === undefined) return "";
  if (type === "number") return String(value);
  if (typeof value !== "string") return String(value);
  if (type === "date") return value.slice(0, 10);
  if (type === "datetime-local") {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value.slice(0, 16);
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  if (type === "time") return value.slice(0, 5);
  return value;
}

// Best-effort mapping from a stored record onto form field values.
// Entity fields look for a `<name>` key first (e.g. playerId), then
// fall back to the entity's configured idKey.
function defaultFromRecord(definition, record) {
  const values = {};
  for (const field of definition.fields) {
    if (field.type === "section") continue;
    let raw = record[field.name];
    if ((raw === undefined || raw === null || raw === "") && field.type === "entity" && field.entity?.idKey) {
      raw = record[field.entity.idKey];
    }
    values[field.name] = toInputValue(raw, field.type);
  }
  return values;
}

// Canonical form values contain every declared field, with absent
// values normalised to "". Comparing canonical values means a restored
// partial draft and untouched defaults are judged by field content,
// not by which keys happen to be present in the draft object.
function canonicalFormValues(definition, values) {
  const canonical = {};
  for (const field of definition?.fields || []) {
    if (field.type === "section") continue;
    canonical[field.name] = values?.[field.name] ?? "";
  }
  return canonical;
}

/**
 * FormRenderer renders a structured create/edit form from a
 * FORM_DEFINITIONS entry. Field types: text, number, date,
 * datetime-local, time, textarea, select (static options), entity
 * (dropdown loaded from a backend list endpoint) and section (a
 * heading that groups the fields below it; carries no value).
 *
 * When `record` is supplied the form runs in edit mode: fields are
 * pre-filled from the record (via definition.fromRecord or the
 * default mapper) and submission PATCHes resource.updatePath.
 */
export default function FormRenderer({ formId, record, onClose, onCreated, onUpdated }) {
  const definition = getFormDefinition(formId);
  const isEdit = Boolean(record?.id);
  // Drafts are keyed by club, user, resource and record so unsaved
  // work survives navigation without leaking between contexts.
  const key = definition
    ? draftKey({
        scope: formId,
        resource: `${definition.endpoint?.module}/${definition.endpoint?.resource}`,
        recordId: record?.id,
      })
    : null;
  // `defaults` is the saved/empty baseline. A restored draft is merged
  // over it so untouched fields keep their defaults while explicit
  // empty strings (a user clearing a field) survive the round-trip.
  const [defaults] = useState(() => {
    if (!definition) return {};
    const raw = isEdit
      ? definition.fromRecord
        ? definition.fromRecord(record)
        : defaultFromRecord(definition, record)
      : {};
    return canonicalFormValues(definition, raw);
  });
  const [initialValues] = useState(() => {
    const draft = key ? readDraft(key) : null;
    return draft ? { ...defaults, ...draft } : defaults;
  });
  const [values, setValues] = useState(initialValues);
  const [restoredDraft] = useState(() => {
    if (!key || !hasDraft(key)) return false;
    const draft = readDraft(key);
    return (
      JSON.stringify(canonicalFormValues(definition, { ...defaults, ...draft })) !==
      JSON.stringify(defaults)
    );
  });
  const dirty =
    JSON.stringify(canonicalFormValues(definition, values)) !==
    JSON.stringify(defaults);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Two-step cancel: the first click arms the warning, the second
  // actually discards. Forge webviews cannot rely on window.confirm.
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // Persist drafts only while the form actually differs from its
  // baseline. Merely opening an edit form must not create a phantom
  // draft, and reverting every change clears the stored draft.
  useEffect(() => {
    if (!key) return;
    if (dirty) saveDraft(key, values);
    else clearDraft(key);
  }, [key, values, dirty]);

  if (!definition) return null;

  const resource = definition.endpoint;

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit() {
    setError("");
    let body;
    try {
      body = definition.build(values, record);
    } catch (buildError) {
      setError(buildError?.message || "Please check the form values.");
      return;
    }

    const missing = definition.fields
      .filter((field) => field.required && (values[field.name] === "" || values[field.name] === undefined))
      .map((field) => field.label);
    if (missing.length) {
      setError(`Required fields missing: ${missing.join(", ")}`);
      return;
    }

    setSaving(true);
    try {
      const { WORKSPACE_MODULES } = await import("../../feature-catalog");
      const module = WORKSPACE_MODULES.find((item) => item.id === resource.module);
      const res = module?.resources.find((item) => item.id === resource.resource);
      if (isEdit) {
        if (!res?.updatePath) throw new Error("This resource does not support editing.");
        await apiRequest(res.updatePath.replace(":id", encodeURIComponent(record.id)), {
          method: "PATCH",
          body,
        });
        if (key) clearDraft(key);
        onUpdated?.(record);
      } else {
        if (!res?.createPath) throw new Error("This resource does not support creation.");
        await apiRequest(res.createPath, { method: "POST", body });
        if (key) clearDraft(key);
        onCreated?.();
      }
    } catch (submitError) {
      setError(normaliseError(submitError));
    } finally {
      setSaving(false);
    }
  }

  // Close, Cancel and Discard behave consistently:
  //   - leaving with unsaved changes first arms an explicit choice;
  //   - "Close and keep draft" leaves the auto-saved draft in place;
  //   - "Discard changes" is the ONLY path that clears the draft.
  function requestClose() {
    if (dirty) {
      setConfirmDiscard(true);
    } else {
      onClose?.();
    }
  }

  function closeKeepingDraft() {
    setConfirmDiscard(false);
    onClose?.();
  }

  function discard() {
    if (key) clearDraft(key);
    setConfirmDiscard(false);
    onClose?.();
  }

  const title = isEdit
    ? `Edit ${String(definition.title).replace(/^(new|create)\s+/i, "")}`
    : definition.title;

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">{title}</Heading>
          <Button
            appearance="subtle"
            onClick={confirmDiscard ? closeKeepingDraft : requestClose}
          >
            {confirmDiscard ? "Close and keep draft" : "Close"}
          </Button>
        </Inline>

        {definition.fields.map((field) => field.type === "section" ? (
          <Stack key={field.name} space="space.050">
            <Heading as="h4">{field.label}</Heading>
            {field.description ? <Text>{field.description}</Text> : null}
          </Stack>
        ) : (
          <Stack key={field.name} space="space.050">
            <Label labelFor={`form-${formId}-${field.name}`}>
              {field.label}{field.required ? " *" : ""}
            </Label>
            {field.type === "textarea" || field.type === "json" ? (
              <TextArea
                id={`form-${formId}-${field.name}`}
                name={field.name}
                value={values[field.name] || ""}
                placeholder={field.placeholder}
                onChange={(event) => update(field.name, event.target.value)}
              />
            ) : field.type === "select" ? (
              <Select
                id={`form-${formId}-${field.name}`}
                value={
                  values[field.name]
                    ? (field.options || []).find((option) => option.value === values[field.name]) || null
                    : null
                }
                options={field.options || []}
                onChange={(option) => update(field.name, option?.value || "")}
              />
            ) : field.type === "entity" ? (
              <EntitySelect
                entity={field.entity}
                value={values[field.name]}
                onChange={(next) => update(field.name, next)}
                label={`Choose ${field.label.toLowerCase()}…`}
                isRequired={Boolean(field.required)}
              />
            ) : (
              <Textfield
                id={`form-${formId}-${field.name}`}
                name={field.name}
                type={field.type || "text"}
                placeholder={field.placeholder}
                value={values[field.name] || ""}
                isRequired={Boolean(field.required)}
                onChange={(event) => update(field.name, event.target.value)}
              />
            )}
          </Stack>
        ))}

        {restoredDraft ? (
          <SectionMessage appearance="information">
            Unsaved changes from earlier were restored.
          </SectionMessage>
        ) : null}
        {confirmDiscard ? (
          <SectionMessage appearance="warning">
            You have unsaved changes in this form.
          </SectionMessage>
        ) : null}
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

        <Inline space="space.100">
          <Button appearance="primary" isDisabled={saving} onClick={submit}>
            {saving ? "Saving…" : isEdit ? "Save changes" : "Create"}
          </Button>
          {confirmDiscard ? (
            <>
              <Button appearance="danger" onClick={discard}>Discard changes</Button>
              <Button appearance="subtle" onClick={closeKeepingDraft}>Close and keep draft</Button>
              <Button appearance="subtle" onClick={() => setConfirmDiscard(false)}>Keep editing</Button>
            </>
          ) : (
            <Button appearance="subtle" onClick={requestClose}>Cancel</Button>
          )}
        </Inline>
      </Stack>
    </Box>
  );
}
