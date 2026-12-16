import React, { useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  SectionMessage,
  Select,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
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
import { canPerform } from "../../workflows/permissions";

const CLEARANCES_PATH = "/modules/injury-management-rehabilitation/clearances";

/**
 * MedicalClearancePanel manages clearance requests for a single
 * injury: raise a clearance request, then approve (cleared) or
 * reject (withheld) it. Approve/reject hit the dedicated backend
 * endpoints which enforce the ClearancesApprove permission and
 * separation of duties server-side; the UI gate only hides buttons
 * the role could never use.
 */
export default function MedicalClearancePanel({ injury, roles = [], onChanged }) {
  const clearances = useApiList(
    `${CLEARANCES_PATH}?injuryId=${injury.id}&pageSize=100`,
  );
  const [showForm, setShowForm] = useState(false);
  const [clearedOn, setClearedOn] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const canApprove = canPerform(
    "injury-management-rehabilitation/clearances",
    "approve",
    roles,
  );

  async function run(key, fn) {
    setBusy(key);
    setError("");
    try {
      await fn();
      await clearances.reload();
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  async function createClearance() {
    await apiRequest(CLEARANCES_PATH, {
      method: "POST",
      body: {
        injuryId: injury.id,
        playerId: injury.playerId,
        ...(clearedOn ? { clearedOn } : {}),
      },
    });
    setShowForm(false);
    setClearedOn("");
  }

  async function decide(id, decision) {
    await apiRequest(`${CLEARANCES_PATH}/${id}/${decision}`, {
      method: "POST",
      body: {},
    });
  }

  return (
    <Panel
      title="Medical clearance"
      subtitle="Clearance requests and approval decisions for this injury."
      action={
        <Button appearance="subtle" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "Request clearance"}
        </Button>
      }
    >
      <LoadingOrError loading={clearances.loading} error={clearances.error} />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      {showForm ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.150">
            <Field label="Cleared on (optional - defaults to today)">
              <Textfield
                type="date"
                value={clearedOn}
                onChange={(e) => setClearedOn(e.target.value)}
              />
            </Field>
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busy !== ""}
                onClick={() => void run("create", createClearance)}
              >
                {busy === "create" ? "Requesting…" : "Submit request"}
              </Button>
            </Inline>
          </Stack>
        </Box>
      ) : null}

      {clearances.items.length === 0 && !clearances.loading ? (
        <Text color="color.text.subtle" size="small">
          No clearance requests for this injury.
        </Text>
      ) : (
        <Stack space="space.100">
          {clearances.items.map((c) => (
            <Box key={c.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Inline space="space.200" alignBlock="center">
                  <Text size="small" weight="semibold">
                    {safeText(c.playerName || injury.playerName, 60)}
                  </Text>
                  <StatusBadge status={c.status} />
                </Inline>
                <Text size="small" color="color.text.subtle">
                  {formatDate(c.decidedAt || c.clearedOn || c.createdAt)}
                </Text>
              </Inline>
              {c.status === "pending" && canApprove ? (
                <Inline space="space.100">
                  <Button
                    appearance="primary"
                    isDisabled={busy !== ""}
                    onClick={() => void run(c.id, () => decide(c.id, "approve"))}
                  >
                    {busy === c.id ? "Working…" : "Approve - cleared"}
                  </Button>
                  <Button
                    appearance="warning"
                    isDisabled={busy !== ""}
                    onClick={() => void run(c.id, () => decide(c.id, "reject"))}
                  >
                    Withhold
                  </Button>
                </Inline>
              ) : null}
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
