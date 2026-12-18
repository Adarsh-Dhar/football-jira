import React from "react";
import { Inline, Stack, Text } from "@forge/react";

import { Panel, formatDate, safeText, useApiList } from "../shared/ui";

const NUTRITION = "/modules/nutrition-catering-management";

/**
 * CateringWorkspace is the catering operations panel: menus in
 * circulation, supplier orders in flight and upcoming matchday
 * catering commitments.
 */
export default function CateringWorkspace({ fixtureId = "" }) {
  const menus = useApiList(`${NUTRITION}/menus`, { pageSize: 100 });
  const orders = useApiList(`${NUTRITION}/catering-orders`, { pageSize: 100 });
  const matchday = useApiList(`${NUTRITION}/matchday-catering`, { pageSize: 100 });

  const fid = fixtureId ? String(fixtureId) : "";
  const scopedMatchday = fid
    ? matchday.items.filter(
        (c) => String(c?.fixtureId ?? c?.fixture_id ?? "") === fid,
      )
    : matchday.items;

  const approvedMenus = menus.items.filter((m) => m.status === "approved");
  const openOrders = orders.items.filter((o) =>
    ["requested", "confirmed"].includes(o.status),
  );
  const upcomingCatering = scopedMatchday.filter((c) =>
    ["planned", "confirmed"].includes(c.status),
  );

  return (
    <Panel title="Catering workspace" subtitle="Menus, orders and matchday catering.">
      <Stack space="space.100">
        <Inline shouldWrap space="space.200">
          <Metric label="Approved menus" value={approvedMenus.length} />
          <Metric label="Open orders" value={openOrders.length} />
          <Metric label="Matchday catering" value={upcomingCatering.length} />
        </Inline>
        {approvedMenus.slice(0, 5).map((menu) => (
          <Inline key={menu.id} space="space.100" alignBlock="center">
            <Text size="small">
              Menu: {safeText(menu.name || "", 60)} · {safeText(menu.mealType || "", 30)}
            </Text>
          </Inline>
        ))}
        {openOrders.slice(0, 5).map((order) => (
          <Text key={order.id} size="small" color="color.text.subtle">
            Order: {safeText(order.eventRef || order.id, 50)} · {safeText(order.status || "", 20)}
            {order.orderDate ? ` · ${formatDate(order.orderDate)}` : ""}
          </Text>
        ))}
        {upcomingCatering.slice(0, 5).map((c) => (
          <Text key={c.id} size="small" color="color.text.subtle">
            Matchday: {safeText(c.mealType || "", 40)} · {safeText(c.status || "", 20)}
            {c.servingTime ? ` · ${safeText(c.servingTime, 10)}` : ""}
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
