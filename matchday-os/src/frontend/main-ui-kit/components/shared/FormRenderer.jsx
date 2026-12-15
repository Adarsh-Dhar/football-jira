import React, { useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  Label,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  TextArea,
  Textfield,
  xcss,
} from "@forge/react";

import { apiRequest } from "../../api";
import { getFormDefinition } from "../../workflows/form-definitions";
import EntitySelect from "./EntitySelect";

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

/**
 * FormRenderer renders a structured create form from a
 * FORM_DEFINITIONS entry. Field types: text, number, date,
 * datetime-local, time, textarea, select (static options) and entity
 * (dropdown loaded from a backend list endpoint).
 */
export default function FormRenderer({ formId, onClose, onCreated }) {
  const definition = getFormDefinition(formId);
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!definition) return null;

  const resource = definition.endpoint;

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit() {
    setError("");
    let body;
    try {
      body = definition.build(values);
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
      if (!res?.createPath) throw new Error("This resource does not support creation.");
      await apiRequest(res.createPath, { method: "POST", body });
      onCreated?.();
    } catch (submitError) {
      setError(normaliseError(submitError));
    } finally {
      setSaving(false);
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
            <Label labelFor={`form-${formId}-${field.name}`}>
              {field.label}{field.required ? " *" : ""}
            </Label>
            {field.type === "textarea" ? (
              <TextArea
                id={`form-${formId}-${field.name}`}
                name={field.name}
                value={values[field.name] || ""}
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
                value={values[field.name] || ""}
                isRequired={Boolean(field.required)}
                onChange={(event) => update(field.name, event.target.value)}
              />
            )}
          </Stack>
        ))}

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
