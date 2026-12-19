import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Inline,
  Label,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import { departmentLabel, IMPACT_DEPARTMENTS } from "../shared/departments";
import { Panel, normaliseError } from "../shared/ui";

const JIRA_API = "/modules/change-impact-engine/jira";

function toDraftMap(entries) {
  const map = {};
  for (const entry of entries || []) {
    map[entry.departmentKey] = entry.atlassianAccountId || "";
  }
  return map;
}

/**
 * JiraStaffMapSettings is the administrator control for the
 * department -> Atlassian account mapping used when an approved
 * action plan creates its Jira issue. Each department gets one
 * Atlassian account id (never a display name); leaving a field
 * empty clears that department's mapping so its issues are created
 * unassigned. The backend enforces impact.action-plans.manage.
 */
export default function JiraStaffMapSettings() {
  // drafts = values currently in the fields; saved = last persisted
  // snapshot used to enable/disable the Save button.
  const [drafts, setDrafts] = useState(null); // null = not loaded
  const [saved, setSaved] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    apiRequest(`${JIRA_API}/staff-map`)
      .then((res) => {
        if (!alive) return;
        const map = toDraftMap(res?.data);
        setDrafts(map);
        setSaved(map);
      })
      .catch((err) => {
        if (alive) setError(normaliseError(err));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const dirty = useMemo(
    () =>
      Boolean(drafts) &&
      IMPACT_DEPARTMENTS.some(
        (d) => (drafts[d.key] || "") !== (saved[d.key] || ""),
      ),
    [drafts, saved],
  );

  function setAccountId(departmentKey, value) {
    setDrafts((current) =>
      current ? { ...current, [departmentKey]: value } : current,
    );
    setNotice("");
  }

  async function save() {
    if (!drafts) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      // Send every department so an emptied field clears its mapping;
      // the backend treats an empty account id as a delete.
      const entries = IMPACT_DEPARTMENTS.map((d) => ({
        departmentKey: d.key,
        atlassianAccountId: String(drafts[d.key] || "").trim(),
      }));
      const res = await apiRequest(`${JIRA_API}/staff-map`, {
        method: "PUT",
        body: { entries },
      });
      const map = toDraftMap(res?.data);
      setDrafts(map);
      setSaved(map);
      setNotice("Jira staff mapping saved.");
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Panel title="Jira staff mapping" subtitle="Loading…">
        <Inline alignBlock="center" space="space.100">
          <Spinner size="small" />
        </Inline>
      </Panel>
    );
  }

  if (!drafts) {
    return (
      <Panel title="Jira staff mapping">
        <SectionMessage appearance="error">
          <Text>{error || "The staff mapping could not be loaded."}</Text>
        </SectionMessage>
      </Panel>
    );
  }

  return (
    <Panel
      title="Jira staff mapping"
      subtitle="Atlassian account ID assigned to each department's Jira issues. Find an account ID in Jira under the person's profile. Leave empty to create issues unassigned."
    >
      <Stack space="space.150">
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {notice ? <SectionMessage appearance="success">{notice}</SectionMessage> : null}
        {IMPACT_DEPARTMENTS.map((dept) => (
          <Stack key={dept.key} space="space.050">
            <Label labelFor={`staff-map-${dept.key}`}>
              {departmentLabel(dept.key) || dept.label}
            </Label>
            <Textfield
              id={`staff-map-${dept.key}`}
              value={drafts[dept.key] || ""}
              onChange={(event) => setAccountId(dept.key, event.target.value)}
              placeholder="Atlassian account ID"
            />
          </Stack>
        ))}
        <Inline>
          <Button
            appearance="primary"
            isDisabled={saving || !dirty}
            onClick={() => void save()}
          >
            {saving ? "Saving…" : "Save mapping"}
          </Button>
        </Inline>
      </Stack>
    </Panel>
  );
}
