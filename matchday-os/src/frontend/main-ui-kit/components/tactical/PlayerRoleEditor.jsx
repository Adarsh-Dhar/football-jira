import React from "react";
import { Box, Stack, Text, Textfield } from "@forge/react";

import { Field } from "../shared/ui";
import { safeText } from "../shared/text";

/**
 * PlayerRoleEditor edits the tactical role and instructions for
 * the currently selected player. Changes are written back into
 * the starter/substitute entry's `role` field, which the backend
 * persists inside the lineup JSONB payload.
 */
export default function PlayerRoleEditor({
  player,
  role,
  onRoleChange,
  instructions,
  onInstructionsChange,
  disabled = false,
}) {
  if (!player) {
    return (
      <Text size="small" color="color.text.subtle">
        Select a player on the pitch or bench to edit their role and
        instructions.
      </Text>
    );
  }

  return (
    <Stack space="space.150">
      <Text size="small" weight="semibold">
        {safeText(player.fullName || player.name, 60)}
      </Text>
      <Box xcss={{ minWidth: "220px" }}>
        <Field label="Tactical role">
          <Textfield
            value={role || ""}
            isDisabled={disabled}
            placeholder="e.g. Ball-playing midfielder"
            onChange={(e) => onRoleChange(e.target.value)}
          />
        </Field>
      </Box>
      <Field label="Instructions">
        <Textfield
          value={instructions || ""}
          isDisabled={disabled}
          placeholder="e.g. Stay wide, cross early"
          onChange={(e) => onInstructionsChange(e.target.value)}
        />
      </Field>
    </Stack>
  );
}
