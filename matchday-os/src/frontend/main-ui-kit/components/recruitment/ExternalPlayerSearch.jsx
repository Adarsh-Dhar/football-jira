import React, { useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  Link,
  SectionMessage,
  Select,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import PermissionGate from "../shared/PermissionGate";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  Panel,
  formatDate,
  normaliseError,
  optionValue,
  safeText,
  softPanelStyles,
} from "../shared/ui";
import { TARGETS_PATH, TARGETS_RESOURCE_KEY } from "./RecruitmentPipeline";

const BASE = "/modules/recruitment-scouting-talent-identification";
const EXTERNAL = `${BASE}/external-players`;
const IMPORT_PATH = `${TARGETS_PATH}/import-external`;
const EXTERNAL_RESOURCE_KEY = `${BASE}/external-players`;

const POSITION_OPTIONS = [
  { label: "All positions", value: "" },
  { label: "Goalkeeper", value: "Goalkeeper" },
  { label: "Defender", value: "Defender" },
  { label: "Midfielder", value: "Midfielder" },
  { label: "Forward", value: "Forward" },
];

/**
 * ExternalPlayerSearch is the SCOUT DESK external discovery view.
 * It searches the configured external provider (API-Football by
 * default), shows provider-normalised profile and statistics data
 * with explicit source attribution, and imports a player as a
 * normal recruit target. When no provider credentials are
 * configured the backend reports providerConfigured=false and the
 * panel shows that state instead of failing.
 */
