import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const SESSIONS_PATH = "/modules/coaching-training-management/sessions";
const ATTENDANCE_PATH = "/modules/coaching-training-management/attendance";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

const STATUS_OPTIONS = [
  { label: "Expected", value: "expected" },
  { label: "Present", value: "present" },
  { label: "Absent", value: "absent" },
  { label: "Late", value: "late" },
  { label: "Excused", value: "excused" },
];

/**
 * AttendanceRegister records matchday-style attendance for a whole
 * session at once. New players are submitted through the transactional
 * POST /attendance/bulk endpoint (all-or-nothing); players who
 * already have a record are updated individually via PATCH so the
 * register can be corrected after the fact.
 */
export default function AttendanceRegister() {
  const sessions = useApiList(SESSIONS_PATH, { pageSize: 200 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [sessionId, setSessionId] = useState("");
  const [selections, setSelections] = useState({});
  const [loadedFor, setLoadedFor] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const sessionOptions = sessions.items.map((s) => ({
    label: `${safeText(s.title, 50)} · ${formatDate(s.sessionDate)}`,
    value: s.id,
  }));

  // Load existing attendance whenever the session changes. The
  // register is keyed by playerId so existing rows pre-fill status.
  const attendance = useApiList(
    sessionId ? `${ATTENDANCE_PATH}?sessionId=${sessionId}&pageSize=500` : "",
    { enabled: Boolean(sessionId) },
  );

  const existingByPlayer = useMemo(() => {
    const map = {};
    for (const row of attendance.items) {
      map[row.playerId] = row;
    }
    return map;
  }, [attendance.items]);

  // Keep `existing` state in sync once attendance loads.
  React.useEffect(() => {
    if (!sessionId || attendance.loading) return;
    setSelections((prev) => {
      const next = { ...prev };
      for (const row of attendance.items) {
        next[row.playerId] = row.status;
      }
      return next;
    });
    setLoadedFor(sessionId);
    setSaved(false);
  }, [sessionId, attendance.loading, attendance.items]);

  const ready = Boolean(sessionId) && loadedFor === sessionId && !attendance.loading;

  async function save() {
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const toCreate = [];
      const toUpdate = [];
      for (const player of players.items) {
        const status = selections[player.id];
        if (!status) continue;
        const current = existingByPlayer[player.id];
        if (current) {
          if (current.status !== status) {
            toUpdate.push({ id: current.id, status });
          }
        } else {
          toCreate.push({ playerId: player.id, status });
        }
      }

      if (toCreate.length > 0) {
        await apiRequest(`${ATTENDANCE_PATH}/bulk`, {
          method: "POST",
          body: { sessionId, records: toCreate },
        });
      }
      await Promise.all(
        toUpdate.map(({ id, status }) =>
          apiRequest(`${ATTENDANCE_PATH}/${id}`, {
            method: "PATCH",
            body: { status },
          }),
        ),
      );
      setSaved(true);
      await attendance.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  const marked = Object.values(selections).filter(Boolean).length;

  return (
    <Panel
      title="Attendance register"
      subtitle="Record attendance for the whole squad on one session. New records are saved atomically; existing records are updated."
    >
      <LoadingOrError
        loading={sessions.loading || players.loading || attendance.loading}
        error={sessions.error || players.error || attendance.error}
      />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      {saved ? (
        <SectionMessage appearance="success">Attendance saved.</SectionMessage>
      ) : null}

      <Field label="Session">
        <Select
          options={[{ label: "Select a session…", value: "" }, ...sessionOptions]}
          value={optionValue([{ label: "Select a session…", value: "" }, ...sessionOptions], sessionId)}
          onChange={(e) => {
            setSessionId((e?.value ?? ""));
            setSelections({});
            setSaved(false);
          }}
        />
      </Field>

      {ready ? (
        <Stack space="space.200">
          <Inline spread="space-between" alignBlock="center">
            <Text size="small" color="color.text.subtle">
              {marked}/{players.items.length} players marked
            </Text>
            <Button
              appearance="primary"
              isDisabled={busy || marked === 0}
              onClick={() => void save()}
            >
              {busy ? "Saving…" : "Save attendance"}
            </Button>
          </Inline>
          <Stack space="space.100">
            {players.items.map((player) => {
              const record = existingByPlayer[player.id];
              return (
                <Box key={player.id} xcss={softPanelStyles}>
                  <Inline spread="space-between" alignBlock="center">
                    <Inline space="space.200" alignBlock="center">
                      <Text size="small" weight="semibold">
                        {player.squadNumber ? `#${player.squadNumber} ` : ""}
                        {safeText(player.fullName, 50)}
                      </Text>
                      {record ? <StatusBadge status={record.status} /> : null}
                    </Inline>
                    <Box xcss={{ minWidth: "160px" }}>
                      <Select
                        options={[
                          { label: "—", value: "" },
                          ...STATUS_OPTIONS,
                        ]}
                        value={optionValue([
                          { label: "—", value: "" },
                          ...STATUS_OPTIONS,
                        ], selections[player.id] || "")}
                        onChange={(e) =>
                          setSelections((prev) => ({
                            ...prev,
                            [player.id]: (e?.value ?? ""),
                          }))
                        }
                      />
                    </Box>
                  </Inline>
                </Box>
              );
            })}
          </Stack>
        </Stack>
      ) : sessionId ? (
        <Text color="color.text.subtle" size="small">Loading register…</Text>
      ) : (
        <Text color="color.text.subtle" size="small">
          Select a session to take attendance.
        </Text>
      )}
    </Panel>
  );
}
