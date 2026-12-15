import React, { useEffect, useState } from "react";
import { Select, Spinner, Text } from "@forge/react";
import { apiRequest, extractCollection, toQueryString } from "../../api";
import { WORKSPACE_MODULES } from "../../feature-catalog";

/**
 * EntitySelect renders a dropdown populated from a real backend list
 * endpoint, so forms reference records (players, fixtures,
 * competitions, budgets, staff) by id without the user ever typing a
 * UUID. The value reported upward is the record id.
 */
export default function EntitySelect({
  entity,
  value,
  onChange,
  label = "Select…",
  isRequired = false,
}) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const module = WORKSPACE_MODULES.find((item) => item.id === entity.module);
        const resource = module?.resources.find((item) => item.id === entity.resource);
        if (!resource?.listPath) {
          throw new Error("No list endpoint for this selector.");
        }
        const payload = await apiRequest(
          `${resource.listPath}${toQueryString({ page: 1, pageSize: 100 })}`,
        );
        const { items } = extractCollection(payload);
        if (alive) {
          setOptions(
            items
              .filter((item) => item && item.id)
              .map((item) => ({
                label: String(item[entity.labelKey] || item.name || item.title || item.id),
                value: item.id,
              })),
          );
        }
      } catch (loadError) {
        if (alive) {
          setOptions([]);
          setError(loadError?.message || "Could not load options.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, [entity.module, entity.resource, entity.labelKey]);

  const selected = options.find((option) => option.value === value) || null;

  return (
    <>
      {loading ? <Spinner size="small" /> : null}
      {error ? <Text color="color.text.danger" size="small">{error}</Text> : null}
      <Select
        isRequired={isRequired}
        isDisabled={loading}
        value={selected}
        placeholder={label}
        options={options}
        onChange={(option) => onChange(option?.value || "")}
      />
    </>
  );
}
