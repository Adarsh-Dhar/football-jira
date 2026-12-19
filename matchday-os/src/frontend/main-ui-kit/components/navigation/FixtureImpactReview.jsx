import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Inline,
  Link,
  Lozenge,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  xcss,
} from "@forge/react";

import { apiRequest, extractCollection } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  optionValue,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";
import { canPerform } from "../../workflows/permissions";
import { departmentLabel, moduleLabel } from "../shared/departments";
import {
  createJiraIssueFromActionPlan,
  ensureCoordinationIssue,
  fetchJiraIssueTypes,
  fetchJiraPriorities,
  fetchJiraProjects,
  fetchJiraWorkItems,
} from "./jira-actions";

const CHANGE_EVENTS = "/modules/change-impact-engine/change-events";
const ASSESSMENTS = "/modules/change-impact-engine/impact-assessments";
const AFFECTED_MODULES = "/modules/change-impact-engine/affected-modules";
const ACTION_PLANS = "/modules/change-impact-engine/action-plans";
const JIRA_API = "/modules/change-impact-engine/jira";

const rowStyles = xcss({
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.100",
});

function normId(value) {
  return value === null || value === undefined ? "" : String(value);
}

/**
 * FixtureImpactReview is the Changes tab of the fixture workspace:
 * the real change-event history for ONE fixture, the impact
 * assessments the engine generated from the seeded rules, the
 * affected departments and the proposed action plans - plus the
 * approve/reject controls that turn an approved plan into a real
 * Jira issue. Every row comes from the change-impact-engine API;
 * nothing is hardcoded or AI-generated.
 */
