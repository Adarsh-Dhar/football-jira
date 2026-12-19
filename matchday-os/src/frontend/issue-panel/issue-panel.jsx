import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  useProductContext,
} from "@forge/react";

import { apiRequest, setActiveClubId } from "../main-ui-kit/api";
import {
  issueKeyFromContext,
  kickoffLines,
  panelState,
} from "./issue-panel-utils";

const JIRA_API = "/modules/change-impact-engine/jira";

function Panel() {
  const context = useProductContext();
  const issueKey = issueKeyFromContext(context);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!issueKey) return;
    let cancelled = false;
    (async () => {
      try {
        // Club comes from the verified membership, never the panel.
        const boot = await apiRequest("/forge/bootstrap", { skipClubContext: true });
        const memberships = boot?.data?.clubs || boot?.clubs || [];
        const activeId = boot?.data?.activeClubId || boot?.activeClubId;
        const club = memberships.find((m) => m.clubId === activeId) || memberships[0];
        if (club) setActiveClubId(club.clubId);
        const res = await apiRequest(`${JIRA_API}/issues/${encodeURIComponent(issueKey)}`);
        if (!cancelled) setData(res?.data || null);
      } catch (e) {
        if (!cancelled) setError(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [issueKey]);

  if (!context) return <Spinner />;
  if (!issueKey) return <Text>Open a Jira issue to see its MATCHDAY context.</Text>;

  const state = panelState(error);
  if (state === "unlinked") {
    return <Text>This issue is not linked to a MATCHDAY CONTROL action.</Text>;
  }
  if (state === "denied") {
    return (
      <SectionMessage appearance="warning">
        <Text>You do not have access to MATCHDAY CONTROL data for this club.</Text>
      </SectionMessage>
    );
  }
  if (state === "error") {
    return (
      <SectionMessage appearance="error">
        <Text>MATCHDAY context could not be loaded.</Text>
      </SectionMessage>
    );
  }
  if (!data) return <Spinner />;

  const kickoff = kickoffLines(data.details);
  return (
    <Stack space="space.100">
      <Text weight="semibold">{data.changeTitle}</Text>
      {data.jiraNeedsReview ? (
        <SectionMessage appearance="warning">
          <Text>A linked Jira issue was deleted. Review this action in MATCHDAY CONTROL.</Text>
        </SectionMessage>
      ) : null}
      {kickoff.map((l) => (
        <Inline key={l.label} spread="space-between">
          <Text color="color.text.subtle">{l.label}</Text>
          <Text>{l.value}</Text>
        </Inline>
      ))}
      <Inline spread="space-between">
        <Text color="color.text.subtle">Department</Text>
        <Text>{data.departmentKey || "—"}</Text>
      </Inline>
      <Inline spread="space-between">
        <Text color="color.text.subtle">Deadline</Text>
        <Text>{data.dueOn || "—"}</Text>
      </Inline>
      <Inline spread="space-between">
        <Text color="color.text.subtle">Action status</Text>
        <Lozenge>{data.status}</Lozenge>
      </Inline>
      {data.siblings?.length ? (
        <Stack space="space.050">
          <Text weight="semibold">Related tasks</Text>
          {data.siblings.map((s) => (
            <Inline key={s.jiraIssueKey} spread="space-between">
              <Text>{s.jiraIssueKey} · {s.departmentKey || s.title}</Text>
              <Lozenge>{s.jiraStatus || s.status}</Lozenge>
            </Inline>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <Panel />
  </React.StrictMode>,
);
