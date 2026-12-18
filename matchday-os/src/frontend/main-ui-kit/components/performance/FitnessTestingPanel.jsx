import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const TESTS_PATH = "/modules/player-performance-sports-science/fitness-tests";
const RESULTS_PATH =
  "/modules/player-performance-sports-science/fitness-results";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

/**
 * FitnessTestingPanel manages scheduled fitness tests and records
 * real per-player results. Results are entered by staff against a
 * completed test - no values are generated automatically.
 */
export default function FitnessTestingPanel() {
  const tests = useApiList(TESTS_PATH, { pageSize: 200 });
  const results = useApiList(RESULTS_PATH, { pageSize: 500 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [testName, setTestName] = useState("");
  const [scheduledOn, setScheduledOn] = useState("");
  const [resultTestId, setResultTestId] = useState("");
  const [resultPlayerId, setResultPlayerId] = useState("");
  const [resultValue, setResultValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const playerOptions = useMemo(
    () =>
      players.items.map((p) => ({
        label: safeText(p.fullName, 60),
        value: p.id,
      })),
    [players.items],
  );

  const testOptions = useMemo(
    () =>
      tests.items.map((t) => ({
        label: safeText(t.testName, 60),
        value: t.id,
      })),
    [tests.items],
  );

  const testById = useMemo(() => {
    const map = new Map();
    for (const t of tests.items) map.set(t.id, t);
    return map;
  }, [tests.items]);

  const playerById = useMemo(() => {
    const map = new Map();
    for (const p of players.items) map.set(p.id, p.fullName);
    return map;
  }, [players.items]);

  async function createTest() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(TESTS_PATH, {
        method: "POST",
        body: {
          testName: testName.trim(),
          ...(scheduledOn ? { scheduledOn } : {}),
        },
      });
      setTestName("");
      setScheduledOn("");
      await tests.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function recordResult() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(RESULTS_PATH, {
        method: "POST",
        body: {
          testId: resultTestId,
          playerId: resultPlayerId,
          ...(resultValue !== "" ? { resultValue: Number(resultValue) } : {}),
        },
      });
      setResultValue("");
      await results.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  async function setTestStatus(id, status) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`${TESTS_PATH}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { status },
      });
      await tests.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack space="space.200">
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      <Panel
        title="Schedule a fitness test"
        subtitle="Create a test, then record results per player."
      >
        <LoadingOrError
          loading={tests.loading || players.loading}
          error={tests.error || players.error}
        />
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "220px" }}>
            <Field label="Test name">
              <Textfield
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "150px" }}>
            <Field label="Scheduled on">
              <Textfield
                type="date"
                value={scheduledOn}
                onChange={(e) => setScheduledOn(e.target.value)}
              />
            </Field>
          </Box>
          <Button
            appearance="primary"
            isDisabled={busy || !testName.trim()}
            onClick={() => void createTest()}
          >
            {busy ? "Saving…" : "Add test"}
          </Button>
        </Inline>

        {tests.items.length === 0 && !tests.loading ? (
          <Text color="color.text.subtle" size="small">
            No fitness tests scheduled yet.
          </Text>
        ) : (
          <Stack space="space.100">
            {tests.items.map((t) => (
              <Box key={t.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Stack space="space.050">
                    <Text size="small" weight="semibold">
                      {safeText(t.testName, 60)}
                    </Text>
                    <Text size="small" color="color.text.subtle">
                      {t.scheduledOn ? formatDate(t.scheduledOn) : "Unscheduled"}
                    </Text>
                  </Stack>
                  <Inline space="space.150" alignBlock="center">
                    <StatusBadge status={t.status} />
                    {String(t.status).toLowerCase() === "planned" ? (
                      <Button
                        appearance="subtle"
                        isDisabled={busy}
                        onClick={() => void setTestStatus(t.id, "completed")}
                      >
                        Mark completed
                      </Button>
                    ) : null}
                  </Inline>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      <Panel
        title="Record a result"
        subtitle="Enter a measured result for a player against a test."
      >
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Test">
              <Select
                options={[
                  { label: "Select a test…", value: "" },
                  ...testOptions,
                ]}
                value={optionValue([
                  { label: "Select a test…", value: "" },
                  ...testOptions,
                ], resultTestId)}
                onChange={(e) => setResultTestId((e?.value ?? ""))}
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Player">
              <Select
                options={[
                  { label: "Select a player…", value: "" },
                  ...playerOptions,
                ]}
                value={optionValue([
                  { label: "Select a player…", value: "" },
                  ...playerOptions,
                ], resultPlayerId)}
                onChange={(e) => setResultPlayerId((e?.value ?? ""))}
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "140px" }}>
            <Field label="Result value">
              <Textfield
                type="number"
                value={resultValue}
                onChange={(e) => setResultValue(e.target.value)}
              />
            </Field>
          </Box>
          <Button
            appearance="primary"
            isDisabled={busy || !resultTestId || !resultPlayerId}
            onClick={() => void recordResult()}
          >
            {busy ? "Saving…" : "Record result"}
          </Button>
        </Inline>

        <LoadingOrError loading={results.loading} error={results.error} />
        {results.items.length === 0 && !results.loading ? (
          <Text color="color.text.subtle" size="small">
            No results recorded yet.
          </Text>
        ) : (
          <Stack space="space.100">
            {results.items.slice(0, 50).map((r) => (
              <Box key={r.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small">
                    {safeText(
                      testById.get(r.testId)?.testName || "Unknown test",
                      50,
                    )}{" "}
                    — {safeText(playerById.get(r.playerId) || r.playerId, 50)}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    {r.resultValue ?? "—"} · {formatDate(r.createdAt)}
                  </Text>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>
    </Stack>
  );
}
