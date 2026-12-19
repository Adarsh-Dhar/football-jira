import React, { useEffect, useState } from "react";
import { rovo } from "@forge/bridge";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { Panel, normaliseError } from "../shared/ui";
import {
  SCOUT_INTELLIGENCE_AGENT,
  normaliseAssistantPrompts,
} from "./scout-intelligence-prompts";

/**
 * useScoutIntelligence wraps the Forge Rovo bridge. `rovo.open` opens
 * the native Rovo chat sidebar with the Scout Intelligence agent and
 * an optional pre-filled prompt; it does not return a transcript, so
 * this UI is an entry point rather than an embedded chatbot.
 */
function useScoutIntelligence() {
  const [enabled, setEnabled] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    rovo
      .isEnabled()
      .then((value) => {
        if (alive) setEnabled(Boolean(value));
      })
      .catch(() => {
        if (alive) setEnabled(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  async function ask(prompt) {
    const value = String(prompt ?? "").trim();
    if (!value || busy || enabled !== true) return false;
    setBusy(true);
    setError("");
    try {
      await rovo.open({
        ...SCOUT_INTELLIGENCE_AGENT,
        prompt: value.slice(0, 2000),
      });
      return true;
    } catch (err) {
      setError(normaliseError(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { enabled, busy, error, ask };
}

/**
 * ScoutIntelligenceAssistant is the SCOUT DESK "chatbot" section: it
 * explains the read-only boundary, offers contextual starter prompts
 * and lets staff open the native Scout Intelligence agent with a
 * custom question.
 */
export default function ScoutIntelligenceAssistant({
  title = "Scout Intelligence",
  subtitle = "Ask Rovo to summarise submitted scouting evidence, compare candidates and flag gaps. Rovo opens in the chat sidebar and stays read-only.",
  prompts,
  placeholder = "Ask about players, reports, assignments or shortlists…",
  actionLabel = "Ask Rovo",
}) {
  const { enabled, busy, error, ask } = useScoutIntelligence();
  const [question, setQuestion] = useState("");
  const suggestions = normaliseAssistantPrompts(prompts);

  async function askCustom() {
    const value = question.trim();
    if (!value) return;
    if (await ask(value)) setQuestion("");
  }

  return (
    <Panel title={title} subtitle={subtitle}>
      {enabled === null ? (
        <Inline alignBlock="center" space="space.100">
          <Spinner size="small" />
          <Text size="small" color="color.text.subtle">
            Checking Rovo availability…
          </Text>
        </Inline>
      ) : enabled === false ? (
        <SectionMessage appearance="information">
          Rovo chat is not enabled for this site, so the Scout Intelligence
          assistant is unavailable.
        </SectionMessage>
      ) : (
        <Stack space="space.150">
          <Stack space="space.050">
            <Text size="small" weight="semibold">
              Suggested questions
            </Text>
            <Inline shouldWrap space="space.100">
              {suggestions.map((item) => (
                <Button
                  key={item.key}
                  appearance="subtle"
                  isDisabled={busy}
                  onClick={() => void ask(item.prompt)}
                >
                  {item.label}
                </Button>
              ))}
            </Inline>
          </Stack>

          <Inline space="space.100" alignBlock="end">
            <Box xcss={{ minWidth: "260px" }}>
              <Textfield
                label="Ask Scout Intelligence"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={placeholder}
              />
            </Box>
            <Button
              appearance="primary"
              isDisabled={busy || !question.trim()}
              onClick={() => void askCustom()}
            >
              {busy ? "Opening…" : actionLabel}
            </Button>
          </Inline>

          {error ? (
            <SectionMessage appearance="error">{error}</SectionMessage>
          ) : null}
          <Text size="small" color="color.text.subtle">
            Advisory only: Rovo can summarise evidence and recommend next
            steps, but it cannot create records, submit reports or change
            recruitment decisions.
          </Text>
        </Stack>
      )}
    </Panel>
  );
}

/**
 * ScoutIntelligenceButton is the compact contextual entry point used on
 * player, assignment, report and shortlist screens. It renders nothing
 * when Rovo is unavailable for the tenant.
 */
export function ScoutIntelligenceButton({
  prompt,
  label = "Ask Rovo",
  appearance = "subtle",
  disabled = false,
}) {
  const { enabled, busy, error, ask } = useScoutIntelligence();
  const value = String(prompt ?? "").trim();

  if (enabled !== true) return null;

  return (
    <Inline space="space.100" alignBlock="center">
      <Button
        appearance={appearance}
        isDisabled={disabled || busy || !value}
        onClick={() => void ask(value)}
      >
        {busy ? "Opening…" : label}
      </Button>
      {error ? (
        <Text size="small" color="color.text.danger">
          {error}
        </Text>
      ) : null}
    </Inline>
  );
}
