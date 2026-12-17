import React, { useEffect, useState } from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import { apiRequest } from "../../api";
import { safeText } from "../shared/ui";
import { normaliseError } from "../shared/text";

const AI = "/modules/ai-football-operations-intelligence";

/**
 * RecommendationEvidence fetches the server-verified evidence set
 * for a suggestion. The backend re-checks every stored reference
 * against live club records, so anything rendered here is a real,
 * permitted record — hallucinated ids never reach this component.
 */
export default function RecommendationEvidence({ suggestionId }) {
  const [evidence, setEvidence] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!suggestionId) return undefined;
    let cancelled = false;
    apiRequest(`${AI}/suggestions/${encodeURIComponent(suggestionId)}/evidence`)
      .then((payload) => {
        if (!cancelled) setEvidence(payload?.evidence || payload?.data?.evidence || []);
      })
      .catch((err) => {
        if (!cancelled) setError(normaliseError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [suggestionId]);

  if (error) {
    return (
      <Text size="small" color="color.text.subtle">
        Evidence unavailable: {error}
      </Text>
    );
  }
  if (evidence === null) {
    return (
      <Text size="small" color="color.text.subtle">
        Loading verified evidence…
      </Text>
    );
  }
  if (evidence.length === 0) {
    return (
      <Text size="small" color="color.text.subtle">
        No verified supporting records for this recommendation.
      </Text>
    );
  }
  return (
    <Stack space="space.050">
      <Text size="small" weight="semibold">
        Verified evidence ({evidence.length})
      </Text>
      {evidence.slice(0, 10).map((ref, index) => (
        <Inline key={`${ref.type}:${ref.id}:${index}`} space="space.100" alignBlock="center">
          <Box xcss={{ minWidth: "90px" }}>
            <Text size="small" color="color.text.subtle">
              {safeText(ref.type, 30)}
            </Text>
          </Box>
          <Text size="small">{safeText(ref.label || ref.id, 200)}</Text>
        </Inline>
      ))}
    </Stack>
  );
}
