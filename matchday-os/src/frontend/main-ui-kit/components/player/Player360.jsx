import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Inline,
  SectionMessage,
  Select,
  Stack,
  Text,
} from "@forge/react";

import { apiRequest, extractCollection, toQueryString } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const PLAYERS_PATH = "/modules/squad-player-coordination/players";
const AVAILABILITY_PATH = "/modules/squad-player-coordination/availability";
const SELECTIONS_PATH = "/modules/squad-player-coordination/selections";
const SUSPENSIONS_PATH =
  "/modules/suspension-player-eligibility-management/suspensions";
const INJURIES_PATH = "/modules/injury-management-rehabilitation/injuries";
const CONTRACTS_PATH =
  "/modules/contracts-transfers-registration/contracts";

/**
 * Player360 is the dedicated single-player operating view: identity,
 * availability, selection history with eligibility outcomes,
 * suspensions, a medical summary and contract/registration state.
 * Every panel degrades independently - a missing permission on one
 * module shows a notice instead of breaking the whole screen.
 */
export default function Player360({ initialPlayerId, roles = [] }) {
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [playerId, setPlayerId] = useState(initialPlayerId || "");

  // Keep the selection in sync when the parent opens a different
  // player (e.g. from the squad board).
  useEffect(() => {
    if (initialPlayerId) setPlayerId(initialPlayerId);
  }, [initialPlayerId]);

  const options = useMemo(
    () =>
      players.items.map((p) => ({
        label: `${safeText(p.fullName, 48)}${p.position ? ` · ${p.position}` : ""}`,
        value: p.id,
      })),
    [players.items],
  );

  return (
    <Stack space="space.200">
      <Panel
        title="Player 360"
        subtitle="Single-player profile across football, eligibility, medical and contract data."
      >
        <Select
          options={[{ label: "Select a player…", value: "" }, ...options]}
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
        />
        <LoadingOrError loading={players.loading} error={players.error} />
      </Panel>

      {playerId ? (
        <PlayerDetail playerId={playerId} roles={roles} />
      ) : (
        <Box xcss={softPanelStyles}>
          <Text color="color.text.subtle" size="small">
            Choose a player to load their full profile.
          </Text>
        </Box>
      )}
    </Stack>
  );
}

