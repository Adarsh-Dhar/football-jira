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

function recordStatuses(record) {
  return [record?.status, record?.approvalStatus]
    .filter((value) => value !== undefined && value !== null)
    .map((value) => String(value).toLowerCase());
}

/**
 * ApprovalActions renders the workflow action buttons declared for a
 * resource (approve / reject / submit / resolve / publish / …) when
 * the record is in a pending state and the user's role allows it.
 * Decisions go through the dedicated backend endpoints declared in
 * action-definitions.js, never a generic PATCH. Success and
 * permission failures are surfaced to the caller via onDecided.
 */
export default function ApprovalActions({
  resourceKey,
  record,
  roles = [],
  onDecided,
  compact = false,
}) {
  const definition = getActionDefinition(resourceKey);
  const [pendingAction, setPendingAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!definition || !record?.id) return null;
  if (!isPendingStatus(definition, record)) return null;
  if (!canPerform(resourceKey, "approve", roles)) return null;

  const statuses = recordStatuses(record);
  const visibleActions = (definition.actions || []).filter((action) => {
    if (!action?.path) return false;
    if (Array.isArray(action.statuses) && action.statuses.length) {
      return action.statuses.some((status) => statuses.includes(String(status).toLowerCase()));
    }
    return true;
  });
  if (!visibleActions.length) return null;

  async function run(action, reason) {
    setBusy(true);
    setError("");
    try {
      const path = action.path.replace(":id", encodeURIComponent(record.id));
      await apiRequest(path, {
        method: action.method || "POST",
        body: reason ? { reason } : {},
      });
      setPendingAction(null);
      onDecided?.(action.key, record);
    } catch (decisionError) {
      setError(normaliseError(decisionError));
      setPendingAction(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Inline space="space.050" shouldWrap>
        {visibleActions.map((action) => (
          <Button
            key={action.key}
            appearance={action.danger ? "danger" : compact ? "subtle" : "primary"}
            isDisabled={busy}
            onClick={() => setPendingAction(action)}
          >
            {action.label}
          </Button>
        ))}
      </Inline>
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      {visibleActions.map((action) => (
        <ConfirmActionModal
          key={action.key}
          open={pendingAction?.key === action.key}
          title={`${action.label} ${definition.label.toLowerCase()}?`}
          description={
            action.confirm ||
            "This decision is recorded against your account and cannot be undone from this screen."
          }
          confirmLabel={action.label}
          danger={Boolean(action.danger)}
          acceptsReason={Boolean(action.acceptsReason)}
          busy={busy}
          onConfirm={(reason) => void run(action, reason)}
          onClose={() => setPendingAction(null)}
        />
      ))}
    </>
  );
}