export default function FixtureImpactReview({ fixture, fixtureId, roles = [] }) {
  const events = useApiList(
    fixtureId
      ? `${CHANGE_EVENTS}?sourceModule=fixture-matchweek-manager&sourceEntityId=${encodeURIComponent(fixtureId)}&pageSize=100`
      : "",
    { enabled: Boolean(fixtureId) },
  );

  const [eventId, setEventId] = useState("");
  useEffect(() => {
    if (!events.items.length) {
      if (eventId) setEventId("");
      return;
    }
    if (!events.items.some((e) => normId(e.id) === eventId)) {
      setEventId(normId(events.items[0].id));
    }
  }, [events.items, eventId]);

  const assessments = useApiList(
    eventId ? `${ASSESSMENTS}?changeEventId=${encodeURIComponent(eventId)}&pageSize=100` : "",
    { enabled: Boolean(eventId) },
  );

  const [assessmentId, setAssessmentId] = useState("");
  useEffect(() => {
    if (!assessments.items.length) {
      if (assessmentId) setAssessmentId("");
      return;
    }
    if (!assessments.items.some((a) => normId(a.id) === assessmentId)) {
      setAssessmentId(normId(assessments.items[0].id));
    }
  }, [assessments.items, assessmentId]);

  const affected = useApiList(
    assessmentId ? `${AFFECTED_MODULES}?assessmentId=${encodeURIComponent(assessmentId)}&pageSize=100` : "",
    { enabled: Boolean(assessmentId) },
  );
  const plans = useApiList(
    assessmentId ? `${ACTION_PLANS}?assessmentId=${encodeURIComponent(assessmentId)}&pageSize=100` : "",
    { enabled: Boolean(assessmentId) },
  );

  // Authoritative Jira status for every linked issue key.
  const canManagePlans =
    canPerform("change-impact-engine/action-plans", "approve", roles) &&
    canPerform("change-impact-engine/action-plans", "reject", roles);

  const linkedKeys = useMemo(
    () => [...new Set(plans.items.map((p) => p.jiraIssueKey).filter(Boolean))],
    [plans.items],
  );
  const [jiraStatus, setJiraStatus] = useState({});
  useEffect(() => {
    if (!linkedKeys.length) {
      setJiraStatus({});
      return undefined;
    }
    let alive = true;
    fetchJiraWorkItems({ issueKeys: linkedKeys })
      .then(({ rows }) => {
        if (!alive) return;
        const map = {};
        for (const row of rows) map[row.jiraKey] = row;
        setJiraStatus(map);
      })
      .catch(() => {
        if (alive) setJiraStatus({});
      });
    return () => {
      alive = false;
    };
  }, [linkedKeys.join(",")]);

  if (!fixtureId) {
    return (
      <SectionMessage appearance="information">
        Choose a fixture to review its change impact.
      </SectionMessage>
    );
  }

  return (
    <Stack space="space.200">
      <Panel
        title="Fixture change history"
        subtitle="Reschedules, kickoff changes and postponements recorded for this fixture."
      >
        <LoadingOrError loading={events.loading} error={events.error} />
        {!events.loading && !events.items.length ? (
          <Text color="color.text.subtle" size="small">
            No fixture changes recorded yet. Change the kickoff time or
            postpone the fixture to see the impact workflow here.
          </Text>
        ) : null}
        {events.items.length ? (
          <Stack space="space.100">
            {events.items.map((event) => (
              <Box key={event.id} xcss={rowStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Stack space="space.025">
                    <Inline space="space.100" alignBlock="center">
                      <Lozenge appearance="inprogress">{safeText(event.changeType, 40)}</Lozenge>
                      <Text weight="semibold">{safeText(event.title, 80)}</Text>
                    </Inline>
                    <Text color="color.text.subtle" size="small">
                      {event.occurredAt ? formatDate(event.occurredAt) : "No timestamp"}
                    </Text>
                    <ChangeDetails details={event.details} />
                  </Stack>
                  <Button
                    appearance={normId(event.id) === eventId ? "primary" : "subtle"}
                    onClick={() => setEventId(normId(event.id))}
                  >
                    Review impact
                  </Button>
                </Inline>
              </Box>
            ))}
          </Stack>
        ) : null}
      </Panel>

      {eventId ? (
        <Panel
          title="Impact assessments"
          subtitle="Assessments generated by the impact engine for the selected change."
        >
          <LoadingOrError loading={assessments.loading} error={assessments.error} />
          {!assessments.loading && !assessments.items.length ? (
            <Text color="color.text.subtle" size="small">
              No impact assessment exists for this change yet.
            </Text>
          ) : null}
          {assessments.items.length > 1 ? (
            <Inline space="space.100" shouldWrap>
              {assessments.items.map((a) => (
                <Button
                  key={a.id}
                  appearance={normId(a.id) === assessmentId ? "primary" : "subtle"}
                  onClick={() => setAssessmentId(normId(a.id))}
                >
                  {safeText(a.summary || "Assessment", 40)}
                </Button>
              ))}
            </Inline>
          ) : null}
        </Panel>
      ) : null}

      {assessmentId ? (
        <>
          <Panel
            title="Affected departments"
            subtitle="Departments the engine flagged for this change, with the required follow-up."
          >
            <LoadingOrError loading={affected.loading} error={affected.error} />
            {!affected.loading && !affected.items.length ? (
              <Text color="color.text.subtle" size="small">
                No affected departments recorded for this assessment.
              </Text>
            ) : null}
            <Stack space="space.100">
              {affected.items.map((mod) => (
                <Box key={mod.id} xcss={softPanelStyles}>
                  <Stack space="space.050">
                    <Inline spread="space-between" alignBlock="center">
                      <Text weight="semibold">{moduleLabel(mod.moduleKey) || safeText(mod.moduleKey, 60)}</Text>
                      <StatusBadge status={mod.status} />
                    </Inline>
                    {mod.impactDescription ? (
                      <Text size="small">{safeText(mod.impactDescription, 160)}</Text>
                    ) : null}
                    {mod.requiredAction ? (
                      <Text size="small" color="color.text.subtle">
                        Required: {safeText(mod.requiredAction, 160)}
                      </Text>
                    ) : null}
                  </Stack>
                </Box>
              ))}
            </Stack>
          </Panel>

          <Panel
            title="Proposed actions"
            subtitle="Approve an action to create its Jira issue, or reject it."
          >
            <LoadingOrError loading={plans.loading} error={plans.error} />
            {!plans.loading && !plans.items.length ? (
              <Text color="color.text.subtle" size="small">
                No action plans were generated for this assessment.
              </Text>
            ) : null}
            <Stack space="space.150">
              {plans.items.map((plan) => (
                <ActionPlanRow
                  key={plan.id}
                  plan={plan}
                  fixture={fixture}
                  changeEvent={events.items.find((e) => normId(e.id) === eventId) || null}
                  jira={plan.jiraIssueKey ? jiraStatus[plan.jiraIssueKey] : null}
                  canManage={canManagePlans}
                  onChanged={() => plans.reload()}
                />
              ))}
            </Stack>
          </Panel>
        </>
      ) : null}
    </Stack>
  );
}

/**
 * Structured details persisted on the change event (previous and
 * new kickoff for fixture reschedules, fixture identity for
 * postponements). Renders nothing when the event carries no
 * details.
 */
function ChangeDetails({ details }) {
  if (!details || typeof details !== "object") return null;
  const fixture = details.fixture && typeof details.fixture === "object" ? details.fixture : null;
  const lines = [];
  if (details.previousKickoff) {
    lines.push(`Previous kickoff: ${formatDate(details.previousKickoff)}`);
  }
  if (details.newKickoff) {
    lines.push(`New kickoff: ${formatDate(details.newKickoff)}`);
  }
  if (!lines.length && !fixture) return null;
  return (
    <Stack space="space.025">
      {fixture?.opponent ? (
        <Text size="small" color="color.text.subtle">
          {safeText(fixture.opponent, 60)}
          {fixture.kickoffAt ? ` · ${formatDate(fixture.kickoffAt)}` : ""}
        </Text>
      ) : null}
      {lines.map((line) => (
        <Text key={line} size="small" color="color.text.subtle">
          {line}
        </Text>
      ))}
    </Stack>
  );
}

/**
 * One proposed action plan with its approve/reject controls. The
 * approve flow reserves the plan server-side (so two approvers
 * cannot create duplicate Jira issues), loads the user's real Jira
 * projects and then that project's issue types, creates-or-reuses
 * the issue via its unique label, and persists the returned key
 * through the action-plan PATCH endpoint.
 */
function ActionPlanRow({ plan, fixture, changeEvent, jira, canManage, onChanged }) {
  const [projects, setProjects] = useState(null); // null = not loaded
  const [projectKey, setProjectKey] = useState("");
  const [issueTypes, setIssueTypes] = useState(null); // null = not loaded
  const [issueTypesLoading, setIssueTypesLoading] = useState(false);
  const [issueTypesError, setIssueTypesError] = useState("");
  const [issueTypeId, setIssueTypeId] = useState("");
  const [priorities, setPriorities] = useState(null); // null = not loaded
  const [priorityName, setPriorityName] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const project = useMemo(
    () => (projects || []).find((p) => p.key === projectKey) || null,
    [projects, projectKey],
  );
  const issueTypeOptions = useMemo(
    () =>
      (issueTypes || []).map((t) => ({
        label: t.name,
        value: t.id,
      })),
    [issueTypes],
  );

  // Jira priorities are global (not per-project); an empty selection
  // leaves the issue at the project's default priority.
  const priorityOptions = useMemo(
    () => [
      { label: "Project default", value: "" },
      ...(priorities || []).map((p) => ({ label: p.name, value: p.name })),
    ],
    [priorities],
  );

  const linked = Boolean(plan.jiraIssueKey);
  const cancelled = plan.status === "cancelled";
  const decided = linked || cancelled || plan.status === "done";

  async function ensureProjects() {
    if (projects) return projects;
    const list = await fetchJiraProjects();
    setProjects(list);
    return list;
  }

  async function ensurePriorities() {
    if (priorities) return priorities;
    try {
      const list = await fetchJiraPriorities();
      setPriorities(list);
      return list;
    } catch {
      // Priority is optional: a lookup failure must not block approval.
      setPriorities([]);
      return [];
    }
  }

  async function loadIssueTypes(selectedProject) {
    setIssueTypesLoading(true);
    setIssueTypesError("");
    try {
      const types = await fetchJiraIssueTypes(selectedProject?.id || selectedProject?.key);
      setIssueTypes(types);
      if (!types.length) {
        setIssueTypesError("This project has no creatable issue types.");
      }
    } catch (err) {
      setIssueTypes([]);
      setIssueTypesError(err?.message || "Could not load Jira issue types.");
    } finally {
      setIssueTypesLoading(false);
    }
  }

  async function startApprove() {
    setError("");
    setNotice("");
    setBusy("projects");
    try {
      const [list] = await Promise.all([ensureProjects(), ensurePriorities()]);
      if (list.length && !projectKey) {
        const first = list[0];
        setProjectKey(first.key);
        setIssueTypes(null);
        setIssueTypeId("");
        void loadIssueTypes(first);
      }
    } catch (err) {
      setError(err?.message || "Could not load Jira projects.");
    } finally {
      setBusy("");
    }
  }

  function selectProject(option) {
    const key = option?.value || "";
    setProjectKey(key);
    // Issue types are per-project: always reset the selection and
    // reload when the project changes.
    setIssueTypeId("");
    setIssueTypes(null);
    setIssueTypesError("");
    const next = (projects || []).find((p) => p.key === key);
    if (next) void loadIssueTypes(next);
  }

  async function approve() {
    setError("");
    setNotice("");
    setBusy("approve");
    let approvalToken = null;
    try {
      // Reserve the approval server-side FIRST: only the token
      // holder may persist the Jira key, so two approvers cannot
      // each create an issue for the same plan.
      const reservation = await apiRequest(
        `${ACTION_PLANS}/${encodeURIComponent(plan.id)}/jira-approval`,
        { method: "POST" },
      );
      const grant = reservation?.data || {};
      if (grant.alreadyLinked && grant.jiraIssueKey) {
        setNotice(`This action is already linked to ${grant.jiraIssueKey}.`);
        onChanged();
        return;
      }
      approvalToken = grant.token || null;
      if (!approvalToken) {
        throw new Error("The backend did not return an approval reservation.");
      }

      // Staff-to-Atlassian mapping (account ids). Missing mapping
      // must never block approval: the issue is just left unassigned.
      let assigneeAccountId;
      try {
        const map = await apiRequest(`${JIRA_API}/staff-map`);
        assigneeAccountId = (map?.data || []).find(
          (m) => m.departmentKey === plan.departmentKey,
        )?.atlassianAccountId;
      } catch {
        assigneeAccountId = undefined;
      }

      // One coordination (parent) issue per fixture change; the
      // departmental task links to it. A coordination failure
      // degrades to an unlinked task rather than blocking approval.
      let coordinationKey;
      if (changeEvent?.id) {
        try {
          const coordination = await ensureCoordinationIssue({
            projectKey,
            issueTypeId,
            changeEvent,
            fixture,
            existingKey: changeEvent.jiraCoordinationKey,
          });
          coordinationKey = coordination.key;
          if (!changeEvent.jiraCoordinationKey) {
            await apiRequest(
              `${JIRA_API}/change-events/${encodeURIComponent(changeEvent.id)}/coordination`,
              { method: "POST", body: { issueKey: coordination.key } },
            );
          }
        } catch {
          coordinationKey = undefined;
        }
      }

      const result = await createJiraIssueFromActionPlan({
        projectKey,
        issueTypeId,
        actionPlan: plan,
        fixture,
        assigneeAccountId,
        priorityName: priorityName || undefined,
        linkToIssueKey: coordinationKey,
      });
      // Persist the authoritative key with the reservation token;
      // the same-key retry is idempotent so a repeated approve
      // cannot duplicate the link.
      await apiRequest(`${ACTION_PLANS}/${encodeURIComponent(plan.id)}`, {
        method: "PATCH",
        body: {
          jiraIssueKey: result.key,
          jiraApprovalToken: approvalToken,
          ...(plan.status === "open" || plan.status === "waiting"
            ? { status: "in_progress" }
            : {}),
        },
      });
      setNotice(
        result.reused
          ? `Reused existing Jira issue ${result.key}.`
          : `Created Jira issue ${result.key}.`,
      );
      onChanged();
    } catch (err) {
      // Free the reservation so another approver (or a retry) is
      // not blocked by an approval that never produced an issue.
      if (approvalToken) {
        await apiRequest(
          `${ACTION_PLANS}/${encodeURIComponent(plan.id)}/jira-approval/release`,
          { method: "POST", body: { token: approvalToken } },
        ).catch(() => {});
      }
      setError(err?.message || "Jira issue creation failed.");
    } finally {
      setBusy("");
    }
  }

  async function reject() {
    setError("");
    setNotice("");
    setBusy("reject");
    try {
      await apiRequest(`${ACTION_PLANS}/${encodeURIComponent(plan.id)}`, {
        method: "PATCH",
        body: { status: "cancelled" },
      });
      onChanged();
    } catch (err) {
      setError(err?.message || "Could not reject the action plan.");
    } finally {
      setBusy("");
    }
  }

  return (
    <Box xcss={rowStyles}>
      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.025">
            <Inline space="space.100" alignBlock="center">
              <Text weight="semibold">{safeText(plan.title, 90)}</Text>
              {plan.jiraIssueKey ? <Lozenge appearance="inprogress">{plan.jiraIssueKey}</Lozenge> : null}
            </Inline>
            <Text color="color.text.subtle" size="small">
              {[
                departmentLabel(plan.departmentKey) || null,
                plan.status === "waiting"
                  ? "Waiting for a new fixture date"
                  : plan.dueOn
                    ? `Due ${formatDate(plan.dueOn)}`
                    : "No due date",
                jira?.status ? `Jira: ${jira.status}` : null,
                plan.ownerId ? `Owner ${safeText(plan.ownerId, 24)}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </Stack>
          <Inline space="space.100" alignBlock="center">
            <StatusBadge status={plan.status} />
            {plan.jiraIssueKey && jira?.url ? <Link href={jira.url}>Open in Jira</Link> : null}
            {!plan.jiraIssueKey && jira?.url ? <Link href={jira.url}>Jira</Link> : null}
          </Inline>
        </Inline>

        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {notice ? <SectionMessage appearance="success">{notice}</SectionMessage> : null}

        {!decided && !canManage ? (
          <Text color="color.text.subtle" size="small">
            Approval is restricted to staff and administrators.
          </Text>
        ) : null}

        {!decided && canManage ? (
          <Stack space="space.100">
            {!projects ? (
              <Inline space="space.100">
                <Button
                  appearance="primary"
                  isDisabled={busy !== ""}
                  onClick={() => void startApprove()}
                >
                  {busy === "projects" ? "Loading Jira…" : "Approve & create Jira task"}
                </Button>
                <Button appearance="subtle" isDisabled={busy !== ""} onClick={() => void reject()}>
                  {busy === "reject" ? "Rejecting…" : "Reject"}
                </Button>
              </Inline>
            ) : (
              <>
                <Inline space="space.150" shouldWrap alignBlock="end">
                  <Field label="Jira project">
                    <Select
                      options={(projects || []).map((p) => ({ label: `${p.name} (${p.key})`, value: p.key }))}
                      value={optionValue(
                        (projects || []).map((p) => ({ label: `${p.name} (${p.key})`, value: p.key })),
                        projectKey,
                      )}
                      onChange={selectProject}
                    />
                  </Field>
                  <Field label="Issue type">
                    <Select
                      options={issueTypeOptions}
                      value={optionValue(issueTypeOptions, issueTypeId)}
                      onChange={(option) => setIssueTypeId(option?.value || "")}
                      isDisabled={issueTypesLoading || !issueTypes}
                    />
                  </Field>
                  <Field label="Priority">
                    <Select
                      options={priorityOptions}
                      value={optionValue(priorityOptions, priorityName)}
                      onChange={(option) => setPriorityName(option?.value || "")}
                    />
                  </Field>
                </Inline>
                {issueTypesLoading ? (
                  <Inline alignBlock="center" space="space.100">
                    <Spinner size="small" />
                    <Text color="color.text.subtle" size="small">Loading issue types…</Text>
                  </Inline>
                ) : null}
                {issueTypesError ? (
                  <SectionMessage appearance="warning">{issueTypesError}</SectionMessage>
                ) : null}
                {!issueTypesLoading && issueTypes && !issueTypeOptions.length && !issueTypesError ? (
                  <Text color="color.text.subtle" size="small">
                    No issue types available for this project.
                  </Text>
                ) : null}
                <Inline space="space.100">
                  <Button
                    appearance="primary"
                    isDisabled={
                      busy !== "" ||
                      !projectKey ||
                      !issueTypeId ||
                      issueTypesLoading ||
                      !issueTypeOptions.length
                    }
                    onClick={() => void approve()}
                  >
                    {busy === "approve" ? "Creating…" : "Create Jira issue"}
                  </Button>
                  <Button appearance="subtle" isDisabled={busy !== ""} onClick={() => void reject()}>
                    Reject
                  </Button>
                </Inline>
              </>
            )}
          </Stack>
        ) : null}

        {busy === "approve" || busy === "projects" ? <Spinner size="small" /> : null}
      </Stack>
    </Box>
  );
}
