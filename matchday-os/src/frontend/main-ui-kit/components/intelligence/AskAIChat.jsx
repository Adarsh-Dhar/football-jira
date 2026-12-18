import React, { useState } from "react";
import { Button, Inline, Stack, Text, TextArea, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";
import { normaliseError } from "../shared/text";

const AI = "/modules/ai-football-operations-intelligence";

/**
 * AskAIChat is the club-context Q&A surface: the question history
 * doubles as the chat transcript (each POST /queries answers with
 * live club context via Gemini), and the composer asks a new
 * question. Answers persist as query records.
 */
export default function AskAIChat() {
  const queries = useApiList(`${AI}/queries`, { pageSize: 50 });
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask() {
    const trimmed = question.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError("");
    try {
      await apiRequest(`${AI}/queries`, {
        method: "POST",
        body: { title: trimmed.slice(0, 120), question: trimmed },
      });
      setQuestion("");
      queries.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  const history = [...queries.items].reverse();

  return (
    <Panel title="Ask AI" subtitle="Answers are generated from live club operational context.">
      <Stack space="space.200">
        <Stack space="space.150">
          {history.slice(0, 8).map((query) => (
            <Stack key={query.id} space="space.050">
              <Inline space="space.100" alignBlock="center">
                <Text size="small" weight="semibold">
                  {safeText(query.question || query.title, 200)}
                </Text>
                {query.status ? <StatusBadge status={query.status} /> : null}
              </Inline>
              {query.answer ? (
                <Text size="small" color="color.text.subtle">
                  {safeText(query.answer, 600)}
                </Text>
              ) : (
                <Text size="small" color="color.text.subtle">
                  Awaiting an answer…
                </Text>
              )}
            </Stack>
          ))}
          {history.length === 0 ? (
            <Text size="small" color="color.text.subtle">
              No questions yet — ask the first one below.
            </Text>
          ) : null}
        </Stack>
        <Stack space="space.100">
          <Textfield
            label="Your question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Which fixtures are played this week?"
          />
          {error ? (
            <Text size="small" color="color.text.danger">{error}</Text>
          ) : null}
          <Inline>
            <Button
              appearance="primary"
              isDisabled={busy || !question.trim()}
              onClick={ask}
            >
              {busy ? "Asking…" : "Ask"}
            </Button>
          </Inline>
        </Stack>
      </Stack>
    </Panel>
  );
}
