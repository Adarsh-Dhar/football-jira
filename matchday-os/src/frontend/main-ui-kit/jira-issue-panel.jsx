import React, { useEffect, useState } from "react";
import { view } from "@forge/bridge";
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from "@forge/react";

import { apiRequest, extractCollection, setActiveClubId } from "./api";

const App = () => {
  const [loading, setLoading] = useState(true);
  const [club, setClub] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [kpiCount, setKpiCount] = useState(null);
  const [error, setError] = useState("");
  // When the panel is opened from a Jira issue, surface the issue key
  // so club records linked to it (jiraIssueKey/jiraKey fields shown in
  // My Actions) are easy to correlate.
  const [issueKey, setIssueKey] = useState("");

  useEffect(() => {
    view
      .getContext()
      .then((context) => {
        const key = context?.extension?.issue?.key || context?.issue?.key || "";
        if (key) setIssueKey(key);
      })
      .catch(() => {});
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const context = await apiRequest("/forge/bootstrap", { skipClubContext: true });
      const memberships = context.clubs || [];
      if (!memberships.length) {
        throw new Error("Your Atlassian account has not been assigned to a MATCHDAY CONTROL club.");
      }
      const active = memberships.find((item) => item.clubId === context.activeClubId) || memberships[0];
      setClub(active);
      setActiveClubId(active.clubId);

      const [notificationResult, kpiResult] = await Promise.allSettled([
        apiRequest("/modules/club-command-centre/notifications?status=unread&page=1&pageSize=5"),
        apiRequest("/modules/club-command-centre/kpis?page=1&pageSize=25"),
      ]);

      if (notificationResult.status === "fulfilled") {
        setNotifications(extractCollection(notificationResult.value).items);
      }
      if (kpiResult.status === "fulfilled") {
        const collection = extractCollection(kpiResult.value);
        setKpiCount(collection.meta?.total ?? collection.items.length);
      }
      if (notificationResult.status === "rejected" && kpiResult.status === "rejected") {
        throw notificationResult.reason;
      }
    } catch (loadError) {
      setError(loadError?.message || "Could not connect to MATCHDAY CONTROL.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <Box padding="space.200">
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h2">MATCHDAY CONTROL</Heading>
          <Lozenge appearance={error ? "removed" : loading ? "inprogress" : "success"}>
            {error ? "Unavailable" : loading ? "Connecting" : "Connected"}
          </Lozenge>
        </Inline>
        {loading ? (
          <Inline alignBlock="center" space="space.100">
            <Spinner size="small" />
            <Text color="color.text.subtle">Loading club summary…</Text>
          </Inline>
        ) : null}
        {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}
        {club ? <Text weight="semibold">{club.clubName}</Text> : null}
        {issueKey ? <Lozenge appearance="inprogress">{issueKey}</Lozenge> : null}
        {!loading && !error ? (
          <>
            <Inline space="space.100">
              <Lozenge appearance="information">{kpiCount ?? 0} KPIs</Lozenge>
              <Lozenge appearance={notifications.length ? "warning" : "success"}>{notifications.length} unread alerts</Lozenge>
            </Inline>
            <Stack space="space.100">
              <Heading as="h4">Needs attention</Heading>
              {notifications.length ? notifications.slice(0, 3).map((item, index) => (
                <Box key={item.id || index} backgroundColor="color.background.neutral" padding="space.100">
                  <Stack space="space.050">
                    <Text weight="semibold">{item.title || "Notification"}</Text>
                    {item.severity ? <Text color="color.text.subtle" size="small">{item.severity}</Text> : null}
                  </Stack>
                </Box>
              )) : <Text color="color.text.subtle" size="small">No unread Command Centre notifications.</Text>}
            </Stack>
          </>
        ) : null}
        <Button appearance="subtle" onClick={load} isDisabled={loading}>Refresh summary</Button>
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(<App />);
