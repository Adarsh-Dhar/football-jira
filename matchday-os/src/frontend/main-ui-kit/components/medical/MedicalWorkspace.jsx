import React, { useMemo, useState } from "react";
import { Box, Button, Heading, Inline, Pressable, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";
import InjuryCaseDetail from "./InjuryCaseDetail";

const INJURIES_PATH = "/modules/injury-management-rehabilitation/injuries";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

const OPEN_STATUSES = [
  "reported",
  "assessing",
  "rehabilitating",
  "modified_training",
];

/**
 * MedicalWorkspace is the primary Medical screen: an injury
 * dashboard plus a single-case operational view that carries a
 * player from registration through assessment, treatment,
 * rehabilitation, return-to-training and clearance without
 * switching between disconnected record lists. Clinical detail is
 * whatever the permission-scoped APIs return; the backend enforces
 * the real access rules.
 */
export default function MedicalWorkspace({ roles = [] }) {
  const injuries = useApiList(`${INJURIES_PATH}?pageSize=200`);
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [statusFilter, setStatusFilter] = useState("open");
  const [selectedId, setSelectedId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ playerId: "", occurredOn: "", location: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const playerOptions = useMemo(
    () =>
      players.items.map((p) => ({
        label: safeText(p.fullName, 60),
        value: p.id,
      })),
    [players.items],
  );

  // Injury records only carry playerId; resolve the display name
  // from the squad list already loaded for the register form.
  const playerNames = useMemo(
    () => new Map(players.items.map((p) => [p.id, p.fullName])),
    [players.items],
  );

  const playerDisplayName = (injury) =>
    injury?.playerName || playerNames.get(injury?.playerId) || "Unknown player";

  const visible = useMemo(() => {
    const rows = injuries.items;
    if (statusFilter === "all") return rows;
    if (statusFilter === "open") {
      return rows.filter((i) => OPEN_STATUSES.includes(i.status));
    }
    return rows.filter((i) => i.status === statusFilter);
  }, [injuries.items, statusFilter]);

  const selected = injuries.items.find((i) => i.id === selectedId) || null;

  const stats = useMemo(() => {
    const rows = injuries.items;
    return {
      open: rows.filter((i) => OPEN_STATUSES.includes(i.status)).length,
      recovered: rows.filter((i) => i.status === "recovered").length,
      total: rows.length,
    };
  }, [injuries.items]);

  async function registerInjury() {
    setSaving(true);
    setError("");
    try {
      const created = await apiRequest(INJURIES_PATH, {
        method: "POST",
        body: {
          playerId: form.playerId,
          occurredOn: form.occurredOn,
          ...(form.location ? { location: form.location.trim() } : {}),
        },
      });
      setForm({ playerId: "", occurredOn: "", location: "" });
      setShowForm(false);
      await injuries.reload();
      const id = created?.data?.id || created?.id;
      if (id) setSelectedId(id);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack space="space.200">
      <Panel
        title="Injury dashboard"
        subtitle="Current injury cases and affected players. Select a case to manage its full lifecycle."
        action={
          <Inline space="space.100" alignBlock="center">
            <Select
              options={[
                { label: "Open cases", value: "open" },
                { label: "All cases", value: "all" },
                ...["reported", "assessing", "rehabilitating", "modified_training", "recovered"].map(
                  (s) => ({ label: s.replace(/_/g, " "), value: s }),
                ),
              ]}
              value={optionValue([
                { label: "Open cases", value: "open" },
                { label: "All cases", value: "all" },
                ...["reported", "assessing", "rehabilitating", "modified_training", "recovered"].map(
                  (s) => ({ label: s.replace(/_/g, " "), value: s }),
                ),
              ], statusFilter)}
              onChange={(e) => setStatusFilter((e?.value ?? ""))}
            />
            <Button appearance="primary" onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Cancel" : "Register injury"}
            </Button>
          </Inline>
        }
      >
        <Inline shouldWrap space="space.300" alignBlock="start">
          <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "140px" }}>
            <Text size="small" color="color.text.subtle">Open cases</Text>
            <Heading as="h4">{stats.open}</Heading>
          </Box>
          <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "140px" }}>
            <Text size="small" color="color.text.subtle">Recovered</Text>
            <Heading as="h4">{stats.recovered}</Heading>
          </Box>
          <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "140px" }}>
            <Text size="small" color="color.text.subtle">Total recorded</Text>
            <Heading as="h4">{stats.total}</Heading>
          </Box>
        </Inline>
        <LoadingOrError loading={injuries.loading} error={injuries.error} />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

        {showForm ? (
          <Box xcss={softPanelStyles}>
            <Stack space="space.150">
              <Field label="Player *">
                <Select
                  options={[{ label: "Select a player…", value: "" }, ...playerOptions]}
                  value={optionValue([{ label: "Select a player…", value: "" }, ...playerOptions], form.playerId)}
                  onChange={(e) => setForm((f) => ({ ...f, playerId: (e?.value ?? "") }))}
                />
              </Field>
              <Field label="Occurred on *">
                <Textfield
                  type="date"
                  value={form.occurredOn}
                  onChange={(e) => setForm((f) => ({ ...f, occurredOn: e.target.value }))}
                />
              </Field>
              <Field label="Body location / description">
                <Textfield
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                />
              </Field>
              <Inline space="space.100">
                <Button
                  appearance="primary"
                  isDisabled={saving || !form.playerId || !form.occurredOn}
                  onClick={() => void registerInjury()}
                >
                  {saving ? "Registering…" : "Register injury"}
                </Button>
              </Inline>
            </Stack>
          </Box>
        ) : null}
      </Panel>

      <Panel title="Injury cases" subtitle="Select a case to open its operational view.">
        {visible.length === 0 && !injuries.loading ? (
          <Text color="color.text.subtle" size="small">
            No injury cases match the current filter.
          </Text>
        ) : (
          <Stack space="space.100">
            {visible.map((injury) => (
              <Box
                key={injury.id}
                xcss={{
                  ...softPanelStyles,
                  boxShadow: selectedId === injury.id ? "0 0 0 2px #1868DB" : undefined,
                }}
              >
                <Pressable onClick={() => setSelectedId(injury.id)}>
                  <Stack space="space.050">
                    <Inline spread="space-between" alignBlock="center">
                      <Text weight="semibold">
                        {safeText(playerDisplayName(injury), 60)}
                      </Text>
                      <StatusBadge status={injury.status} />
                    </Inline>
                    <Text size="small" color="color.text.subtle">
                      Occurred {formatDate(injury.occurredOn)}
                      {injury.location ? ` · ${safeText(injury.location, 60)}` : ""}
                    </Text>
                  </Stack>
                </Pressable>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      {selected ? (
        <InjuryCaseDetail
          key={selected.id}
          injury={{
            ...selected,
            playerName: selected.playerName || playerNames.get(selected.playerId),
          }}
          roles={roles}
          onChanged={() => void injuries.reload()}
        />
      ) : (
        <Box xcss={softPanelStyles}>
          <Text color="color.text.subtle" size="small">
            Select an injury case above to manage assessments, treatment,
            rehabilitation, return-to-training and clearance in one place.
          </Text>
        </Box>
      )}
    </Stack>
  );
}
