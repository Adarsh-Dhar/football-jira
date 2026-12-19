import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Inline,
  Link,
  SectionMessage,
  Select,
  Stack,
  Text,
} from "@forge/react";

import { apiRequest } from "../../api";
import {
  createJiraIssueFromScoutingAssignment,
  fetchJiraIssueTypes,
  fetchJiraPriorities,
  fetchJiraProjects,
} from "../navigation/jira-actions";
import { Field, LoadingOrError, normaliseError, optionValue, safeText, softPanelStyles } from "../shared/ui";

const BASE = "/modules/recruitment-scouting-talent-identification";
const ASSIGNMENTS_PATH = `${BASE}/scouting-assignments`;

/**
 * JiraTaskCreator is the inline "Create Jira task" flow for one
 * scouting assignment. It asks the backend for the assignment's
 * Jira context (which resolves the scout's Atlassian account id
 * server-side), lets the user pick a project / issue type /
 * priority, creates the issue through requestJira as the signed-in
 * user, then persists the link via the backend.
 */
export default function JiraTaskCreator({ assignment, onClose, onCreated }) {
  const [context, setContext] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);

  const [projects, setProjects] = useState([]);
  const [projectKey, setProjectKey] = useState("");
  const [issueTypes, setIssueTypes] = useState([]);
  const [issueTypeId, setIssueTypeId] = useState("");
  const [priorities, setPriorities] = useState([]);
  const [priorityName, setPriorityName] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState([]);
  const [created, setCreated] = useState(null);

  // Load the assignment's Jira context plus the Jira pickers once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [ctxRes, projectList, priorityList] = await Promise.all([
          apiRequest(
            `${ASSIGNMENTS_PATH}/${encodeURIComponent(assignment.id)}/jira-context`,
          ),
          fetchJiraProjects(),
          fetchJiraPriorities().catch(() => []),
        ]);
        if (cancelled) return;
        setContext(ctxRes?.data || null);
        setProjects(projectList || []);
        setPriorities(priorityList || []);
        if (projectList?.length) setProjectKey(projectList[0].key);
      } catch (err) {
        if (!cancelled) setLoadError(normaliseError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [assignment.id]);

  // Issue types are project-scoped in Jira.
  useEffect(() => {
    let cancelled = false;
    const project = projects.find((p) => p.key === projectKey);
    setIssueTypes([]);
    setIssueTypeId("");
    if (!project?.id) return undefined;
    fetchJiraIssueTypes(project.id)
      .then((types) => {
        if (cancelled) return;
        setIssueTypes(types || []);
        if (types?.length) setIssueTypeId(types[0].id);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [projectKey, projects]);

  const projectOptions = [
    { label: "Select a project…", value: "" },
    ...projects.map((p) => ({ label: `${p.key} - ${p.name}`, value: p.key })),
  ];
  const typeOptions = [
    { label: "Select an issue type…", value: "" },
    ...issueTypes.map((t) => ({ label: t.name, value: t.id })),
  ];
  const priorityOptions = [
    { label: "Project default", value: "" },
    ...priorities.map((p) => ({ label: p.name, value: p.name })),
  ];

  async function create() {
    setBusy(true);
    setError("");
    setWarnings([]);
    try {
      const project = projects.find((p) => p.key === projectKey);
      const result = await createJiraIssueFromScoutingAssignment({
        projectKey,
        issueTypeId,
        assignment: {
          id: assignment.id,
          title: assignment.title || context?.title || "Scouting assignment",
          dueOn: assignment.dueOn || context?.dueOn || undefined,
        },
        target: context?.target
          ? {
              name: context.target.name,
              position: context.target.position,
              currentClub: context.target.currentClub,
            }
          : null,
        scoutName: context?.scout?.name || assignment.scoutName || "",
        fixture: context?.fixture
          ? {
              opponent: context.fixture.opponent,
              kickoffAt: context.fixture.kickoffAt,
            }
          : null,
        // Resolved server-side from the scout's linked login.
        assigneeAccountId: context?.assigneeAccountId || undefined,
        priorityName: priorityName || undefined,
      });

      // Persist the link so Jira events and the issue panel can find
      // this assignment again.
      await apiRequest(
        `${ASSIGNMENTS_PATH}/${encodeURIComponent(assignment.id)}/jira-link`,
        { method: "POST", body: { issueKey: result.key } },
      );

      setWarnings(result.warnings || []);
      setCreated(result);
      onCreated?.(result);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box xcss={softPanelStyles}>
      <Stack space="space.150">
        <Text size="small" weight="semibold">
          Create Jira task - {safeText(assignment.title || "Assignment", 80)}
        </Text>
        <LoadingOrError loading={loading} error={loadError} />
        {loadError ? null : (
          <>
            {context && !context.assigneeAccountId ? (
              <SectionMessage appearance="warning">
                <Text>
                  No Jira account is linked to {context.scout?.name || "the assigned scout"}.
                  The issue will be created unassigned.
                </Text>
              </SectionMessage>
            ) : null}
            <Field label="Jira project">
              <Select
                options={projectOptions}
                value={optionValue(projectOptions, projectKey)}
                onChange={(e) => setProjectKey(e?.value ?? "")}
              />
            </Field>
            <Field label="Issue type">
              <Select
                options={typeOptions}
                value={optionValue(typeOptions, issueTypeId)}
                onChange={(e) => setIssueTypeId(e?.value ?? "")}
              />
            </Field>
            <Field label="Priority">
              <Select
                options={priorityOptions}
                value={optionValue(priorityOptions, priorityName)}
                onChange={(e) => setPriorityName(e?.value ?? "")}
              />
            </Field>
            {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
            {warnings.map((w) => (
              <SectionMessage key={w} appearance="warning">
                <Text>{w}</Text>
              </SectionMessage>
            ))}
            {created ? (
              <SectionMessage appearance="success">
                <Text>
                  Jira task <Link href={created.url}>{created.key}</Link> created
                  {created.reused ? " (existing issue reused)" : ""} and linked.
                </Text>
              </SectionMessage>
            ) : null}
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busy || loading || !projectKey || !issueTypeId}
                onClick={() => void create()}
              >
                {busy ? "Creating…" : "Create Jira task"}
              </Button>
              <Button appearance="subtle" onClick={onClose}>
                {created ? "Close" : "Cancel"}
              </Button>
            </Inline>
          </>
        )}
      </Stack>
    </Box>
  );
}
