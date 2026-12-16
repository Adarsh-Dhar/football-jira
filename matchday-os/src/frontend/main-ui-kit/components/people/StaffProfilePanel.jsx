import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { formatDate, safeText, useApiList } from "../shared/ui";
import PerformanceReviewPanel from "./PerformanceReviewPanel";

const HR = "/modules/staff-management-human-resources";

/**
 * StaffProfilePanel is the specialised expanded-row view for a staff
 * member: role details plus their employment contracts, leave
 * requests, onboarding/offboarding checklist progress, department
 * transfers and performance reviews - all filtered client-side from
 * the HR list endpoints.
 */
export default function StaffProfilePanel({ row }) {
  const contracts = useApiList(`${HR}/contracts`, { pageSize: 100 });
  const leave = useApiList(`${HR}/leave-requests`, { pageSize: 100 });
  const onboarding = useApiList(`${HR}/onboarding-tasks`, { pageSize: 100 });
  const offboarding = useApiList(`${HR}/offboarding-tasks`, { pageSize: 100 });
  const transfers = useApiList(`${HR}/department-transfers`, { pageSize: 100 });

  const mine = (items, key = "staffId") =>
    items.filter((item) => item[key] === row.id);

  const staffContracts = mine(contracts.items);
  const staffLeave = mine(leave.items);
  const staffOnboarding = mine(onboarding.items);
  const staffOffboarding = mine(offboarding.items);
  const staffTransfers = mine(transfers.items);

  const facts = Object.entries(row)
    .filter(
      ([key, value]) =>
        value !== null &&
        value !== undefined &&
        value !== "" &&
        !["id", "clubId", "createdAt", "updatedAt"].includes(key),
    )
    .slice(0, 20);

  return (
    <Stack space="space.150">
      <Stack space="space.050">
        {facts.map(([key, value]) => (
          <Text key={key} size="small">
            <Text color="color.text.subtle">
              {key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}:{" "}
            </Text>
            {typeof value === "object" ? safeText(JSON.stringify(value), 120) : safeText(String(value), 120)}
          </Text>
        ))}
      </Stack>

      <RelatedList
        title={`Employment contracts (${staffContracts.length})`}
        rows={staffContracts}
        render={(c) =>
          `${safeText(c.contractType || c.title || "", 60)} · ${safeText(c.status || "", 20)}` +
          `${c.startsOn ? ` · from ${formatDate(c.startsOn)}` : ""}` +
          `${c.endsOn ? ` to ${formatDate(c.endsOn)}` : ""}`
        }
      />
      <RelatedList
        title={`Leave (${staffLeave.length})`}
        rows={staffLeave}
        render={(l) =>
          `${formatDate(l.startsOn)} → ${formatDate(l.endsOn)} · ${safeText(l.status || "", 20)}`
        }
      />
      <RelatedList
        title={`Onboarding (${staffOnboarding.filter((t) => t.status !== "done").length} open / ${staffOnboarding.length})`}
        rows={staffOnboarding}
        render={(t) =>
          `${safeText(t.title || t.name || "", 80)} · ${safeText(t.status || "", 20)}${t.dueOn ? ` · due ${formatDate(t.dueOn)}` : ""}`
        }
      />
      <RelatedList
        title={`Offboarding (${staffOffboarding.filter((t) => t.status !== "done").length} open / ${staffOffboarding.length})`}
        rows={staffOffboarding}
        render={(t) =>
          `${safeText(t.title || t.name || "", 80)} · ${safeText(t.status || "", 20)}${t.dueOn ? ` · due ${formatDate(t.dueOn)}` : ""}`
        }
      />
      <RelatedList
        title={`Department transfers (${staffTransfers.length})`}
        rows={staffTransfers}
        render={(t) =>
          `→ ${safeText(t.toDepartmentId || "", 20)} · ${safeText(t.status || "", 20)}${t.effectiveOn ? ` · ${formatDate(t.effectiveOn)}` : ""}`
        }
      />
      <PerformanceReviewPanel staffId={row.id} />
    </Stack>
  );
}

function RelatedList({ title, rows, render }) {
  return (
    <Stack space="space.050">
      <Text size="small" weight="semibold">{title}</Text>
      {rows.length === 0 ? (
        <Text size="small" color="color.text.subtle">None.</Text>
      ) : (
        rows.slice(0, 10).map((item) => (
          <Inline key={item.id} space="space.100" alignBlock="center">
            <Text size="small">{render(item)}</Text>
          </Inline>
        ))
      )}
    </Stack>
  );
}
