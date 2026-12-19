import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Checkbox, Heading, Inline, Label, Link, Lozenge, SectionMessage, Select, Spinner, Stack, Text, xcss } from "@forge/react";

import { useApiList, formatDate } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";
import { canSeePage } from "../../workflows/permissions";
import { ACTION_SOURCES, toActionRows } from "./my-actions-utils";
import { enrichActionRows } from "./jira-actions-utils";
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
 * Action Queue: one inbox over matchweek tasks, matchday checklist
 * items and fixture-change action plans. Each row opens the module
 * section that owns the record.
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
  // requestJira - but ONLY the issues internal records explicitly
  // link to. With no linked keys the request is skipped entirely;
  // the queue never lists every unresolved issue assigned to the
  // user. A jiraKey stored on a MATCHDAY CONTROL record is only a
  // reference - the authoritative key/title/assignee/due/status
  // come from Jira itself, and Jira's own permissions decide
  // visibility.
  const [jira, setJira] = useState({ loading: true, rows: [], unavailable: false });
  useEffect(() => {
    if (loading) return undefined;
    if (!linkedKeysKey) {
      setJira({ loading: false, rows: [], unavailable: false });
      return undefined;
    }
    let alive = true;
    setJira((prev) => (prev.loading ? prev : { ...prev, loading: true }));
    fetchJiraWorkItems({ issueKeys: linkedKeysKey.split(",") })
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

  const overdue = displayRows.filter((row) => row.overdue).length;

  // Execution-view filters: narrow the queue by work source, to
  // Jira-linked rows only, or to overdue work only.
  const [sourceFilter, setSourceFilter] = useState("");
  const [jiraOnly, setJiraOnly] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(false);

  const sourceOptions = useMemo(
    () => [
      { label: "All sources", value: "" },
      ...ACTION_SOURCES.map((s) => ({ label: s.label, value: s.id })),
    ],
    [],
  );

  const filteredRows = useMemo(
    () =>
      displayRows.filter((row) => {
        if (sourceFilter && row.source.id !== sourceFilter) return false;
        if (jiraOnly && !row.jiraKey) return false;
        if (overdueOnly && !row.overdue) return false;
        return true;
      }),
    [displayRows, sourceFilter, jiraOnly, overdueOnly],
  );

  return (
    <Stack space="space.200">
      <Box xcss={panelStyles}>
        <Stack space="space.100">
          <Inline spread="space-between" alignBlock="center">
            <Heading as="h2">Action Queue</Heading>
            <Inline space="space.100" alignBlock="center">
              {loading ? <Spinner size="small" /> : null}
              <Lozenge appearance={overdue ? "removed" : "success"}>{overdue} overdue</Lozenge>
              <Lozenge appearance="default">{displayRows.length} open</Lozenge>
            </Inline>
          </Inline>
          <Text color="color.text.subtle" size="small">
            Matchweek tasks, fixture changes and operational actions requiring attention. Rows linked to Jira show the issue's authoritative assignee, due date and status.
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
      <Inline space="space.200" shouldWrap alignBlock="center">
        <Inline space="space.100" alignBlock="center">
          <Label labelFor="action-queue-source">Source</Label>
          <Select
            id="action-queue-source"
            options={sourceOptions}
            value={sourceOptions.find((o) => o.value === sourceFilter) || sourceOptions[0]}
            onChange={(option) => setSourceFilter(option?.value || "")}
          />
        </Inline>
        <Checkbox
          id="action-queue-jira-only"
          isChecked={jiraOnly}
          onChange={(event) => setJiraOnly(Boolean(event.target.checked))}
          label="Jira-linked only"
        />
        <Checkbox
          id="action-queue-overdue-only"
          isChecked={overdueOnly}
          onChange={(event) => setOverdueOnly(Boolean(event.target.checked))}
          label="Overdue only"
        />
      </Inline>
      {!loading && !filteredRows.length ? (
        <SectionMessage appearance="success">
          {displayRows.length ? "No actions match the current filters." : "Nothing needs attention right now."}
        </SectionMessage>
      ) : null}
      {filteredRows.slice(0, 60).map((row) => (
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
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
              {row.jira ? (
                <Inline space="space.150" shouldWrap>
                  <Text color="color.text.subtle" size="small">
                    Jira assignee: {row.jira.owner || "Unassigned"}
                  </Text>
                  <Text color="color.text.subtle" size="small">
                    Jira due: {row.jira.due ? formatDate(row.jira.due) : "None"}
                  </Text>
                  <Text color="color.text.subtle" size="small">
                    Jira status: {row.jira.status || "Unknown"}
                  </Text>
                </Inline>
              ) : null}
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
