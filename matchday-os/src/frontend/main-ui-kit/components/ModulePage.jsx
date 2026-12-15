import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  TextArea,
  Textfield,
  xcss,
} from "@forge/react";

import { apiRequest, extractCollection, toQueryString } from "../api";
import { WORKSPACE_MODULES } from "../feature-catalog";
import { getPage } from "../workflows/workflow-catalog";
import { getFilters } from "../workflows/filter-definitions";
import { getFormDefinition } from "../workflows/form-definitions";
import ApprovalActions from "./shared/ApprovalActions";
import FilterBar from "./shared/FilterBar";
import FormRenderer from "./shared/FormRenderer";
import PermissionGate from "./shared/PermissionGate";
import RecordDetailPanel from "./shared/RecordDetailPanel";
import ResourceTable from "./shared/ResourceTable";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const softPanelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.200",
});

// Mirrors the sensitive-key filter used by the detail panel so the
// generic JSON editor never prefills fields the UI is not allowed to
// show (secrets, clinical notes, bank details, etc.).
const SENSITIVE_KEY = /(secret|token|password|email|phone|address|dateOfBirth|birthDate|diagnos|clinical|medicalNote|treatmentNote|counsell|counsel|grievance|safeguard|whistle|bank|salary|wage|contractValue|financialDetail|private|guardian|contact|ipAddress|signature|payload|rawBody|documentUrl|downloadUrl)/i;

function normaliseError(error) {
  if (error?.status === 401) return "Your Forge session could not be verified.";
  if (error?.status === 403) return "You do not have permission to access this data.";
  if (error?.status === 404) return "This backend resource is not available.";
  if (error?.status >= 500) return "The backend encountered an error.";
  return error?.message || "An unexpected error occurred.";
}

function resolveResource(section) {
  const module = WORKSPACE_MODULES.find((item) => item.id === section.moduleId);
  const resource = module?.resources.find((item) => item.id === section.resourceId);
  return resource ? { module, resource } : null;
}

