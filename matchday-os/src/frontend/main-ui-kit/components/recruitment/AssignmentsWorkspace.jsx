import React, { useEffect, useState } from "react";
import { Box, Button, Inline, Lozenge, SectionMessage, Stack, Text, TextArea } from "@forge/react";

import { apiRequest } from "../../api";
import { CLUB_ROLES } from "../../workflows/permissions";
import StatusBadge from "../shared/StatusBadge";
import FormRenderer from "../shared/FormRenderer";
import JiraTaskCreator from "./JiraTaskCreator";
import { ScoutIntelligenceButton } from "./ScoutIntelligenceAssistant";
import { assignmentIntelligencePrompt } from "./scout-intelligence-prompts";
import { Field, LoadingOrError, Panel, formatDate, normaliseError, safeText, softPanelStyles, useApiList } from "../shared/ui";

const BASE = "/modules/recruitment-scouting-talent-identification";
const ASSIGNMENTS_PATH = `${BASE}/scouting-assignments`;
const CREATE_FORM = "scouting-assignment-create";

/**
 * AssignmentsWorkspace is the SCOUT DESK Assignments screen. The
 * "My assignments" tab asks the backend for only the records booked
 * to the caller's linked scout account (?mine=true); "All
 * assignments" shows whatever the caller's permissions allow (the
 * server scopes non-managers to their own records regardless).
 */
