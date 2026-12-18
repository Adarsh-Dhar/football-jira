import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Heading, Inline, Link, Lozenge, SectionMessage, Spinner, Stack, Text, xcss } from "@forge/react";

import { useApiList, formatDate } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";
import { canSeePage } from "../../workflows/permissions";
import { ACTION_SOURCES, toActionRows } from "./my-actions-utils";
import { dedupeAgainstInternal } from "./jira-actions-utils";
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

  // Real Jira work items, fetched as the signed-in user via
  // requestJira. A jiraKey stored on a MATCHDAY OS record is only a
  // reference - the authoritative key/title/assignee/due/status come
  // from Jira itself, and Jira's own permissions decide visibility.
  const [jira, setJira] = useState({ loading: true, rows: [], unavailable: false });
  useEffect(() => {
    let alive = true;
    fetchJiraWorkItems()
      .then(({ rows }) => {
        if (alive) setJira({ loading: false, rows, unavailable: false });
      })
      .catch(() => {
        if (alive) setJira({ loading: false, rows: [], unavailable: true });
      });
    return () => {
      alive = false;
    };
  }, []);

  const rows = useMemo(() => {
    const now = Date.now();
    return results
      .flatMap((r) => (r.enabled && !r.error ? toActionRows(r.source, r.items, now) : []))
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.dueMs - b.dueMs);
  }, [results.map((r) => r.items.length + String(r.loading)).join("|")]);

  // Issues already represented by an internal record's jiraKey are
  // not repeated - the internal row carries the badge instead.
  const jiraRows = useMemo(
    () => dedupeAgainstInternal(jira.rows, rows),
    [jira.rows, rows],
  );

  const overdue = rows.filter((row) => row.overdue).length;

  return (
    <Stack space="space.200">
      <Box xcss={panelStyles}>
        <Stack space="space.100">
          <Inline spread="space-between" alignBlock="center">
            <Heading as="h2">My Actions</Heading>
            <Inline space="space.100" alignBlock="center">
              {loading ? <Spinner size="small" /> : null}
              <Lozenge appearance={overdue ? "removed" : "success"}>{overdue} overdue</Lozenge>
              <Lozenge appearance="default">{rows.length} open</Lozenge>
            </Inline>
          </Inline>
          <Text color="color.text.subtle" size="small">
            Tasks, approvals, dependencies and AI-proposed actions from across the club. Statuses come from the original records.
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
      {!loading && !rows.length && !jiraRows.length ? (
        <SectionMessage appearance="success">Nothing needs attention right now.</SectionMessage>
      ) : null}
      {rows.slice(0, 60).map((row) => (
        <Box key={row.key} xcss={rowStyles}>
          <Inline spread="space-between" alignBlock="center">
            <Stack space="space.025">
              <Inline space="space.100" alignBlock="center">
                <Lozenge appearance="default">{row.source.label}</Lozenge>
                {row.jiraKey ? <Lozenge appearance="inprogress">{row.jiraKey}</Lozenge> : null}
                <Text weight="semibold">{row.title}</Text>
              </Inline>
              <Text color="color.text.subtle" size="small">
                {row.owner ? `${row.owner} · ` : ""}{row.due ? `Due ${formatDate(row.due)}` : "No due date"}
              </Text>
            </Stack>
            <Inline space="space.100" alignBlock="center">
              {row.overdue ? <Lozenge appearance="removed">Overdue</Lozenge> : null}
              <StatusBadge status={row.status} />
              <Button appearance="subtle" isDisabled={!canOpen(row.source.go, roles)} onClick={() => onNavigate(...row.source.go)}>Open</Button>
            </Inline>
          </Inline>
        </Box>
      ))}
    </Stack>
  );
}
