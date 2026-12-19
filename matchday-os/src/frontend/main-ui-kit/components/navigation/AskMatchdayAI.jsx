import React, { useEffect, useState } from "react";
import { Button, Inline, Text } from "@forge/react";
import { rovo } from "@forge/bridge";

import { formatDate, safeText } from "../shared/ui";

// The Forge Rovo agent declared in manifest.yml under rovo:agent.
// agentKey must match the manifest key exactly; agentName is what
// users see in the chat header.
const MATCHDAY_AGENT = {
  type: "forge",
  agentName: "Matchday Operations",
  agentKey: "matchday-operations-agent",
};

/**
 * Default prompt for the readiness-oriented entry points (fixture
 * header and Overview tab). The fixture UUID is included so the
 * agent can call get-fixture-readiness / list-operational-actions
 * for THIS fixture without the user repeating it.
 */
export function buildFixtureReadinessPrompt(fixture) {
  const opponent = safeText(fixture?.opponent || "the fixture", 60);
  const kickoff = fixture?.kickoffAt ? formatDate(fixture.kickoffAt) : "unknown";
  return (
    `Review the operational readiness of fixture ${fixture?.id} ` +
    `(${opponent}, kickoff ${kickoff}). What is blocking matchday readiness?`
  );
}

/**
 * Prompt for the Changes tab: steer the agent at the change history
 * and impact assessments rather than general readiness.
 */
export function buildFixtureChangePrompt(fixture) {
  const opponent = safeText(fixture?.opponent || "the fixture", 60);
  return (
    `Review the recorded changes and impact assessments for fixture ` +
    `${fixture?.id} (${opponent}). What changed, and which departments ` +
    `are affected?`
  );
}

/**
 * "Ask Matchday AI" button. It does NOT embed a chatbox: it opens
 * Atlassian's native Rovo chat sidebar via the @forge/bridge rovo
 * API, pre-loaded with the Matchday Operations agent and a
 * fixture-aware prompt. The button renders only when Rovo is
 * enabled on the site; on products where the bridge cannot open
 * Rovo (unsupported module) or on any bridge failure it stays
 * hidden or shows a small inline error.
 */
export default function AskMatchdayAI({ fixture, prompt }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Probe once: rovo.isEnabled reports whether the tenant has Rovo
  // Chat available. Any failure means we simply do not render.
  useEffect(() => {
    let alive = true;
    Promise.resolve()
      .then(() => (rovo?.isEnabled ? rovo.isEnabled() : false))
      .then((ok) => {
        if (alive) setEnabled(Boolean(ok));
      })
      .catch(() => {
        if (alive) setEnabled(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!enabled || !fixture?.id) {
    return null;
  }

  async function openChat() {
    setBusy(true);
    setError("");
    try {
      await rovo.open({
        ...MATCHDAY_AGENT,
        prompt: prompt || buildFixtureReadinessPrompt(fixture),
      });
    } catch (err) {
      setError(err?.message || "Rovo chat could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Inline space="space.100" alignBlock="center">
      <Button appearance="primary" isDisabled={busy} onClick={openChat}>
        {busy ? "Opening…" : "Ask Matchday AI"}
      </Button>
      {error ? (
        <Text size="small" color="color.text.danger">
          {error}
        </Text>
      ) : null}
    </Inline>
  );
}
