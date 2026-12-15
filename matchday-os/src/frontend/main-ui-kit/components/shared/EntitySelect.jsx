import React, { useEffect, useRef, useState } from "react";
import { Button, Inline, Select, Spinner, Stack, Text, Textfield } from "@forge/react";
import { apiRequest, extractCollection, toQueryString } from "../../api";
import { WORKSPACE_MODULES } from "../../feature-catalog";

const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;

/**
 * EntitySelect renders a dropdown populated from a real backend list
 * endpoint, so forms reference records (players, fixtures,
 * competitions, budgets, staff) by id without the user ever typing a
 * UUID. The value reported upward is the record id.
 *
 * Options are paged: the first PAGE_SIZE records load on mount and a
 * "Load more" control appends further pages so large catalogues stay
 * usable. When the entity config sets `searchParam`, a search box
 * queries the backend with that parameter; otherwise the loaded
 * options are filtered locally by label.
 */
export default function EntitySelect({
  entity,
  value,
  onChange,
  label = "Select…",
  isRequired = false,
  clearable = false,
}) {
  const [options, setOptions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [externalOption, setExternalOption] = useState(null);
  const requestSeq = useRef(0);

  const searchParam = entity?.searchParam || null;

  // Debounce the search box so typing does not fire a request per key.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  async function load(targetPage, term, append) {
    const seq = ++requestSeq.current;
    if (append) setLoadingMore(true); else setLoading(true);
    setError("");
    try {
      const module = WORKSPACE_MODULES.find((item) => item.id === entity.module);
      const resource = module?.resources.find((item) => item.id === entity.resource);
      if (!resource?.listPath) {
        throw new Error("No list endpoint for this selector.");
      }
      // Most modules paginate with `pageSize`; the academy module's
      // shared query schema uses `limit` instead. Sending both is safe
      // because the backend Zod object schemas strip unknown keys.
      const query = { page: targetPage, pageSize: PAGE_SIZE, limit: PAGE_SIZE };
      if (searchParam && term) query[searchParam] = term;
      const payload = await apiRequest(`${resource.listPath}${toQueryString(query)}`);
      if (seq !== requestSeq.current) return; // a newer request superseded this one
      const { items, meta } = extractCollection(payload);
      const labelFor = (item) => {
        if (entity.labelTemplate) {
          const rendered = entity.labelTemplate.replace(/\{(\w+)\}/g, (match, key) => {
            const value = item[key];
            return value === null || value === undefined || value === "" ? "" : String(value);
          }).replace(/\s*·\s*(?=·|$)/g, "").trim();
          if (rendered) return rendered;
        }
        return String(
          (entity.labelKey && item[entity.labelKey]) ||
          item.name ||
          item.title ||
          item.id,
        );
      };
      const mapped = items
        .filter((item) => item && item.id)
        .map((item) => ({
          label: labelFor(item),
          value: item.id,
        }));
      setOptions((current) => {
        if (!append) return mapped;
        const seen = new Set(current.map((option) => option.value));
        return [...current, ...mapped.filter((option) => !seen.has(option.value))];
      });
      setTotal(meta?.total ?? mapped.length);
      setPage(targetPage);
    } catch (loadError) {
      if (seq === requestSeq.current) {
        setError(loadError?.message || "Could not load options.");
      }
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }

  // (Re)load the first page whenever the entity or the debounced
  // server-side search term changes.
  useEffect(() => {
    setOptions([]);
    setPage(1);
    setTotal(0);
    void load(1, debouncedSearch, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity.module, entity.resource, entity.labelKey, searchParam, debouncedSearch]);

  // Without a server-side search param, filter the loaded options by
  // label so the search box still helps within the loaded pages.
  const visibleOptions = searchParam || !search.trim()
    ? options
    : options.filter((option) =>
        option.label.toLowerCase().includes(search.trim().toLowerCase()),
      );

  // When a value is pre-selected (edit mode) but is not part of the
  // loaded options, fetch that single record so the dropdown can show
  // its label instead of a raw UUID.
  useEffect(() => {
    setExternalOption(null);
    if (!value) return undefined;
    const module = WORKSPACE_MODULES.find((item) => item.id === entity.module);
    const resource = module?.resources.find((item) => item.id === entity.resource);
    if (!resource?.detailPath) return undefined;
    let cancelled = false;
    apiRequest(resource.detailPath.replace(":id", encodeURIComponent(value)))
      .then((payload) => {
        if (cancelled) return;
        const record = payload?.data || payload;
        if (!record || !record.id) return;
        const labelFor = (item) => {
          if (entity.labelTemplate) {
            const rendered = entity.labelTemplate.replace(/\{(\w+)\}/g, (match, key) => {
              const v = item[key];
              return v === null || v === undefined || v === "" ? "" : String(v);
            }).replace(/\s*·\s*(?=·|$)/g, "").trim();
            if (rendered) return rendered;
          }
          return String(
            (entity.labelKey && item[entity.labelKey]) ||
            item.name ||
            item.title ||
            item.id,
          );
        };
        setExternalOption({ label: labelFor(record), value: record.id });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, entity.module, entity.resource]);

  // Keep the currently selected value selectable even when it is not
  // part of the loaded page (e.g. after a search narrowed the list or
  // the record sits beyond the loaded pages).
  const selected =
    visibleOptions.find((option) => option.value === value) ||
    options.find((option) => option.value === value) ||
    externalOption ||
    null;
  const hasMore = options.length < total && options.length < PAGE_SIZE * 10;

  // Forge Select only renders a label for values present in `options`,
  // so the externally resolved selection is appended when missing.
  const selectOptions =
    externalOption && !visibleOptions.some((option) => option.value === externalOption.value)
      ? [...visibleOptions, externalOption]
      : visibleOptions;

  return (
    <Stack space="space.100">
      <Textfield
        placeholder={`Search ${label.replace(/…$/, "").toLowerCase()}`}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        isDisabled={loading && !options.length}
      />
      {loading ? <Spinner size="small" /> : null}
      {error ? <Text color="color.text.danger" size="small">{error}</Text> : null}
      <Select
        isRequired={isRequired}
        isDisabled={loading && !options.length}
        value={selected}
        placeholder={label}
        options={
          clearable && !isRequired
            ? [{ label: "Any", value: "" }, ...selectOptions]
            : selectOptions
        }
        onChange={(option) => onChange(option?.value || "")}
      />
      {hasMore ? (
        <Inline>
          <Button
            appearance="subtle"
            isDisabled={loadingMore}
            onClick={() => void load(page + 1, debouncedSearch, true)}
          >
            {loadingMore ? "Loading…" : `Load more (${options.length} of ${total})`}
          </Button>
        </Inline>
      ) : null}
    </Stack>
  );
}
