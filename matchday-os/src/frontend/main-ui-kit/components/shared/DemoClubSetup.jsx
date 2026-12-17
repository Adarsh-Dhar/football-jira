import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Heading, Inline, SectionMessage, Stack, Text, xcss } from "@forge/react";

import { apiRequest } from "../../api";
import ConfirmActionModal from "./ConfirmActionModal";
import { CLUB_ROLES } from "../../workflows/permissions";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

const logPanelStyles = xcss({
  backgroundColor: "color.background.neutral",
  borderRadius: "border.radius",
  padding: "space.150",
});

const POLL_MS = 2000;
const MAX_LOG_LINES = 40;

/**
 * DemoClubSetup is the development-only "Populate Demo Club" action.
 * It drives the backend /demo endpoints (mounted only outside
 * production) to seed the active club with the full connected demo
 * dataset, then shows the verification report. Rendering is limited
 * to club admins; the backend independently enforces admin ("*")
 * permission and refuses to run when NODE_ENV=production.
 */
export default function DemoClubSetup({ roles = [] }) {
  const [job, setJob] = useState(null);
  const [verify, setVerify] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null); // 'seed' | 'reset' | null
  const [busy, setBusy] = useState(false);
  const pollRef = useRef(null);

  const isAdmin = roles.includes(CLUB_ROLES.ADMIN);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await apiRequest("/demo/status");
      setJob(status);
      return status;
    } catch (err) {
      // Route absent (production build or older backend): hide quietly
      // after the first failure rather than nagging every render.
      setError(err?.message ?? "Demo endpoints unavailable");
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return undefined;
    let cancelled = false;
    (async () => {
      const status = await refreshStatus();
      if (cancelled || !status) return;
      if (status.status === "running") {
        pollRef.current = setInterval(async () => {
          const next = await refreshStatus();
          if (next && next.status !== "running") stopPolling();
        }, POLL_MS);
      }
    })();
    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [isAdmin, refreshStatus, stopPolling]);

  if (!isAdmin) return null;

  const running = job?.status === "running";

  async function startSeed() {
    setBusy(true);
    setError(null);
    setNotice(null);
    setModal(null);
    try {
      await apiRequest("/demo/seed", { method: "POST" });
      setJob((prev) => ({ ...(prev ?? {}), status: "running", logs: [] }));
      stopPolling();
      pollRef.current = setInterval(async () => {
        const next = await refreshStatus();
        if (next && next.status !== "running") {
          stopPolling();
          if (next.status === "done") {
            setNotice(
              `Demo club populated: ${next.summary?.totalDemoRows ?? 0} rows ` +
                `across ${next.summary?.tablesWithDemoRows ?? 0} tables.`,
            );
          }
        }
      }, POLL_MS);
    } catch (err) {
      setError(err?.message ?? "Failed to start demo seed");
    } finally {
      setBusy(false);
    }
  }

  async function runReset() {
    setBusy(true);
    setError(null);
    setNotice(null);
    setModal(null);
    try {
      const result = await apiRequest("/demo/reset", {
        method: "POST",
        body: { confirm: true },
      });
      setNotice(
        `Demo data removed: ${result.deletedRows} rows across ` +
          `${result.tablesAffected} tables.`,
      );
      setVerify(null);
      await refreshStatus();
    } catch (err) {
      setError(err?.message ?? "Failed to reset demo data");
    } finally {
      setBusy(false);
    }
  }

  async function runVerify() {
    setBusy(true);
    setError(null);
    try {
      const report = await apiRequest("/demo/verify");
      setVerify(report);
    } catch (err) {
      setError(err?.message ?? "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  const failedChecks = verify
    ? verify.relationshipChecks.filter((c) => !c.ok).length +
      verify.scenarioChecks.filter((c) => !c.ok).length
    : 0;

  return (
    <Box xcss={panelStyles}>
      <Stack space="space.150">
        <Heading as="h3">Demo Club Setup</Heading>
        <Text color="color.text.subtle" size="small">
          Development tool: populate this club with the full connected demo
          dataset (squad, academy, staff, fixtures, finance, governance and
          every other module), verify the relationships, or remove only the
          demo-seeded rows. Never available in production.
        </Text>

        {error ? (
          <SectionMessage appearance="error">{error}</SectionMessage>
        ) : null}
        {notice ? (
          <SectionMessage appearance="success">{notice}</SectionMessage>
        ) : null}
        {job?.status === "failed" ? (
          <SectionMessage appearance="error">
            Demo seed failed: {job.error ?? "unknown error"}
          </SectionMessage>
        ) : null}

        <Inline space="space.100" shouldWrap alignBlock="center">
          <Button
            appearance="primary"
            onClick={() => setModal("seed")}
            isDisabled={busy || running}
          >
            {running ? "Populating…" : "Populate Demo Club"}
          </Button>
          <Button
            appearance="default"
            onClick={runVerify}
            isDisabled={busy}
          >
            Verify demo data
          </Button>
          <Button
            appearance="danger"
            onClick={() => setModal("reset")}
            isDisabled={busy || running}
          >
            Reset demo data
          </Button>
        </Inline>

        {running || (job?.logs?.length ?? 0) > 0 ? (
          <Box xcss={logPanelStyles}>
            <Stack space="space.050">
              <Text weight="semibold" size="small">
                {running ? "Seeding in progress…" : "Last run log"}
              </Text>
              {(job?.logs ?? []).slice(-MAX_LOG_LINES).map((line, i) => (
                <Text key={i} size="small" color="color.text.subtle">
                  {line}
                </Text>
              ))}
            </Stack>
          </Box>
        ) : null}

        {job?.summary ? (
          <Text size="small">
            Last run {job.status}: {job.summary.totalDemoRows} rows across{" "}
            {job.summary.tablesWithDemoRows} tables
            {job.summary.failedOps > 0
              ? `, ${job.summary.failedOps} failed operations`
              : ""}
            .
          </Text>
        ) : null}

        {verify ? (
          <Box xcss={logPanelStyles}>
            <Stack space="space.100">
              <Text weight="semibold" size="small">
                Verification report — {verify.clubName ?? verify.clubId}
              </Text>
              <Text size="small">
                {verify.tablesWithDemoRows} tables, {verify.totalDemoRows} rows
                {" · "}
                {verify.modulesCovered} modules
                {" · "}
                {verify.resourcesWithoutRows.length} tables without demo rows
              </Text>
              <Text size="small">
                Relationship checks: {verify.relationshipChecks.filter((c) => c.ok).length}/
                {verify.relationshipChecks.length} passed · Scenario checks:{" "}
                {verify.scenarioChecks.filter((c) => c.ok).length}/
                {verify.scenarioChecks.length} passed
              </Text>
              {failedChecks > 0 ? (
                <SectionMessage appearance="warning">
                  {failedChecks} verification checks failed — review the
                  per-check details via the demo:verify CLI or API.
                </SectionMessage>
              ) : null}
              <Text
                size="small"
                color={
                  verify.readyForAcceptanceTesting
                    ? "color.text.success"
                    : "color.text.warning"
                }
              >
                {verify.readyForAcceptanceTesting
                  ? "Ready for acceptance testing"
                  : "Not ready for acceptance testing"}
              </Text>
            </Stack>
          </Box>
        ) : null}
      </Stack>

      <ConfirmActionModal
        open={modal === "seed"}
        title="Populate Demo Club"
        description="This creates realistic, interconnected fictional data for every module: 25 first-team players, 12 academy players, 15 staff, fixtures, contracts, injuries, finance, governance and more. Existing club data is not modified. Continue?"
        confirmLabel="Populate"
        busy={busy}
        onConfirm={startSeed}
        onClose={() => setModal(null)}
      />
      <ConfirmActionModal
        open={modal === "reset"}
        title="Reset demo data"
        description="This deletes ONLY the records created by the demo seeder for this club. Manually created club data is not touched. Continue?"
        confirmLabel="Delete demo data"
        danger
        busy={busy}
        onConfirm={runReset}
        onClose={() => setModal(null)}
      />
    </Box>
  );
}