export default function ExternalPlayerSearch({ roles = [], onImported }) {
  const [term, setTerm] = useState("");
  const [position, setPosition] = useState("");
  const [nationality, setNationality] = useState("");
  const [team, setTeam] = useState("");
  const [season, setSeason] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState(null);
  const [providerStatus, setProviderStatus] = useState(null);
  const [providerStatusError, setProviderStatusError] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailStats, setDetailStats] = useState([]);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Provider status is cheap and tells us up-front whether search
  // can work at all; a 403 simply hides the panel content.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiRequest(`${EXTERNAL}/provider-status`);
        if (!cancelled) setProviderStatus(res?.data ?? res);
      } catch (err) {
        if (!cancelled) setProviderStatusError(normaliseError(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const configured = providerStatus ? providerStatus.configured !== false : null;

  async function search() {
    const q = term.trim();
    if (!q) return;
    setSearching(true);
    setError("");
    setNotice("");
    setDetail(null);
    try {
      const params = new URLSearchParams({ search: q });
      if (position) params.set("position", position);
      if (nationality.trim()) params.set("nationality", nationality.trim());
      if (team.trim()) params.set("team", team.trim());
      if (season.trim()) params.set("season", season.trim());
      const res = await apiRequest(`${EXTERNAL}/search?${params.toString()}`);
      const payload = res?.data ?? res;
      setResults(payload?.results ?? []);
      if (payload?.providerConfigured === false) {
        setProviderStatus({ configured: false });
      }
    } catch (err) {
      setResults(null);
      setError(normaliseError(err));
    } finally {
      setSearching(false);
    }
  }

  async function openDetail(player) {
    setBusyId(`detail-${player.providerPlayerId}`);
    setError("");
    try {
      const res = await apiRequest(
        `${EXTERNAL}/${encodeURIComponent(player.providerPlayerId)}`,
      );
      const profile = res?.data ?? res;
      setDetail(profile);
      // Statistics are best-effort: a provider without coverage
      // returns an empty list, which the panel renders as such.
      try {
        const statsRes = await apiRequest(
          `${EXTERNAL}/${encodeURIComponent(player.providerPlayerId)}/statistics`,
        );
        const statsPayload = statsRes?.data ?? statsRes;
        setDetailStats(Array.isArray(statsPayload) ? statsPayload : []);
      } catch {
        setDetailStats([]);
      }
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusyId("");
    }
  }

  async function importPlayer(player) {
    setBusyId(`import-${player.providerPlayerId}`);
    setError("");
    setNotice("");
    try {
      const res = await apiRequest(IMPORT_PATH, {
        method: "POST",
        body: {
          providerPlayerId: player.providerPlayerId,
          provider: player.provider || "api-football",
        },
      });
      const payload = res?.data ?? res;
      setNotice(
        payload?.alreadyImported
          ? `${safeText(player.name, 60)} is already in your player database.`
          : `${safeText(player.name, 60)} added to SCOUT DESK.`,
      );
      onImported?.(payload?.target);
      // Refresh import flags on the current result set.
      setResults((prev) =>
        prev
          ? prev.map((p) =>
              p.providerPlayerId === player.providerPlayerId
                ? {
                    ...p,
                    alreadyImported: true,
                    importTargetId: payload?.target?.id ?? p.importTargetId,
                  }
                : p,
            )
          : prev,
      );
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusyId("");
    }
  }

  function playerCard(p) {
    const stats = p.statistics || [];
    const latest = stats[0];
    return (
      <Box key={p.providerPlayerId} xcss={softPanelStyles}>
        <Stack space="space.050">
          <Inline spread="space-between" alignBlock="center" shouldWrap>
            <Button
              appearance="subtle"
              isDisabled={busyId === `detail-${p.providerPlayerId}`}
              onClick={() => void openDetail(p)}
            >
              {safeText(p.name || "Unnamed player", 60)}
            </Button>
            {p.alreadyImported ? <StatusBadge status="in_db" /> : null}
          </Inline>
          <Text size="small" color="color.text.subtle">
            {[
              safeText(p.position, 30),
              safeText(p.currentTeamName, 40),
              safeText(p.nationality, 30),
              p.age ? `age ${p.age}` : "",
            ]
              .filter((v) => v && v !== "—")
              .join(" · ") || "No details"}
          </Text>
          {latest ? (
            <Text size="small" color="color.text.subtle">
              {latest.competitionName || "Competition"}
              {latest.season ? ` · ${latest.season}` : ""}
              {latest.appearances != null ? ` · ${latest.appearances} apps` : ""}
              {latest.goals != null ? ` · ${latest.goals} goals` : ""}
            </Text>
          ) : null}
          <Inline space="space.100" alignBlock="center">
            <PermissionGate
              resourceKey={EXTERNAL_RESOURCE_KEY}
              action="read"
              roles={roles}
              fallback={null}
            >
              <PermissionGate
                resourceKey={TARGETS_RESOURCE_KEY}
                action="create"
                roles={roles}
                fallback={
                  <Text size="small" color="color.text.subtle">
                    View only
                  </Text>
                }
              >
                <Button
                  appearance="primary"
                  isDisabled={
                    busyId === `import-${p.providerPlayerId}` ||
                    Boolean(p.alreadyImported)
                  }
                  onClick={() => void importPlayer(p)}
                >
                  {p.alreadyImported
                    ? "Already added"
                    : busyId === `import-${p.providerPlayerId}`
                      ? "Adding…"
                      : "Add to SCOUT DESK"}
                </Button>
              </PermissionGate>
            </PermissionGate>
            {p.profileUrl ? (
              <Link href={p.profileUrl} openNewTab>
                Provider profile
              </Link>
            ) : null}
          </Inline>
        </Stack>
      </Box>
    );
  }

  return (
    <Panel
      title="External player search"
      subtitle="Search the configured external provider for players outside your database. Imported players become normal recruit targets; provider data is attributed and cached, never treated as club-owned records."
    >
      {providerStatusError ? (
        <SectionMessage appearance="warning">
          {providerStatusError}
        </SectionMessage>
      ) : null}
      {configured === false ? (
        <SectionMessage appearance="information">
          No external player provider is configured for this club. Set the
          provider API key in the backend environment to enable search.
          Manual player creation is unaffected.
        </SectionMessage>
      ) : null}
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      {notice ? (
        <SectionMessage appearance="success">{notice}</SectionMessage>
      ) : null}

      <Inline shouldWrap space="space.100" alignBlock="end">
        <Box xcss={{ minWidth: "220px", flexGrow: 1 }}>
          <Field label="Search name">
            <Textfield
              value={term}
              placeholder="e.g. Mbappé"
              onChange={(e) => setTerm(e.target.value)}
            />
          </Field>
        </Box>
        <Box xcss={{ minWidth: "140px" }}>
          <Field label="Position">
            <Select
              options={POSITION_OPTIONS}
              value={optionValue(POSITION_OPTIONS, position) || POSITION_OPTIONS[0]}
              onChange={(o) => setPosition(o?.value || "")}
            />
          </Field>
        </Box>
        <Box xcss={{ minWidth: "140px" }}>
          <Field label="Nationality">
            <Textfield
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
            />
          </Field>
        </Box>
        <Box xcss={{ minWidth: "140px" }}>
          <Field label="Team">
            <Textfield value={team} onChange={(e) => setTeam(e.target.value)} />
          </Field>
        </Box>
        <Box xcss={{ minWidth: "100px" }}>
          <Field label="Season">
            <Textfield
              value={season}
              placeholder="2024"
              onChange={(e) => setSeason(e.target.value)}
            />
          </Field>
        </Box>
        <Button
          appearance="primary"
          isDisabled={searching || !term.trim()}
          onClick={() => void search()}
        >
          {searching ? "Searching…" : "Search"}
        </Button>
      </Inline>

      {detail ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.100">
            <Inline spread="space-between" alignBlock="center">
              <Heading as="h4">{safeText(detail.name, 80)}</Heading>
              <Button appearance="subtle" onClick={() => setDetail(null)}>
                Close
              </Button>
            </Inline>
            <Text size="small" color="color.text.subtle">
              {[
                safeText(detail.position, 30),
                safeText(detail.currentTeamName, 40),
                safeText(detail.nationality, 30),
                detail.birthDate ? `born ${formatDate(detail.birthDate)}` : "",
                detail.height ? `${detail.height} cm` : "",
              ]
                .filter((v) => v && v !== "—")
                .join(" · ")}
            </Text>
            {detailStats.length ? (
              <Stack space="space.050">
                <Text size="small" weight="semibold">
                  Provider statistics
                </Text>
                {detailStats.slice(0, 5).map((s, i) => (
                  <Text key={i} size="small" color="color.text.subtle">
                    {s.competitionName || "Competition"}
                    {s.season ? ` · ${s.season}` : ""}
                    {s.teamName ? ` · ${s.teamName}` : ""}
                    {s.appearances != null ? ` · ${s.appearances} apps` : ""}
                    {s.goals != null ? ` · ${s.goals} goals` : ""}
                    {s.assists != null ? ` · ${s.assists} assists` : ""}
                    {s.minutes != null ? ` · ${s.minutes} min` : ""}
                    {s.sourceAttribution ? ` — ${s.sourceAttribution}` : ""}
                  </Text>
                ))}
              </Stack>
            ) : (
              <Text size="small" color="color.text.subtle">
                No provider statistics available for this player.
              </Text>
            )}
            <Inline space="space.100">
              {detail.profileUrl ? (
                <Link href={detail.profileUrl} openNewTab>
                  Provider profile
                </Link>
              ) : null}
              <PermissionGate
                resourceKey={TARGETS_RESOURCE_KEY}
                action="create"
                roles={roles}
                fallback={null}
              >
                <Button
                  appearance="primary"
                  isDisabled={Boolean(detail.alreadyImported)}
                  onClick={() => void importPlayer(detail)}
                >
                  {detail.alreadyImported
                    ? "Already in SCOUT DESK"
                    : "Add to SCOUT DESK"}
                </Button>
              </PermissionGate>
            </Inline>
          </Stack>
        </Box>
      ) : null}

      {results ? (
        results.length === 0 ? (
          <Text size="small" color="color.text.subtle">
            No external players matched. The provider may not cover this
            competition or the filters are too narrow.
          </Text>
        ) : (
          <Stack space="space.100">{results.map(playerCard)}</Stack>
        )
      ) : null}
    </Panel>
  );
}
