import React, { useState } from "react";
import { Button, Inline, SectionMessage } from "@forge/react";

import { apiRequest } from "../../api";
import { getActionDefinition, isPendingStatus } from "../../workflows/action-definitions";
import { canPerform } from "../../workflows/permissions";
import ConfirmActionModal from "./ConfirmActionModal";

function normaliseError(error) {
  if (error?.status === 403) return "You do not have permission to decide this item.";
  if (error?.status === 404) return "This record was not found.";
  if (error?.status === 409) return "This record has already been decided.";
  return error?.message || "The decision could not be saved.";
}

/**
 * ApprovalActions renders Approve / Reject controls for a record when
 * its status is pending and the action definition exists for the
 * resource. Decisions go through the dedicated backend endpoints,
 * never a generic PATCH. Success and permission failures are surfaced
 * to the caller via onDecided/onError.
 */
export default function ApprovalActions({
  resourceKey,
  record,
  roles = [],
  onDecided,
  compact = false,
}) {
  const definition = getActionDefinition(resourceKey);
  const [pendingAction, setPendingAction] = useState(null); // "approve" | "reject"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!definition || !record?.id) return null;
  if (!isPendingStatus(definition, record.status ?? record.approvalStatus)) return null;

  const canApprove = canPerform(resourceKey, "approve", roles);
  const canReject = Boolean(definition.reject) && canPerform(resourceKey, "approve", roles);
  if (!canApprove && !canReject) return null;

  async function decide(action, reason) {
    const spec = definition[action];
    if (!spec) return;
    setBusy(true);
    setError("");
    try {
      const path = spec.path.replace(":id", encodeURIComponent(record.id));
      await apiRequest(path, {
        method: spec.method || "POST",
        body: reason ? { reason } : {},
      });
      setPendingAction(null);
      onDecided?.(action, record);
    } catch (decisionError) {
      setError(normaliseError(decisionError));
      setPendingAction(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Inline space="space.050">
        {canApprove && definition.approve ? (
          <Button
            appearance={compact ? "subtle" : "primary"}
            isDisabled={busy}
            onClick={() => setPendingAction("approve")}
          >
            Approve
          </Button>
        ) : null}
        {canReject && definition.reject ? (
          <Button
            appearance="subtle"
            isDisabled={busy}
            onClick={() => setPendingAction("reject")}
          >
            Reject
          </Button>
        ) : null}
      </Inline>
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      <ConfirmActionModal
        open={pendingAction === "approve"}
        title={`Approve ${definition.label.toLowerCase()}?`}
        description="This decision is recorded against your account and cannot be undone from this screen."
        confirmLabel="Approve"
        busy={busy}
        onConfirm={() => void decide("approve")}
        onClose={() => setPendingAction(null)}
      />
      <ConfirmActionModal
        open={pendingAction === "reject"}
        title={`Reject ${definition.label.toLowerCase()}?`}
        description="The record will be marked as rejected. You can add a reason for the decision record."
        confirmLabel="Reject"
        danger
        acceptsReason={Boolean(definition.reject?.acceptsReason)}
        busy={busy}
        onConfirm={(reason) => void decide("reject", reason)}
        onClose={() => setPendingAction(null)}
      />
    </>
  );
}
