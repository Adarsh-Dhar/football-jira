import React from "react";
import { Box, Inline, ProgressBar, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const ETHICS = "/modules/club-ethics-conduct-compliance";

/**
 * AuditProgramPanel is the audit programme view: every scheduled
 * audit with its progress through planned → in_progress → complete,
 * plus the open audit actions that gate completion.
 */
export default function AuditProgramPanel() {
  const audits = useApiList(`${ETHICS}/audits`, { pageSize: 100 });
  const actions = useApiList(`${ETHICS}/audit-actions`, { pageSize: 200 });

  const openActions = actions.items.filter((a) => !["done", "completed", "closed"].includes(a.status));
  const completed = audits.items.filter((a) => ["complete", "completed"].includes(a.status)).length;
  const inProgress = audits.items.filter((a) => a.status === "in_progress").length;
  const pct = audits.items.length ? Math.round((completed / audits.items.length) * 100) : 0;

  const actionsByAudit = {};
  for (const a of actions.items) {
    if (!a.auditId) continue;
    actionsByAudit[a.auditId] = actionsByAudit[a.auditId] || { total: 0, done: 0 };
    actionsByAudit[a.auditId].total += 1;
    if (["done", "completed", "closed"].includes(a.status)) actionsByAudit[a.auditId].done += 1;
  }

  return (
    <Panel title="Audit programme" subtitle="Scheduled audits and remediation actions.">
      <Stack space="space.200">
        <Inline shouldWrap space="space.200">
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Audits</Text>
            <Text weight="semibold">{audits.items.length}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">In progress</Text>
            <Text weight="semibold">{inProgress}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Complete</Text>
            <Text weight="semibold">{completed}</Text>
          </Stack>
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">Open actions</Text>
            <Text weight="semibold">{openActions.length}</Text>
          </Stack>
        </Inline>
        <ProgressBar percentage={pct} />
        {audits.items.slice(0, 8).map((audit) => {
          const prog = actionsByAudit[audit.id];
          return (
            <Inline key={audit.id} space="space.200" alignBlock="center">
              <Box xcss={{ flexGrow: 1 }}><Stack space="space.025">
                <Text size="small">{safeText(audit.title, 80)}</Text>
                <Text size="small" color="color.text.subtle">
                  {prog ? `${prog.done}/${prog.total} actions done` : "No actions"}
                  {audit.dueOn ? ` · due ${safeText(String(audit.dueOn).slice(0, 10), 20)}` : ""}
                </Text>
              </Stack></Box>
              {audit.status ? <StatusBadge status={audit.status} /> : null}
            </Inline>
          );
        })}
        {audits.items.length === 0 ? (
          <Text size="small" color="color.text.subtle">No audits scheduled.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
