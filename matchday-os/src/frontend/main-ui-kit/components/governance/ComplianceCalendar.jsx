import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const GOV = "/modules/club-structure-hierarchy-governance";
const ETHICS = "/modules/club-ethics-conduct-compliance";

/**
 * ComplianceCalendar merges governance calendar items, upcoming
 * audit due dates and policy review dates into one chronological
 * list. Overdue items are flagged so compliance owners can act
 * before they lapse.
 */
export default function ComplianceCalendar() {
  const calendar = useApiList(`${GOV}/governance-calendar`, { pageSize: 200 });
  const audits = useApiList(`${ETHICS}/audits`, { pageSize: 100 });
  const policies = useApiList(`${GOV}/policies`, { pageSize: 100 });
  const ethicsPolicies = useApiList(`${ETHICS}/policies`, { pageSize: 100 });

  const today = new Date().toISOString().slice(0, 10);
  const items = [];
  for (const c of calendar.items) {
    if (!c.dueOn) continue;
    items.push({ kind: "Calendar", title: c.title, due: c.dueOn, status: c.status, overdue: c.dueOn < today && !["done", "completed"].includes(c.status) });
  }
  for (const a of audits.items) {
    if (!a.dueOn) continue;
    items.push({ kind: "Audit", title: a.title, due: a.dueOn, status: a.status, overdue: a.dueOn < today && !["complete", "completed", "closed"].includes(a.status) });
  }
  for (const p of [...policies.items, ...ethicsPolicies.items]) {
    const review = p.reviewOn || p.effectiveFrom;
    if (!review) continue;
    items.push({ kind: "Policy", title: p.title, due: review, status: p.status, overdue: false });
  }
  items.sort((a, b) => String(a.due).localeCompare(String(b.due)));

  return (
    <Panel title="Compliance calendar" subtitle="Calendar items, audit due dates and policy reviews.">
      <Stack space="space.100">
        {items.slice(0, 12).map((item, i) => (
          <Inline key={i} space="space.200" alignBlock="center">
            <Text size="small" color="color.text.subtle" style={{ minWidth: 90 }}>
              {safeText(String(item.due).slice(0, 10), 20)}
            </Text>
            <Text size="small" style={{ minWidth: 70 }}>{item.kind}</Text>
            <Stack space="space.025" style={{ flex: 1 }}>
              <Text size="small">{safeText(item.title, 100)}</Text>
            </Stack>
            {item.overdue ? <StatusBadge status="overdue" /> : item.status ? <StatusBadge status={item.status} /> : null}
          </Inline>
        ))}
        {items.length === 0 ? (
          <Text size="small" color="color.text.subtle">Nothing scheduled.</Text>
        ) : null}
      </Stack>
    </Panel>
  );
}
