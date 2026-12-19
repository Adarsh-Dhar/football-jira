import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Inline,
  Link,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  useProductContext,
} from "@forge/react";

import { apiRequest, setActiveClubId } from "../main-ui-kit/api";
import { formatDate } from "../main-ui-kit/components/shared/text";
import {
  fixtureLabel,
  issueKeyFromContext,
  panelState,
} from "./issue-panel-utils";

// SCOUT Context: the recruitment module resolves the scouting
// assignment linked to this Jira issue and returns the player,
// scout, fixture and report details.
const JIRA_API =
  "/modules/recruitment-scouting-talent-identification/scouting-assignments/jira-issues";

function Row({ label, children }) {
  return (
    <Inline spread="space-between">
      <Text color="color.text.subtle">{label}</Text>
      {children}
    </Inline>
  );
}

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
        const res = await apiRequest(
          `${JIRA_API}/${encodeURIComponent(issueKey)}/context`,
        );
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
  if (!issueKey) return <Text>Open a Jira issue to see its SCOUT context.</Text>;

  const state = panelState(error);
  if (state === "unlinked") {
    return <Text>This issue is not linked to a SCOUT DESK assignment.</Text>;
  }
  if (state === "denied") {
    return (
      <SectionMessage appearance="warning">
        <Text>You do not have access to SCOUT DESK data for this club.</Text>
      </SectionMessage>
    );
  }
  if (state === "error") {
    return (
      <SectionMessage appearance="error">
        <Text>SCOUT context could not be loaded.</Text>
      </SectionMessage>
    );
  }
  if (!data) return <Spinner />;

  const fixture = fixtureLabel(data.fixture);
  return (
    <Stack space="space.100">
      <Text weight="semibold">{data.title}</Text>
      {data.jiraNeedsReview ? (
        <SectionMessage appearance="warning">
          <Text>
            This Jira issue was closed or deleted in Jira. Review the
            assignment in SCOUT DESK - completing it still requires a
            submitted scouting report.
          </Text>
        </SectionMessage>
      ) : null}
      <Row label="Target player">
        <Text>
          {data.target?.name || "—"}
          {data.target?.profileUrl ? (
            <>
              {" "}
              <Link href={data.target.profileUrl}>profile</Link>
            </>
          ) : null}
        </Text>
      </Row>
      <Row label="Position">
        <Text>{data.target?.position || "—"}</Text>
      </Row>
      <Row label="Current club">
        <Text>{data.target?.currentClub || "—"}</Text>
      </Row>
      <Row label="Scout responsible">
        <Text>{data.scout?.name || "—"}</Text>
      </Row>
      <Row label="Assigned fixture">
        <Text>{fixture || "—"}</Text>
      </Row>
      <Row label="Observation deadline">
        <Text>{data.dueOn ? formatDate(data.dueOn) : "—"}</Text>
      </Row>
      <Row label="Assignment status">
        <Lozenge>{data.status}</Lozenge>
      </Row>
      <Row label="Jira status">
        <Text>{data.jiraStatus || "—"}</Text>
      </Row>
      {data.report ? (
        <Row label="Scouting report">
          <Text>
            {data.report.title || "Submitted report"}
            {data.report.recommendation
              ? ` · ${data.report.recommendation}`
              : ""}
            {data.report.submittedAt
              ? ` · ${formatDate(String(data.report.submittedAt).slice(0, 10))}`
              : ""}
          </Text>
        </Row>
      ) : null}
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <Panel />
  </React.StrictMode>,
);
