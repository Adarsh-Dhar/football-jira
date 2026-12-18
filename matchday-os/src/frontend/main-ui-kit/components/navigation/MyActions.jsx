import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Heading, Inline, Link, Lozenge, SectionMessage, Spinner, Stack, Text, xcss } from "@forge/react";

import { useApiList, formatDate } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";
import { canSeePage } from "../../workflows/permissions";
import { ACTION_SOURCES, toActionRows } from "./my-actions-utils";
import { dedupeAgainstInternal, enrichActionRows } from "./jira-actions-utils";
import { fetchJiraWorkItems } from "./jira-actions";
import { getArea, sectionVisible, sectionTargets, viewVisible } from "../../workflows/navigation-catalog";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const rowStyles = xcss({
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.100",
});

// An action may live in an Admin-only section or a gated view; disable
// Open for roles that cannot see the section AND its target view.
function canOpen([areaId, sectionId, viewId], roles) {
  const section = getArea(areaId)?.sections.find((s) => s.id === sectionId);
  if (!section || !sectionVisible(section, roles)) return false;
  if (!viewId || !section.views) return true;
  const view = sectionTargets(section).find((v) => v.id === viewId);
  return Boolean(view && viewVisible(view, roles));
}

function useSource(source, roles) {
  const enabled = canSeePage(source.access, roles);
  const list = useApiList(source.path, { enabled, pageSize: 100 });
  return { source, enabled, ...list };
}

/**
 * My Actions: one inbox over tasks, approvals, dependencies and
 * AI-proposed actions that already exist in their own modules. Each
 * row opens the module section that owns the record.
 */
export default function MyActions({ roles = [], onNavigate }) {
  // ACTION_SOURCES is a constant array, so the hook order is stable.
  const results = ACTION_SOURCES.map((source) => useSource(source, roles));
  const loading = results.some((r) => r.enabled && r.loading);
  const failed = results.filter((r) => r.enabled && r.error).length;

  const rows = useMemo(() => {
    const now = Date.now();
    return results
      .flatMap((r) => (r.enabled && !r.error ? toActionRows(r.source, r.items, now) : []))
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.dueMs - b.dueMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results.map((r) => r.items.length + String(r.loading)).join("|")]);

  // Jira keys referenced by internal records. Passed to Jira so the
  // linked issues can be fetched even when they are assigned to
  // someone else or already resolved - requestJira still enforces the
  // signed-in user's browse permissions.
  const linkedKeysKey = useMemo(
    () => [...new Set(rows.map((row) => row.jiraKey).filter(Boolean))].join(","),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows.map((row) => row.jiraKey).join("|")],
  );

  // Real Jira work items, fetched as the signed-in user via
  // requestJira. A jiraKey stored on a MATCHDAY OS record is only a
  // reference - the authoritative key/title/assignee/due/status come
  // from Jira itself, and Jira's own permissions decide visibility.
  // The fetch waits for the internal sources so linked keys are known.
  const [jira, setJira] = useState({ loading: true, rows: [], unavailable: false });
  useEffect(() => {
    if (loading) return undefined;
    let alive = true;
    setJira((prev) => (prev.loading ? prev : { ...prev, loading: true }));
    fetchJiraWorkItems({ issueKeys: linkedKeysKey ? linkedKeysKey.split(",") : [] })
      .then(({ rows: jiraIssueRows }) => {
        if (alive) setJira({ loading: false, rows: jiraIssueRows, unavailable: false });
      })
      .catch(() => {
        if (alive) setJira({ loading: false, rows: [], unavailable: true });
      });
    return () => {
      alive = false;
    };
  }, [loading, linkedKeysKey]);

  // Internal rows linked to a fetched Jira issue are enriched with
  // Jira's authoritative assignee/due/status instead of only showing
  // the record's own jiraKey badge.
  const displayRows = useMemo(
    () => enrichActionRows(rows, jira.rows),
    [rows, jira.rows],
  );

  // Issues already represented by an internal record's jiraKey are
  // not repeated - the internal row carries the badge instead.
  const jiraRows = useMemo(
    () => dedupeAgainstInternal(jira.rows, rows),
    [jira.rows, rows],
  );

  const overdue = displayRows.filter((row) => row.overdue).length;

  return (
    <Stack space="space.200">
      <Box xcss={panelStyles}>
        <Stack space="space.100">
          <Inline spread="space-between" alignBlock="center">
            <Heading as="h2">My Actions</Heading>
            <Inline space="space.100" alignBlock="center">
              {loading ? <Spinner size="small" /> : null}
              <Lozenge appearance={overdue ? "removed" : "success"}>{overdue} overdue</Lozenge>
              <Lozenge appearance="default">{displayRows.length} open</Lozenge>
            </Inline>
          </Inline>
          <Text color="color.text.subtle" size="small">
            Tasks, approvals, dependencies and AI-proposed actions from across the club. Rows linked to Jira show the issue's authoritative assignee, due date and status.
          </Text>
        </Stack>
      </Box>
      {failed ? (
        <SectionMessage appearance="information">
          {failed} source{failed > 1 ? "s were" : " was"} unavailable for your account and {failed > 1 ? "are" : "is"} not shown.
        </SectionMessage>
      ) : null}
      {jira.unavailable ? (
        <SectionMessage appearance="information">
          Jira work items are not available for your account.
        </SectionMessage>
      ) : null}
      {jiraRows.length ? (
        <Stack space="space.150">
          <Heading as="h3">Jira work items</Heading>
          {jiraRows.map((row) => (
            <Box key={row.key} xcss={rowStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Stack space="space.025">
                  <Inline space="space.100" alignBlock="center">
                    <Lozenge appearance="inprogress">{row.jiraKey}</Lozenge>
                    <Text weight="semibold">{row.title}</Text>
                  </Inline>
                  <Text color="color.text.subtle" size="small">
                    {[row.owner, row.due ? `Due ${formatDate(row.due)}` : "No due date", row.status]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </Stack>
                {row.url ? <Link href={row.url}>Open in Jira</Link> : null}
              </Inline>
            </Box>
          ))}
        </Stack>
      ) : null}
      {!loading && !displayRows.length && !jiraRows.length ? (
        <SectionMessage appearance="success">Nothing needs attention right now.</SectionMessage>
      ) : null}
      {displayRows.slice(0, 60).map((row) => (
        <Box key={row.key} xcss={rowStyles}>
          <Inline spread="space-between" alignBlock="center">
            <Stack space="space.025">
              <Inline space="space.100" alignBlock="center">
                <Lozenge appearance="default">{row.source.label}</Lozenge>
                {row.jiraKey ? <Lozenge appearance="inprogress">{row.jiraKey}</Lozenge> : null}
                <Text weight="semibold">{row.title}</Text>
              </Inline>
              <Text color="color.text.subtle" size="small">
                {[
                  row.owner,
                  row.due ? `Due ${formatDate(row.due)}` : "No due date",
                  row.jira?.status ? `Jira: ${row.jira.status}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </Stack>
            <Inline space="space.100" alignBlock="center">
              {row.overdue ? <Lozenge appearance="removed">Overdue</Lozenge> : null}
              <StatusBadge status={row.status} />
              {row.jira?.url ? <Link href={row.jira.url}>Jira</Link> : null}
              <Button appearance="subtle" isDisabled={!canOpen(row.source.go, roles)} onClick={() => onNavigate(...row.source.go)}>Open</Button>
            </Inline>
          </Inline>
        </Box>
      ))}
    </Stack>
  );
}
