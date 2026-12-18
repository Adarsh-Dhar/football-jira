import React, { useState } from "react";
import { Button, Inline, SectionMessage, Stack, Text, TextArea } from "@forge/react";

import { apiRequest } from "../../api";
import { formatDate, normaliseError, safeText, useApiList } from "../shared/ui";

const HR = "/modules/staff-management-human-resources";

/**
 * PerformanceReviewPanel lists a staff member's performance reviews
 * and lets a reviewer record review notes against a scheduled review
 * (PATCH summaryRef/notes where the backend accepts them).
 */
export default function PerformanceReviewPanel({ staffId }) {
  const { items, loading, error, reload } = useApiList(`${HR}/performance-reviews`, {
    pageSize: 100,
  });
  const [notesFor, setNotesFor] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const reviews = items.filter((r) => r.staffId === staffId);

  async function saveNotes(review) {
    setBusy(true);
    setFormError("");
    try {
      await apiRequest(`${HR}/performance-reviews/${encodeURIComponent(review.id)}`, {
        method: "PATCH",
        body: { summaryRef: notes.trim() || review.summaryRef },
      });
      setNotesFor("");
      setNotes("");
      reload();
    } catch (err) {
      setFormError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack space="space.100">
      <Text size="small" weight="semibold">Performance reviews</Text>
      {error ? <SectionMessage appearance="warning">{error}</SectionMessage> : null}
      {!loading && reviews.length === 0 ? (
        <Text size="small" color="color.text.subtle">No reviews scheduled.</Text>
      ) : (
        reviews.map((review) => (
          <Stack key={review.id} space="space.050">
            <Inline spread="space-between" alignBlock="center">
              <Text size="small">
                {review.reviewOn ? formatDate(review.reviewOn) : "Unscheduled"} ·{" "}
                {safeText(review.status || "", 20)}
              </Text>
              <Button
                appearance="subtle"
                onClick={() =>
                  setNotesFor(notesFor === review.id ? "" : review.id)
                }
              >
                Notes
              </Button>
            </Inline>
            {review.summaryRef ? (
              <Text size="small" color="color.text.subtle">
                {safeText(review.summaryRef, 200)}
              </Text>
            ) : null}
            {notesFor === review.id ? (
              <Stack space="space.050">
                <TextArea
                  placeholder="Review notes…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                {formError ? (
                  <SectionMessage appearance="error">{formError}</SectionMessage>
                ) : null}
                <Inline>
                  <Button
                    appearance="primary"
                    isDisabled={busy}
                    onClick={() => void saveNotes(review)}
                  >
                    {busy ? "Saving…" : "Save notes"}
                  </Button>
                </Inline>
              </Stack>
            ) : null}
          </Stack>
        ))
      )}
    </Stack>
  );
}