function SectionBlock({
  section,
  resourceKey,
  roles,
  epochRef,
}) {
  const resolved = useMemo(() => resolveResource(section), [section]);
  const resource = resolved?.resource;
  const filters = useMemo(() => getFilters(resourceKey), [resourceKey]);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [filterValues, setFilterValues] = useState({});
  const [appliedFilters, setAppliedFilters] = useState({});
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const load = useCallback(async (targetPage = page, extraFilters = appliedFilters) => {
    if (!resource?.listPath) return;
    const epoch = epochRef.current;
    setLoading(true);
    setError("");
    try {
      const payload = await apiRequest(
        `${resource.listPath}${toQueryString({
          page: targetPage,
          pageSize: 25,
          // Academy list endpoints paginate with `limit`; other modules
          // use `pageSize`. Both are sent because backend Zod schemas
          // strip unknown query keys.
          limit: 25,
          ...extraFilters,
        })}`,
      );
      if (epoch !== epochRef.current) return;
      const { items: rows, meta: m } = extractCollection(payload);
      setItems(rows);
      setMeta(m || { total: rows.length });
      setPage(targetPage);
    } catch (loadError) {
      if (epoch !== epochRef.current) return;
      setItems([]);
      setError(normaliseError(loadError));
    } finally {
      if (epoch === epochRef.current) setLoading(false);
    }
  }, [resource, page, appliedFilters, epochRef]);

  useEffect(() => {
    void load(1, {});
    setAppliedFilters({});
    setFilterValues({});
    setSelected(null);
    setEditing(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource?.listPath, refreshToken]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) =>
      Object.entries(item || {}).some(([key, value]) => {
        if (/(secret|token|password|diagnos|clinical|salary|bank)/i.test(key)) return false;
        return typeof value === "string" && value.toLowerCase().includes(term);
      }),
    );
  }, [items, search]);

  function applyFilters(next) {
    setAppliedFilters(next);
    void load(1, next);
  }

  function clearFilters() {
    setFilterValues({});
    setAppliedFilters({});
    void load(1, {});
  }

  async function loadDetail(record) {
    if (!record?.id) return;
    if (!resource?.detailPath) {
      setSelected(record);
      return;
    }
    try {
      const detailPath = resource.detailPath.replace(":id", encodeURIComponent(record.id));
      const payload = await apiRequest(detailPath);
      setSelected(payload?.data || payload);
    } catch {
      setSelected(record);
    }
  }

  if (!resource) {
    return (
      <Box xcss={softPanelStyles}>
        <Text color="color.text.subtle">
          The resource “{section.resourceId}” is not in the generated catalogue for {section.moduleId}.
        </Text>
      </Box>
    );
  }

  const hasCreate = Boolean(resource.createPath);
  const canEdit = Boolean(resource.updatePath);
  const structuredForm = section.createForm ? getFormDefinition(section.createForm) : null;
  const resourceLabel = `${resolved.module?.title || section.moduleId} · ${resource.label}`;

  const selectedIndex = filteredItems.findIndex(
    (item) => item?.id && item.id === selected?.id,
  );

  function navigate(delta) {
    const next = filteredItems[selectedIndex + delta];
    if (next) void loadDetail(next);
  }

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h3">{resource.label}</Heading>
            <Text color="color.text.subtle" size="small">
              {meta.total ?? items.length} records · {resource.listPath}
            </Text>
          </Stack>
          <Inline space="space.100" alignBlock="center">
            {hasCreate ? (
              <PermissionGate resourceKey={resourceKey} action="create" roles={roles}>
                <Button appearance="primary" onClick={() => setCreateOpen(true)}>
                  New
                </Button>
              </PermissionGate>
            ) : null}
            <Button appearance="subtle" isDisabled={loading} onClick={() => void load(page, appliedFilters)}>
              Refresh
            </Button>
          </Inline>
        </Inline>

        {filters.length ? (
          <FilterBar
            filters={filters}
            values={filterValues}
            onChange={setFilterValues}
            onApply={applyFilters}
            onClear={clearFilters}
          />
        ) : null}

        <Textfield
          placeholder="Filter loaded records"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}

        <ResourceTable
          items={filteredItems}
          columns={section.columns || []}
          loading={loading}
          caption={resourceLabel}
          emptyText="No records found for this view."
          onSelect={loadDetail}
          renderRowAction={(item) => (
            <ApprovalActions
              resourceKey={resourceKey}
              record={item}
              roles={roles}
              compact
              onDecided={() => setRefreshToken((token) => token + 1)}
            />
          )}
        />

        <Inline spread="space-between" alignBlock="center">
          <Text color="color.text.subtle" size="small">
            Page {page} · {meta.total ?? items.length} total records
          </Text>
          <Inline space="space.100">
            <Button
              appearance="subtle"
              isDisabled={loading || page <= 1}
              onClick={() => void load(page - 1, appliedFilters)}
            >
              Previous
            </Button>
            <Button
              appearance="subtle"
              isDisabled={loading || page * (meta.pageSize || 25) >= (meta.total ?? items.length)}
              onClick={() => void load(page + 1, appliedFilters)}
            >
              Next
            </Button>
          </Inline>
        </Inline>

        {createOpen ? (
          structuredForm ? (
            <FormRenderer
              formId={section.createForm}
              onClose={() => setCreateOpen(false)}
              onCreated={() => {
                setCreateOpen(false);
                void load(1, appliedFilters);
              }}
            />
          ) : (
            <GenericCreatePanel
              resource={resource}
              resourceLabel={resourceLabel}
              onClose={() => setCreateOpen(false)}
              onCreated={() => {
                setCreateOpen(false);
                void load(1, appliedFilters);
              }}
            />
          )
        ) : null}

        {editing ? (
          structuredForm ? (
            <FormRenderer
              formId={section.createForm}
              record={editing}
              onClose={() => setEditing(null)}
              onUpdated={async () => {
                setEditing(null);
                setSelected(null);
                await load(page, appliedFilters);
              }}
            />
          ) : (
            <GenericEditPanel
              resource={resource}
              resourceLabel={resourceLabel}
              record={editing}
              onClose={() => setEditing(null)}
              onUpdated={async () => {
                setEditing(null);
                setSelected(null);
                await load(page, appliedFilters);
              }}
            />
          )
        ) : selected ? (
          <RecordDetailPanel
            record={selected}
            title={resource.label}
            onClose={() => setSelected(null)}
            canEdit={canEdit}
            onEdit={() => setEditing(selected)}
            onPrevious={selectedIndex > 0 ? () => navigate(-1) : undefined}
            onNext={selectedIndex >= 0 && selectedIndex < filteredItems.length - 1 ? () => navigate(1) : undefined}
            hasPrevious={selectedIndex > 0}
            hasNext={selectedIndex >= 0 && selectedIndex < filteredItems.length - 1}
          >
            <ApprovalActions
              resourceKey={resourceKey}
              record={selected}
              roles={roles}
              onDecided={() => {
                setSelected(null);
                void load(page, appliedFilters);
              }}
            />
          </RecordDetailPanel>
        ) : null}
      </Stack>
    </Box>
  );
}

