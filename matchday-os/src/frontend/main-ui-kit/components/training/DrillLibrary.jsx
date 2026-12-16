import React, { useState } from "react";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Stack,
  Text,
  TextArea,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const DRILLS_PATH = "/modules/coaching-training-management/drills";

/**
 * DrillLibrary manages the club's drill catalogue: browse active
 * and retired drills, add new drills and retire old ones. Session
 * plans reference these drills by id.
 */
export default function DrillLibrary() {
  const drills = useApiList(`${DRILLS_PATH}?pageSize=200`);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", category: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function createDrill() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(DRILLS_PATH, {
        method: "POST",
        body: {
          name: form.name.trim(),
          ...(form.category ? { category: form.category.trim() } : {}),
          ...(form.description ? { description: form.description.trim() } : {}),
        },
      });
      setForm({ name: "", category: "", description: "" });
      setShowForm(false);
      await drills.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id, status) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`${DRILLS_PATH}/${id}`, {
        method: "PATCH",
        body: { status },
      });
      await drills.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Drill library"
      subtitle="Drills available to session plans. Retired drills cannot be added to new plans."
      action={
        <Button appearance="subtle" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "New drill"}
        </Button>
      }
    >
      <LoadingOrError loading={drills.loading} error={drills.error} />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      {showForm ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.150">
            <Field label="Drill name *">
              <Textfield
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </Field>
            <Field label="Category">
              <Textfield
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              />
            </Field>
            <Field label="Description">
              <TextArea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </Field>
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busy || !form.name.trim()}
                onClick={() => void createDrill()}
              >
                {busy ? "Saving…" : "Save drill"}
              </Button>
            </Inline>
          </Stack>
        </Box>
      ) : null}

      {drills.items.length === 0 && !drills.loading ? (
        <Text color="color.text.subtle" size="small">
          No drills in the library yet.
        </Text>
      ) : (
        <Stack space="space.100">
          {drills.items.map((d) => (
            <Box key={d.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Stack space="space.050">
                  <Text size="small" weight="semibold">
                    {safeText(d.name, 80)}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    {safeText(d.category || "Uncategorised", 60)}
                    {d.description ? ` · ${safeText(d.description, 80)}` : ""}
                  </Text>
                </Stack>
                <Inline space="space.100" alignBlock="center">
                  <StatusBadge status={d.status} />
                  {d.status === "active" ? (
                    <Button
                      appearance="subtle"
                      isDisabled={busy}
                      onClick={() => void setStatus(d.id, "retired")}
                    >
                      Retire
                    </Button>
                  ) : (
                    <Button
                      appearance="subtle"
                      isDisabled={busy}
                      onClick={() => void setStatus(d.id, "active")}
                    >
                      Reactivate
                    </Button>
                  )}
                </Inline>
              </Inline>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
