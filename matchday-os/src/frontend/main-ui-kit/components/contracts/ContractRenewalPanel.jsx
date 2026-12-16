import React, { useState } from "react";
import { Button, Inline, SectionMessage, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import { LoadingOrError, normaliseError, safeText, useApiList } from "../shared/ui";

const CTR = "/modules/contracts-transfers-registration";

/**
 * ContractRenewalPanel sits inside the contract detail view. It lists
 * renewal records linked to the contract and offers a one-click
 * "Start renewal" action that creates a renewal in `open` status via
 * the renewals endpoint.
 */
export default function ContractRenewalPanel({ contract, onCreated }) {
  const { items, loading, error, reload } = useApiList(`${CTR}/renewals`, {
    pageSize: 100,
  });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const renewals = items.filter((r) => r.contractId === contract.id);

  async function startRenewal() {
    setBusy(true);
    setFormError("");
    try {
      await apiRequest(`${CTR}/renewals`, {
        method: "POST",
        body: {
          title: `Renewal: ${contract.title || contract.id}`,
          contractId: contract.id,
          dueOn: contract.expiresOn || undefined,
        },
      });
      reload();
      onCreated?.();
    } catch (err) {
      setFormError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack space="space.100">
      <Text size="small" weight="semibold">Renewals</Text>
      <LoadingOrError loading={loading} error={error} />
      {renewals.length === 0 && !loading ? (
        <Text size="small" color="color.text.subtle">
          No renewal records for this contract.
        </Text>
      ) : (
        renewals.map((r) => (
          <Inline key={r.id} space="space.100" alignBlock="center">
            <Text size="small">{safeText(r.title, 60)}</Text>
            <Text size="small" color="color.text.subtle">
              {safeText(r.status || "", 20)}
            </Text>
          </Inline>
        ))
      )}
      {formError ? (
        <SectionMessage appearance="error">{formError}</SectionMessage>
      ) : null}
      <Inline>
        <Button appearance="subtle" isDisabled={busy} onClick={() => void startRenewal()}>
          {busy ? "Creating…" : "Start renewal"}
        </Button>
      </Inline>
    </Stack>
  );
}
