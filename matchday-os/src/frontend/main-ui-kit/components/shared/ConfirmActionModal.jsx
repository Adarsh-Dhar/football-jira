import React, { useEffect, useState } from "react";
import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTransition,
  Stack,
  Text,
  TextArea,
} from "@forge/react";

/**
 * ConfirmActionModal wraps workflow decisions (approve/reject) in a
 * confirmation dialog. When `acceptsReason` is set, an optional reason
 * is collected and passed back to the caller.
 */
export default function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  acceptsReason = false,
  busy = false,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  return (
    <ModalTransition>
      {open ? (
        <Modal onClose={onClose} width="small">
          <ModalHeader>
            <ModalTitle>{title}</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <Stack space="space.150">
              <Text>{description}</Text>
              {acceptsReason ? (
                <>
                  <Text>Reason (optional)</Text>
                  <TextArea
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Explain the decision…"
                  />
                </>
              ) : null}
            </Stack>
          </ModalBody>
          <ModalFooter>
            <Button appearance="subtle" onClick={onClose} isDisabled={busy}>
              Cancel
            </Button>
            <Button
              appearance={danger ? "danger" : "primary"}
              isDisabled={busy}
              onClick={() => onConfirm(reason.trim() || undefined)}
            >
              {busy ? "Working…" : confirmLabel}
            </Button>
          </ModalFooter>
        </Modal>
      ) : null}
    </ModalTransition>
  );
}
