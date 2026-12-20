import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text, TextArea, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import { GPS_CSV_HEADER, parseGpsCsv } from "./gps-import-utils";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const IMPORTS_PATH = "/modules/player-performance-sports-science/gps-imports";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";
const TARGETS_PATH =
  "/modules/recruitment-scouting-talent-identification/targets";

/**
 * GPSImportWizard runs the real import pipeline: paste/upload CSV
 * content in the documented format, validate it server-side,
 * resolve unmapped external athlete ids to club players, then
 * commit. Imported measurements land in perf_metric_observations
 * and appear in player performance history and the dashboard.
 */
export default function GPSImportWizard({ onCommitted }) {
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  // Recruitment targets are an optional subject: roles without
  // recruit-targets read simply get an empty list and the selects
  // fall back to squad players only.
  const targets = useApiList(TARGETS_PATH, { pageSize: 200 });
  const imports = useApiList(IMPORTS_PATH, { pageSize: 50 });
  const [source, setSource] = useState("csv-upload");
  const [filename, setFilename] = useState("");
  const [csvText, setCsvText] = useState("");
  const [parsed, setParsed] = useState(null);
  const [report, setReport] = useState(null);
  // externalAthleteId -> "player:<uuid>" | "target:<uuid>"
  const [mappings, setMappings] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const playerOptions = useMemo(
    () =>
      players.items.map((p) => ({
        label: safeText(p.fullName, 60),
        value: `player:${p.id}`,
      })),
    [players.items],
  );

  // Recruitment targets appear after squad players so the common
  // case stays first; labels make the subject type explicit.
  const subjectOptions = useMemo(
    () => [
      { label: "Unmapped", value: "" },
      ...playerOptions,
      ...targets.items.map((t) => ({
        label: `Recruit: ${safeText(t.title || t.name || t.id, 50)}`,
        value: `target:${t.id}`,
      })),
    ],
    [playerOptions, targets.items],
  );

  function handleCsvChange(value) {
    setCsvText(value);
    setParsed(null);
    setReport(null);
    setResult(null);
    setError("");
  }

  async function validate() {
    setBusy("validate");
    setError("");
    setResult(null);
    try {
      const { rows, errors } = parseGpsCsv(csvText);
      if (errors.length > 0) {
        setParsed({ rows: [], errors });
        return;
      }
      setParsed({ rows, errors: [] });
      const payload = await apiRequest(`${IMPORTS_PATH}/validate`, {
        method: "POST",
        body: {
          source,
          ...(filename ? { filename } : {}),
          rows,
        },
      });
      const data = payload?.data || payload;
      setReport(data);
      // Pre-fill mapping selects with already-known mappings.
      const next = {};
      for (const athlete of data.athletes || []) {
        if (athlete.playerId) {
          next[athlete.externalAthleteId] = `player:${athlete.playerId}`;
        } else if (athlete.targetId) {
          next[athlete.externalAthleteId] = `target:${athlete.targetId}`;
        }
      }
      setMappings(next);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  async function commit() {
    if (!parsed) return;
    setBusy("commit");
    setError("");
    try {
      // Split the UI's prefixed selections into the backend's two
      // mapping records: squad players vs recruitment targets.
      const playerMappings = {};
      const targetMappings = {};
      for (const [externalId, selection] of Object.entries(mappings)) {
        if (!selection) continue;
        const [kind, id] = String(selection).split(":");
        if (kind === "player" && id) playerMappings[externalId] = id;
        else if (kind === "target" && id) targetMappings[externalId] = id;
      }
      const payload = await apiRequest(`${IMPORTS_PATH}/commit`, {
        method: "POST",
        body: {
          source,
          ...(filename ? { filename } : {}),
          rows: parsed.rows,
          mappings: playerMappings,
          targetMappings,
        },
      });
      setResult(payload);
      await imports.reload();
      onCommitted?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  const unmapped = (report?.athletes || []).filter(
    (a) => !a.playerId && !a.targetId,
  );

  return (
    <Stack space="space.200">
      <Panel
        title="GPS data import"
        subtitle="Import GPS measurements from a CSV export. Format: externalAthleteId, externalSessionId, sessionDate, metricKey, metricValue, metricUnit, source"
      >
        <LoadingOrError loading={players.loading} error={players.error} />
        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Data source">
              <Textfield
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="File name (optional)">
              <Textfield
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
              />
            </Field>
          </Box>
        </Inline>

        <Field label={`CSV content (${GPS_CSV_HEADER})`}>
          <TextArea
            value={csvText}
            onChange={(e) => handleCsvChange(e.target.value)}
            placeholder={GPS_CSV_HEADER}
          />
        </Field>
        {csvText.trim() ? (
          <Text size="small" color="color.text.subtle">
            {csvText.trim().split(/\r?\n/).filter(Boolean).length} line(s),{" "}
            {(new Blob([csvText]).size / 1024).toFixed(1)} KiB pasted.
            UI Kit has no native file picker - paste the exported CSV
            text here (most GPS systems offer "copy" or "export CSV").
          </Text>
        ) : null}

        <Inline space="space.150">
          <Button
            appearance="primary"
            isDisabled={busy !== "" || !csvText.trim()}
            onClick={() => void validate()}
          >
            {busy === "validate" ? "Validating…" : "Validate import"}
          </Button>
        </Inline>

        {parsed && parsed.errors.length > 0 ? (
          <SectionMessage appearance="warning">
            <Stack space="space.050">
              {parsed.errors.slice(0, 10).map((e) => (
                <Text key={e} size="small">{e}</Text>
              ))}
              {parsed.errors.length > 10 ? (
                <Text size="small">…and {parsed.errors.length - 10} more</Text>
              ) : null}
            </Stack>
          </SectionMessage>
        ) : null}

        {report ? (
          <Box xcss={softPanelStyles}>
            <Stack space="space.150">
              <Text size="small" weight="semibold">Validation report</Text>
              <Text size="small">
                {report.totalRows} rows · {report.importableRows} importable ·{" "}
                {report.errors.length} errors · {report.duplicates.length}{" "}
                duplicates
              </Text>

              {report.errors.length > 0 ? (
                <SectionMessage appearance="warning">
                  <Stack space="space.050">
                    {report.errors.slice(0, 10).map((e, i) => (
                      <Text key={i} size="small">
                        Row {e.index + 1}
                        {e.externalAthleteId
                          ? ` (${e.externalAthleteId})`
                          : ""}
                        : {e.reason}
                      </Text>
                    ))}
                  </Stack>
                </SectionMessage>
              ) : null}

              {report.duplicates.length > 0 ? (
                <SectionMessage appearance="warning">
                  {report.duplicates.length} duplicate row(s) will be skipped.
                </SectionMessage>
              ) : null}

              {unmapped.length > 0 ? (
                <Stack space="space.100">
                  <Text size="small" weight="semibold">
                    Unmapped athletes - assign a squad player or recruit
                    target:
                  </Text>
                  {unmapped.map((a) => (
                    <Inline key={a.externalAthleteId} space="space.200" alignBlock="center">
                      <Text size="small">{safeText(a.externalAthleteId, 40)}</Text>
                      <Box xcss={{ minWidth: "260px" }}>
                        <Select
                          options={subjectOptions}
                          value={optionValue(
                            subjectOptions,
                            mappings[a.externalAthleteId] || "",
                          )}
                          onChange={(e) =>
                            setMappings((prev) => ({
                              ...prev,
                              [a.externalAthleteId]: (e?.value ?? ""),
                            }))
                          }
                        />
                      </Box>
                    </Inline>
                  ))}
                </Stack>
              ) : null}

              <Inline space="space.150">
                <Button
                  appearance="primary"
                  isDisabled={busy !== "" || report.importableRows === 0}
                  onClick={() => void commit()}
                >
                  {busy === "commit"
                    ? "Importing…"
                    : `Import ${report.importableRows} measurement(s)`}
                </Button>
              </Inline>
            </Stack>
          </Box>
        ) : null}

        {result ? (
          <SectionMessage appearance="success">
            Import {result.import?.id ? `#${String(result.import.id).slice(0, 8)}` : ""}{" "}
            complete: {result.imported} measurement(s) imported,{" "}
            {result.skipped} skipped.
          </SectionMessage>
        ) : null}
      </Panel>

      <Panel
        title="Import history"
        subtitle="GPS import batches and their real row counts."
      >
        <LoadingOrError loading={imports.loading} error={imports.error} />
        {imports.items.length === 0 && !imports.loading ? (
          <Text color="color.text.subtle" size="small">
            No imports yet.
          </Text>
        ) : (
          <Stack space="space.100">
            {imports.items.map((imp) => (
              <Box key={imp.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Stack space="space.050">
                    <Text size="small" weight="semibold">
                      {safeText(imp.source, 60)}
                    </Text>
                    <Text size="small" color="color.text.subtle">
                      {imp.rowsImported ?? 0}/{imp.rowsTotal ?? 0} imported
                      {(imp.rowsSkipped ?? 0) > 0
                        ? ` · ${imp.rowsSkipped} skipped`
                        : ""}
                      {" · "}
                      {formatDate(imp.createdAt)}
                    </Text>
                  </Stack>
                  <StatusBadge status={imp.status} />
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>
    </Stack>
  );
}
