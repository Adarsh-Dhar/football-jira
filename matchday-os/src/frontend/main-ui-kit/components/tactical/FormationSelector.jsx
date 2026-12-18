import React, { useMemo } from "react";
import { Box, Inline, Select, Text, Textfield } from "@forge/react";

import {Field, optionValue} from "../shared/ui";
import {
  FORMATION_PRESETS,
  parseFormation,
} from "./formation-utils";

/**
 * FormationSelector picks the team's shape. Presets cover the
 * common structures; a custom formation string (e.g. "4-2-3-1")
 * is accepted when it describes exactly 10 outfield players.
 * Saved formations from the backend can be selected too.
 */
export default function FormationSelector({
  value,
  onChange,
  savedFormations = [],
}) {
  const options = useMemo(() => {
    const presetValues = new Set(FORMATION_PRESETS.map((p) => p.value));
    const saved = savedFormations
      .filter((f) => f.structure && !presetValues.has(f.structure))
      .map((f) => ({
        label: `${f.name} (${f.structure})`,
        value: f.structure,
      }));
    return [...FORMATION_PRESETS, ...saved];
  }, [savedFormations]);

  const isPreset = FORMATION_PRESETS.some((p) => p.value === value);
  const valid = parseFormation(value) !== null;

  return (
    <Inline shouldWrap space="space.200" alignBlock="end">
      <Box xcss={{ minWidth: "200px" }}>
        <Field label="Formation">
          <Select
            options={[
              ...options,
              ...(value && !options.some((o) => o.value === value)
                ? [{ label: value, value }]
                : []),
            ]}
            value={optionValue([
              ...options,
              ...(value && !options.some((o) => o.value === value)
                ? [{ label: value, value }]
                : []),
            ], value)}
            onChange={(e) => onChange((e?.value ?? ""))}
          />
        </Field>
      </Box>
      <Box xcss={{ minWidth: "160px" }}>
        <Field label="Custom (e.g. 4-2-3-1)">
          <Textfield
            value={isPreset ? "" : value}
            placeholder="4-2-3-1"
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      </Box>
      {!valid ? (
        <Text size="small" color="color.text.danger">
          Formation must total 10 outfield players.
        </Text>
      ) : null}
    </Inline>
  );
}