export default function AssignmentsWorkspace({ roles = [] }) {
  const [tab, setTab] = useState("mine");
  // Managers (admin, staff, head scout) allocate work and raise Jira
  // tasks; a scout only ever sees "My assignments". The backend
  // scopes rows server-side regardless - this is cosmetic.
  const canManage = [
    CLUB_ROLES.ADMIN,
    CLUB_ROLES.STAFF,
    CLUB_ROLES.HEAD_SCOUT,
  ].some((role) => roles.includes(role));
  const activeTab = canManage ? tab : "mine";
  const mine = useApiList(`${ASSIGNMENTS_PATH}?mine=true`, { pageSize: 200 });
  const all = useApiList(ASSIGNMENTS_PATH, {
    pageSize: 200,
    enabled: activeTab === "all",
  });
  const current = activeTab === "mine" ? mine : all;
  // A scout whose login is not linked to a staff record sees an empty
  // "My assignments" list; say why instead of looking broken.
  const [linked, setLinked] = useState(true);
  useEffect(() => {
    let cancelled = false;
    apiRequest(`${BASE}/scouts/me`)
      .then((payload) => {
        if (!cancelled) setLinked(Boolean(payload?.data));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const [adding, setAdding] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [jiraFor, setJiraFor] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function run(key, fn) {
    setBusy(key);
    setError("");
    try {
      await fn();
      mine.reload();
      all.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  function act(assignment, action) {
    return run(`${assignment.id}-${action}`, () =>
      apiRequest(
        action === "start"
          ? `${ASSIGNMENTS_PATH}/${encodeURIComponent(assignment.id)}/start`
          : `${ASSIGNMENTS_PATH}/${encodeURIComponent(assignment.id)}/complete`,
        { method: "POST" },
      ),
    );
  }

  function saveNote(assignment) {
    return run(`note-${assignment.id}`, () =>
      apiRequest(`${ASSIGNMENTS_PATH}/${encodeURIComponent(assignment.id)}`, {
        method: "PATCH",
        body: { observationNote: noteText.trim() },
      }),
    ).then(() => setEditingNote(null));
  }

  return (
    <Stack space="space.200">
      <Panel
        title="Assignments"
        subtitle="Scouting tasks allocated to staff. Start a task when you begin observing; submitting the linked report completes it."
        action={
          <Inline space="space.100" alignBlock="center">
            {canManage ? (
              <Button appearance="primary" isDisabled={adding} onClick={() => setAdding(true)}>
                New assignment
              </Button>
            ) : null}
            <ScoutIntelligenceButton
              prompt={assignmentIntelligencePrompt(activeTab)}
              label="Ask Rovo"
            />
          </Inline>
        }
      >
        {adding ? (
          <FormRenderer
            formId={CREATE_FORM}
            onClose={() => setAdding(false)}
            onCreated={() => {
              setAdding(false);
              mine.reload();
              all.reload();
            }}
          />
        ) : null}

        <Inline space="space.100">
          <Button
            appearance={activeTab === "mine" ? "primary" : "subtle"}
            onClick={() => setTab("mine")}
          >
            My assignments
          </Button>
          {canManage ? (
            <Button
              appearance={activeTab === "all" ? "primary" : "subtle"}
              onClick={() => setTab("all")}
            >
              All assignments
            </Button>
          ) : null}
        </Inline>

        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {!linked && activeTab === "mine" ? (
          <SectionMessage appearance="warning" title="Your login is not linked to a staff record">
            My assignments is empty because no scout account is linked to you.
            Ask an administrator to link you under Configuration, Scout accounts.
          </SectionMessage>
        ) : null}
        <LoadingOrError loading={current.loading} error={current.error} />

        {current.items.length === 0 && !current.loading ? (
          <Text size="small" color="color.text.subtle">
            {activeTab === "mine"
              ? "No assignments booked to you. Ask a manager to assign you a task."
              : "No assignments yet."}
          </Text>
        ) : (
          <Stack space="space.100">
            {current.items.map((a) => (
              <Box key={a.id} xcss={softPanelStyles}>
                <Stack space="space.100">
                  <Inline spread="space-between" alignBlock="center" shouldWrap>
                    <Stack space="space.025">
                      <Text size="small" weight="semibold">
                        {safeText(a.title || a.targetName || "Assignment", 80)}
                      </Text>
                      <Text size="small" color="color.text.subtle">
                        {[
                          a.playerName || a.targetName ? `Player: ${safeText(a.playerName || a.targetName, 50)}` : "",
                          a.scoutName ? `Scout: ${safeText(a.scoutName, 50)}` : "",
                          a.dueOn ? `Due ${formatDate(a.dueOn)}` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                    </Stack>
                    <Inline space="space.100" alignBlock="center">
                      <StatusBadge status={a.status} />
                      {a.jiraIssueKey ? (
                        <Lozenge appearance="inprogress">Jira {safeText(a.jiraIssueKey, 20)}</Lozenge>
                      ) : null}
                      {a.jiraNeedsReview ? (
                        <Lozenge appearance="removed">Jira review</Lozenge>
                      ) : null}
                    </Inline>
                  </Inline>

                  {a.jiraIssueKey ? (
                    <Text size="small" color="color.text.subtle">
                      Linked Jira task: {safeText(a.jiraIssueKey, 20)}
                      {a.jiraStatus ? ` · ${safeText(a.jiraStatus, 40)}` : ""}
                    </Text>
                  ) : null}

                  {a.observationNote ? (
                    <Text size="small" color="color.text.subtle">
                      Notes: {safeText(a.observationNote, 200)}
                    </Text>
                  ) : null}

                  {!canManage && (a.status === "assigned" || a.status === "in_progress") ? (
                    <Text size="small" color="color.text.subtle">
                      Submitting a linked scouting report completes this assignment.
                    </Text>
                  ) : null}

                  <Inline shouldWrap space="space.100" alignBlock="center">
                    {a.status === "assigned" ? (
                      <Button
                        appearance="primary"
                        isDisabled={busy !== ""}
                        onClick={() => void act(a, "start")}
                      >
                        {busy === `${a.id}-start` ? "Starting…" : "Start"}
                      </Button>
                    ) : null}
                    {a.status === "assigned" || a.status === "in_progress" ? (
                      canManage ? (
                        // Manual completion is the manager override:
                        // the normal path is submitting the linked
                        // scouting report, which closes the
                        // assignment inside the same transaction.
                        <Button
                          key="completed"
                          appearance="subtle"
                          isDisabled={busy !== ""}
                          onClick={() => void act(a, "complete")}
                        >
                          {busy === `${a.id}-complete` ? "Completing…" : "Complete"}
                        </Button>
                      ) : null
                    ) : null}
                    {canManage ? (
                      <Button
                        appearance="subtle"
                        isDisabled={busy !== ""}
                        onClick={() => {
                          setEditingNote(a.id);
                          setNoteText(a.observationNote || "");
                        }}
                      >
                        {a.observationNote ? "Edit notes" : "Add notes"}
                      </Button>
                    ) : null}
                    {canManage && !a.jiraIssueKey ? (
                      <Button
                        appearance="subtle"
                        isDisabled={busy !== ""}
                        onClick={() => setJiraFor(jiraFor === a.id ? null : a.id)}
                      >
                        {jiraFor === a.id ? "Close Jira task" : "Create Jira task"}
                      </Button>
                    ) : null}
                  </Inline>

                  {jiraFor === a.id && !a.jiraIssueKey ? (
                    <JiraTaskCreator
                      assignment={a}
                      onClose={() => setJiraFor(null)}
                      onCreated={() => {
                        setJiraFor(null);
                        mine.reload();
                        all.reload();
                      }}
                    />
                  ) : null}

                  {editingNote === a.id ? (
                    <ObservationNoteInput
                      value={noteText}
                      onChange={setNoteText}
                      onSave={() => void saveNote(a)}
                      onCancel={() => setEditingNote(null)}
                      saving={busy === `note-${a.id}`}
                    />
                  ) : null}
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>
    </Stack>
  );
}

// Small inline editor for the observation note kept separate so the
// list row stays readable.
function ObservationNoteInput({ value, onChange, onSave, onCancel, saving }) {
  return (
    <Stack space="space.100">
      <Field label="Observation notes">
        <TextArea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="What did you observe?"
        />
      </Field>
      <Inline space="space.100">
        <Button appearance="primary" isDisabled={saving} onClick={onSave}>
          {saving ? "Saving…" : "Save notes"}
        </Button>
        <Button appearance="subtle" onClick={onCancel}>
          Cancel
        </Button>
      </Inline>
    </Stack>
  );
}
