import React, { useState } from "react";
import { Box, Button, Inline, SectionMessage, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import { canPerform } from "../../workflows/permissions";
import StatusBadge from "../shared/StatusBadge";
import FormRenderer from "../shared/FormRenderer";
import ScoutReportDetail from "./ScoutReportDetail";
import { ScoutIntelligenceButton } from "./ScoutIntelligenceAssistant";
import { reportsIntelligencePrompt } from "./scout-intelligence-prompts";
import { LoadingOrError, Panel, normaliseError, softPanelStyles, useApiList } from "../shared/ui";

const BASE = "/modules/recruitment-scouting-talent-identification";
const REPORTS_PATH = `${BASE}/scouting-reports`;
const EVALUATION_FORM = "scouting-report-evaluation";

/**
 * ReportsWorkspace is the SCOUT DESK Reports screen: every scouting
 * report the caller may see (the backend scopes scouts to their own
 * reports and reviewers to all submitted reports plus their own
 * drafts). Drafts can be edited and submitted; submitted reports
 * are locked.
 */
export default function ReportsWorkspace({ roles = [] }) {
  // Authoring and submitting evaluations needs the scouting-reports
  // submit grant; the recruitment director reviews submitted reports
  // read-only, so every write control is hidden without it.
  const canSubmit = canPerform(
    `${BASE}/scouting-reports`,
    "submit",
    roles,
  );
  const reports = useApiList(REPORTS_PATH, { pageSize: 200 });
  const [editing, setEditing] = useState(null); // null | "new" | report
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function submit(report) {
    setBusy(report.id);
    setError("");
    try {
      await apiRequest(
        `${REPORTS_PATH}/${encodeURIComponent(report.id)}/submit`,
        { method: "POST" },
      );
      reports.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <Panel
      title="Reports"
      subtitle="Player evaluations and scouting reports. Drafts can be edited until submitted; submitted reports are locked for reviewers."
      action={
        <Inline space="space.100" alignBlock="center">
          {editing || !canSubmit ? null : (
            <Button appearance="primary" onClick={() => setEditing("new")}>
              New report
            </Button>
          )}
          <ScoutIntelligenceButton
            prompt={reportsIntelligencePrompt()}
            label="Ask Rovo"
          />
        </Inline>
      }
    >
      {editing ? (
        <FormRenderer
          formId={EVALUATION_FORM}
          record={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onCreated={() => {
            setEditing(null);
            reports.reload();
          }}
          onUpdated={() => {
            setEditing(null);
            reports.reload();
          }}
        />
      ) : null}

      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={reports.loading} error={reports.error} />

      {reports.items.length === 0 && !reports.loading ? (
        <Text size="small" color="color.text.subtle">
          No scouting reports yet. Create one to record an evaluation.
        </Text>
      ) : (
        <Stack space="space.150">
          {reports.items.map((r) => (
            <Box key={r.id} xcss={softPanelStyles}>
              <Stack space="space.100">
                <ScoutReportDetail report={r} />
                {r.status === "draft" && canSubmit ? (
                  <Inline space="space.100">
                    <Button
                      appearance="subtle"
                      isDisabled={busy !== ""}
                      onClick={() => setEditing(r)}
                    >
                      Edit draft
                    </Button>
                    <Button
                      appearance="primary"
                      isDisabled={busy !== ""}
                      onClick={() => void submit(r)}
                    >
                      {busy === r.id ? "Submitting…" : "Submit report"}
                    </Button>
                  </Inline>
                ) : null}
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
