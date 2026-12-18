import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";

const KIT = "/modules/kit-equipment-management";

/**
 * KitInventoryBoard is the kit readiness view: stock by category,
 * items in repair, open orders and upcoming matchday kit plans.
 */
export default function KitInventoryBoard({ fixtureId = "" }) {
  const items = useApiList(`${KIT}/items`, { pageSize: 200 });
  const orders = useApiList(`${KIT}/orders`, { pageSize: 100 });
  const plans = useApiList(`${KIT}/matchday-kit-plans`, { pageSize: 100 });
  const readiness = useApiList(`${KIT}/readiness-checklists`, { pageSize: 100 });

  const fid = fixtureId ? String(fixtureId) : "";
  const scopedPlans = fid
    ? plans.items.filter(
        (p) => String(p?.fixtureId ?? p?.fixture_id ?? "") === fid,
      )
    : plans.items;

  const inRepair = items.items.filter((i) => i.status === "repair");
  const inStock = items.items.filter((i) => i.status === "in_stock" || !i.status);
  const openOrders = orders.items.filter((o) =>
    ["requested", "approved", "ordered"].includes(o.status),
  );
  const upcomingPlans = scopedPlans.filter((p) =>
    ["draft", "confirmed"].includes(p.status),
  );
  const openChecklists = readiness.items.filter((c) => c.status !== "complete" && c.status !== "completed");

  const categories = {};
  for (const item of inStock) {
    const key = item.category || "Uncategorised";
    categories[key] = (categories[key] || 0) + 1;
  }

  return (
    <Panel title="Kit inventory" subtitle="Stock, orders and matchday readiness.">
      <Stack space="space.100">
        <Inline shouldWrap space="space.200">
          <Metric label="Items in stock" value={inStock.length} />
          <Metric label="In repair" value={inRepair.length} />
          <Metric label="Open orders" value={openOrders.length} />
          <Metric label="Kit plans" value={upcomingPlans.length} />
          <Metric label="Checklists open" value={openChecklists.length} />
        </Inline>
        <Text size="small" color="color.text.subtle">
          {Object.entries(categories)
            .map(([category, count]) => `${count} ${safeText(category, 30)}`)
            .join(" · ") || "No stock recorded."}
        </Text>
        {upcomingPlans.slice(0, 4).map((plan) => (
          <Inline key={plan.id} space="space.100" alignBlock="center">
            <Text size="small">
              {safeText(plan.kitType || "", 40)} · {safeText(plan.status || "", 20)}
            </Text>
            {plan.status ? <StatusBadge status={plan.status} /> : null}
          </Inline>
        ))}
        {openOrders.slice(0, 4).map((order) => (
          <Text key={order.id} size="small" color="color.text.subtle">
            Order: {safeText(order.description || order.supplier || "", 80)} ·{" "}
            {safeText(order.status || "", 20)}
          </Text>
        ))}
      </Stack>
    </Panel>
  );
}

function Metric({ label, value }) {
  return (
    <Stack space="space.050">
      <Text size="small" color="color.text.subtle">{label}</Text>
      <Text weight="semibold">{value}</Text>
    </Stack>
  );
}
