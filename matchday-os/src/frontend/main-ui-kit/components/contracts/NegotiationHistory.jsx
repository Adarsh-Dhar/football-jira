import React, { useState } from "react";
import {
  Button,
  Inline,
  SectionMessage,
  Stack,
  Text,
  TextArea,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import { Field, LoadingOrError, useApiList, formatDate, normaliseError, safeText } from "../shared/ui";

/**
 * NegotiationHistory renders the offer/change log recorded against a
 * contract or transfer (`GET|POST {basePath}`). Each entry stores an
 * optional structured offer payload plus free-text notes and the
 * actor/timestamp supplied by the backend.
 */
export default function NegotiationHistory({ basePath, title = "Negotiation history" }) {
  const { items, loading, error, reload } = useApiList(basePath, { pageSize: 50 });
  const [notes, setNotes] = useState("");
  const [offerJson, setOfferJson] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  async function submit() {
    setFormError("");
    let offer;
    if (offerJson.trim()) {
      try {
        offer = JSON.parse(offerJson);
      } catch {
        setFormError("Offer must be valid JSON.");
        return;
      }
    }
    if (!offer && !notes.trim()) {
      setFormError("Enter an offer or notes before saving.");
      return;
    }
    setBusy(true);
    try {
      await apiRequest(basePath, {
        method: "POST",
        body: { offer, notes: notes.trim() || undefined },
      });
      setNotes("");
      setOfferJson("");
      reload();
    } catch (err) {
      setFormError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack space="space.150">
      <Text size="small" weight="semibold">{title}</Text>
      <LoadingOrError loading={loading} error={error} />
      {!loading && items.length === 0 ? (
        <Text size="small" color="color.text.subtle">
          No negotiation entries recorded yet.
        </Text>
      ) : (
        items.map((entry) => (
          <Stack key={entry.id} space="space.050">
            <Inline spread="space-between" alignBlock="center">
              <Text size="small" weight="semibold">
                {formatDate(entry.createdAt)}
              </Text>
              {entry.actorUserId ? (
                <Text size="small" color="color.text.subtle">
                  {safeText(entry.actorUserId, 12)}
                </Text>
              ) : null}
            </Inline>
            {entry.offer ? (
              <Text size="small">
                {safeText(JSON.stringify(entry.offer), 200)}
              </Text>
            ) : null}
            {entry.notes ? (
              <Text size="small" color="color.text.subtle">
                {safeText(entry.notes, 200)}
              </Text>
            ) : null}
          </Stack>
        ))
      )}
      <Stack space="space.100">
        <Field label="Offer (JSON, optional)">
          <TextArea
            placeholder='{"fee": 1500000, "currency": "GBP"}'
            value={offerJson}
            onChange={(e) => setOfferJson(e.target.value)}
          />
        </Field>
        <Field label="Notes">
          <Textfield
            placeholder="What changed in this round of negotiation…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
        {formError ? (
          <SectionMessage appearance="error">{formError}</SectionMessage>
        ) : null}
        <Inline>
          <Button
            appearance="primary"
            isDisabled={busy}
            onClick={() => void submit()}
          >
            {busy ? "Saving…" : "Add entry"}
          </Button>
        </Inline>
      </Stack>
    </Stack>
  );
}
