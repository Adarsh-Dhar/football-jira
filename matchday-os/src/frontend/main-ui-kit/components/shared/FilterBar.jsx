import React from "react";
import { Box, Button, Inline, Label, Select, Textfield } from "@forge/react";

import EntitySelect from "./EntitySelect";

/**
 * FilterBar renders the declared filter controls for a resource and
 * reports changes upward. Text/select/date inputs map directly onto
 * backend query parameters; the parent decides when to re-fetch.
 */
export default function FilterBar({ filters = [], values = {}, onChange, onApply, onClear }) {
  function update(name, value) {
    onChange({ ...values, [name]: value });
  }

  function apply() {
    const clean = Object.fromEntries(
      Object.entries(values).filter(([, v]) => v !== "" && v !== undefined && v !== null),
    );
    onApply(clean);
  }

  return (
    <Inline shouldWrap space="space.100" alignBlock="end">
      {filters.map((filter) => (
        <Box key={filter.name} xcss={{ minWidth: "160px" }}>
          <Label labelFor={`filter-${filter.name}`}>{filter.label}</Label>
          {filter.type === "select" ? (
            <Select
              id={`filter-${filter.name}`}
              value={
                values[filter.name]
                  ? { label: String(values[filter.name]).replace(/_/g, " "), value: values[filter.name] }
                  : null
              }
              options={[
                { label: "Any", value: "" },
                ...(filter.options || []).map((option) => ({
                  label: String(option).replace(/_/g, " "),
                  value: option,
                })),
              ]}
              onChange={(option) => update(filter.name, option?.value || "")}
            />
          ) : filter.type === "entity" ? (
            // Entity filters resolve a record picker against a real
            // backend list endpoint so users filter by record, not UUID.
            <EntitySelect
              entity={filter.entity}
              value={values[filter.name]}
              onChange={(next) => update(filter.name, next)}
              label={`Any ${filter.label.toLowerCase()}`}
              clearable
            />
          ) : (
            <Textfield
              id={`filter-${filter.name}`}
              type={filter.type === "date" ? "date" : "text"}
              value={values[filter.name] || ""}
              onChange={(event) => update(filter.name, event.target.value)}
            />
          )}
        </Box>
      ))}
      <Inline space="space.050">
        <Button appearance="primary" onClick={apply}>Apply</Button>
        {onClear ? <Button appearance="subtle" onClick={onClear}>Clear</Button> : null}
      </Inline>
    </Inline>
  );
}