function PlayerDetail({ playerId, roles }) {
  const [player, setPlayer] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setPlayer(null);
    setLoadError("");
    apiRequest(`${PLAYERS_PATH}/${encodeURIComponent(playerId)}`)
      .then((payload) => {
        if (!cancelled) setPlayer(payload?.data || payload);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(normaliseError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  return (
    <Stack space="space.200">
      <Panel title="Profile">
        {loadError ? (
          <SectionMessage appearance="warning">{loadError}</SectionMessage>
        ) : !player ? (
          <Text color="color.text.subtle" size="small">Loading player…</Text>
        ) : (
          <Inline shouldWrap space="space.300" alignBlock="start">
            <Field label="Name">
              <Text weight="semibold">{safeText(player.fullName)}</Text>
            </Field>
            <Field label="Position">
              <Text>{safeText(player.position)}</Text>
            </Field>
            <Field label="Squad number">
              <Text>{player.squadNumber ?? "—"}</Text>
            </Field>
            <Field label="Nationality">
              <Text>{safeText(player.nationality)}</Text>
            </Field>
            <Field label="Status">
              <StatusBadge status={player.status} />
            </Field>
          </Inline>
        )}
      </Panel>

      <AvailabilityPanel playerId={playerId} />
      <SuspensionsPanel playerId={playerId} />
      <SelectionsPanel playerId={playerId} />
      <InjuriesPanel playerId={playerId} />
      <ContractsPanel playerId={playerId} />
    </Stack>
  );
}

/** Latest availability signal for the player across modules. */
function AvailabilityPanel({ playerId }) {
  const squad = useApiList(
    `${AVAILABILITY_PATH}${toQueryString({ playerId, pageSize: 10 })}`,
  );
  const injury = useApiList(
    `/modules/injury-management-rehabilitation/availability${toQueryString({ playerId, pageSize: 10 })}`,
  );

  const rows = [...squad.items, ...injury.items];
  const latest = rows
    .slice()
    .sort((a, b) => String(b.effectiveFrom || b.createdAt || "").localeCompare(String(a.effectiveFrom || a.createdAt || "")))[0];

  return (
    <Panel title="Availability" subtitle="Most recent availability signal.">
      {squad.error && injury.error ? (
        <SectionMessage appearance="warning">
          {squad.error || injury.error}
        </SectionMessage>
      ) : !latest ? (
        <Text color="color.text.subtle" size="small">
          No availability records for this player.
        </Text>
      ) : (
        <Inline space="space.200" alignBlock="center">
          <StatusBadge status={latest.availabilityStatus || latest.status || "unknown"} />
          <Text size="small" color="color.text.subtle">
            effective {formatDate(latest.effectiveFrom)}
            {latest.expectedReturnOn ? ` · expected return ${formatDate(latest.expectedReturnOn)}` : ""}
          </Text>
        </Inline>
      )}
    </Panel>
  );
}

function SuspensionsPanel({ playerId }) {
  const { items, loading, error } = useApiList(
    `${SUSPENSIONS_PATH}${toQueryString({ playerId, pageSize: 10 })}`,
  );
  return (
    <Panel title="Suspensions" subtitle="Active and recent suspensions.">
      <LoadingOrError loading={loading} error={error} />
      {items.length === 0 && !loading ? (
        <Text color="color.text.subtle" size="small">No suspensions on record.</Text>
      ) : (
        <Stack space="space.100">
          {items.slice(0, 5).map((s) => (
            <Box key={s.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small">{safeText(s.reason || s.type || "Suspension")}</Text>
                <StatusBadge status={s.status} />
              </Inline>
              <Text size="small" color="color.text.subtle">
                {formatDate(s.startsOn || s.startDate)} → {formatDate(s.endsOn || s.endDate)}
                {Array.isArray(s.competitionIds) && s.competitionIds.length
                  ? ` · ${s.competitionIds.length} competition(s)`
                  : ""}
              </Text>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

function SelectionsPanel({ playerId }) {
  const { items, loading, error } = useApiList(
    `${SELECTIONS_PATH}${toQueryString({ playerId, pageSize: 25 })}`,
  );
  return (
    <Panel
      title="Selection history"
      subtitle="Proposed, confirmed and rejected selections with eligibility outcomes."
    >
      <LoadingOrError loading={loading} error={error} />
      {items.length === 0 && !loading ? (
        <Text color="color.text.subtle" size="small">No selections recorded.</Text>
      ) : (
        <Stack space="space.100">
          {items.map((sel) => {
            const elig = sel.eligibility;
            return (
              <Box key={sel.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small" weight="semibold">
                    {sel.selectionType || "selection"} · fixture {safeText(sel.fixtureId, 8)}
                  </Text>
                  <StatusBadge status={sel.status} />
                </Inline>
                {elig ? (
                  <Text size="small" color="color.text.subtle">
                    {elig.canFinalize === true
                      ? "Verified and finalisable"
                      : elig.provisional
                        ? `Provisional — verification incomplete (${(elig.unchecked || []).join(", ")})`
                        : "Not eligible"}
                    {elig.canFinalize === false && (elig.unchecked || []).length > 0
                      ? ` · unchecked: ${elig.unchecked.join(", ")}`
                      : ""}
                  </Text>
                ) : null}
              </Box>
            );
          })}
        </Stack>
      )}
    </Panel>
  );
}

/** Medical summary: injury records only - no clinical detail. */
function InjuriesPanel({ playerId }) {
  const { items, loading, error } = useApiList(
    `${INJURIES_PATH}${toQueryString({ playerId, pageSize: 10 })}`,
  );
  return (
    <Panel title="Medical summary" subtitle="Injury cases and return status.">
      <LoadingOrError loading={loading} error={error || undefined} />
      {!loading && items.length === 0 ? (
        <Text color="color.text.subtle" size="small">No injury records.</Text>
      ) : (
        <Stack space="space.100">
          {items.slice(0, 8).map((inj) => (
            <Box key={inj.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small">{safeText(inj.injuryType || inj.type || "Injury")}</Text>
                <StatusBadge status={inj.status} />
              </Inline>
              <Text size="small" color="color.text.subtle">
                {formatDate(inj.reportedOn || inj.createdAt)}
                {inj.expectedReturnOn ? ` · expected return ${formatDate(inj.expectedReturnOn)}` : ""}
              </Text>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

function ContractsPanel({ playerId }) {
  const { items, loading, error } = useApiList(
    `${CONTRACTS_PATH}${toQueryString({ playerId, pageSize: 10 })}`,
  );
  return (
    <Panel title="Contracts & registrations" subtitle="Contract and registration state.">
      <LoadingOrError loading={loading} error={error || undefined} />
      {!loading && items.length === 0 ? (
        <Text color="color.text.subtle" size="small">No contract records.</Text>
      ) : (
        <Stack space="space.100">
          {items.map((c) => (
            <Box key={c.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small">{safeText(c.contractType || c.type || "Contract")}</Text>
                <StatusBadge status={c.status} />
              </Inline>
              <Text size="small" color="color.text.subtle">
                {formatDate(c.startsOn || c.startDate)} → {formatDate(c.endsOn || c.endDate)}
              </Text>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
