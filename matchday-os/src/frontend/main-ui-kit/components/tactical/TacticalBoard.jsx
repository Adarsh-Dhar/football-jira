import React from "react";
import {
  Box,
  Button,
  Inline,
  Stack,
  Text,
  xcss,
} from "@forge/react";

import { safeText } from "../shared/text";

const pitchStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const rowStyles = xcss({
  borderTopColor: "color.border",
  borderTopStyle: "solid",
  borderTopWidth: "border.width",
  paddingTop: "space.100",
  paddingBottom: "space.100",
});

const slotStyles = xcss({
  minWidth: "80px",
  borderRadius: "border.radius",
  padding: "space.100",
});

const emptySlotStyles = xcss({
  borderColor: "color.border",
  borderStyle: "dashed",
  borderWidth: "border.width",
  borderRadius: "border.radius",
});

function playerLabel(player) {
  if (!player) return "";
  const num = player.squadNumber ? `#${player.squadNumber} ` : "";
  return `${num}${safeText(player.fullName || player.name, 30)}`;
}

/**
 * TacticalBoard renders the starting XI as pitch rows derived from
 * the selected formation. Clicking an empty slot assigns the
 * currently selected squad player; clicking a filled slot selects
 * that player for role editing or removal. Coordinates stored in
 * the lineup payload come from the slot definition, so every
 * placement has a real x/y on the pitch.
 */
export default function TacticalBoard({
  slots,
  assignments,
  playersById,
  selectedPlayerId,
  onSelectSlot,
  onClearSlot,
  disabled = false,
}) {
  // Group slots into rows for display: GK row, then each
  // outfield line as its own evenly spaced row.
  const rows = [];
  const byRow = new Map();
  for (const slot of slots) {
    if (!byRow.has(slot.row)) byRow.set(slot.row, []);
    byRow.get(slot.row).push(slot);
  }
  [...byRow.keys()].sort((a, b) => a - b).forEach((rowNum) => {
    rows.push({ rowNum, slots: byRow.get(rowNum) });
  });

  return (
    <Box xcss={pitchStyles}>
      <Stack space="space.150">
        <Text size="small" weight="semibold" color="color.text.subtle">
          Starting XI - click a slot to assign the selected player
        </Text>
        {rows.map(({ rowNum, slots: rowSlots }) => (
          <Box key={rowNum} xcss={rowNum === 0 ? undefined : rowStyles}>
            <Inline
              space="space.100"
              shouldWrap
              alignBlock="center"
            >
              {rowSlots.map((slot) => {
                const playerId = assignments[slot.key] || "";
                const player = playerId ? playersById.get(playerId) : null;
                const isSelected = playerId === selectedPlayerId;
                return (
                  <Box key={slot.key} xcss={slotStyles}>
                    <Stack space="space.050">
                      <Button
                        appearance={playerId ? "default" : "subtle"}
                        isDisabled={disabled}
                        onClick={() => onSelectSlot(slot.key)}
                        xcss={
                          playerId
                            ? isSelected
                              ? {
                                  backgroundColor:
                                    "color.background.selected",
                                }
                              : undefined
                            : emptySlotStyles
                        }
                      >
                        {playerId
                          ? playerLabel(player) || "Assigned"
                          : slot.line === "GK"
                            ? "GK"
                            : "—"}
                      </Button>
                      {playerId ? (
                        <Button
                          appearance="subtle"
                          isDisabled={disabled}
                          onClick={() => onClearSlot(slot.key)}
                        >
                          Remove
                        </Button>
                      ) : null}
                    </Stack>
                  </Box>
                );
              })}
            </Inline>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}