function GenericCreatePanel({ resource, resourceLabel, onClose, onCreated }) {
  const [payload, setPayload] = useState("{\n  \n}");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    let body;
    try {
      body = JSON.parse(payload);
    } catch {
      setError("The request body must be valid JSON.");
      return;
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      setError("The request body must be a JSON object.");
      return;
    }
    setSaving(true);
    try {
      await apiRequest(resource.createPath, { method: "POST", body });
      onCreated();
    } catch (submitError) {
      setError(normaliseError(submitError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">Create {resourceLabel.toLowerCase()}</Heading>
          <Button appearance="subtle" onClick={onClose}>Close</Button>
        </Inline>
        <Text color="color.text.subtle" size="small">
          Enter a JSON object matching this resource's backend schema. The backend validates and authorises every field.
        </Text>
        <TextArea
          value={payload}
          onChange={(event) => setPayload(event.target.value)}
          resize="vertical"
        />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        <Inline space="space.100">
          <Button appearance="primary" isDisabled={saving} onClick={submit}>
            {saving ? "Creating…" : "Create record"}
          </Button>
          <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        </Inline>
      </Stack>
    </Box>
  );
}

// GenericEditPanel is the fallback editor for resources without a
// structured form definition. It prefills a JSON editor with the
// record's non-sensitive fields and PATCHes updatePath. The backend
// still validates every field against its update schema.
function GenericEditPanel({ resource, resourceLabel, record, onClose, onUpdated }) {
  const [payload, setPayload] = useState(() => {
    const safe = Object.fromEntries(
      Object.entries(record || {}).filter(
        ([key, value]) =>
          !SENSITIVE_KEY.test(key) &&
          value !== undefined &&
          typeof value !== "object",
      ),
    );
    return JSON.stringify(safe, null, 2);
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    let body;
    try {
      body = JSON.parse(payload);
    } catch {
      setError("The request body must be valid JSON.");
      return;
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      setError("The request body must be a JSON object.");
      return;
    }
    setSaving(true);
    try {
      await apiRequest(resource.updatePath.replace(":id", encodeURIComponent(record.id)), {
        method: "PATCH",
        body,
      });
      onUpdated();
    } catch (submitError) {
      setError(normaliseError(submitError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h3">Edit {resourceLabel.toLowerCase()}</Heading>
          <Button appearance="subtle" onClick={onClose}>Close</Button>
        </Inline>
        <Text color="color.text.subtle" size="small">
          Edit the JSON object below. The backend validates and authorises every field; read-only and sensitive fields are not included.
        </Text>
        <TextArea
          value={payload}
          onChange={(event) => setPayload(event.target.value)}
          resize="vertical"
        />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        <Inline space="space.100">
          <Button appearance="primary" isDisabled={saving} onClick={submit}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <Button appearance="subtle" onClick={onClose}>Cancel</Button>
        </Inline>
      </Stack>
    </Box>
  );
}

/**
 * ModulePage renders one dedicated screen: a header, an optional
 * sensitive-data notice, then one section block per declared resource
 * with its own filters, table, detail panel, structured form and
 * approval actions.
 */
export default function ModulePage({ pageId, roles = [], clubEpochRef }) {
  const page = getPage(pageId);
  const fallbackEpoch = useRef(0);
  const epochRef = clubEpochRef || fallbackEpoch;

  if (!page) {
    return (
      <SectionMessage appearance="warning">Unknown page “{pageId}”.</SectionMessage>
    );
  }

  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.100">
          <Heading as="h2">{page.title}</Heading>
          <Text color="color.text.subtle">{page.description}</Text>
          {page.sensitiveNote ? (
            <SectionMessage appearance="information">{page.sensitiveNote}</SectionMessage>
          ) : null}
        </Stack>
      </Box>
      {page.sections.map((section, index) => {
        const resourceKey = `${section.moduleId}/${section.resourceId}`;
        return (
          <SectionBlock
            key={`${section.moduleId}-${section.resourceId}-${index}`}
            section={section}
            resourceKey={resourceKey}
            roles={roles}
            epochRef={epochRef}
          />
        );
      })}
    </Stack>
  );
}
