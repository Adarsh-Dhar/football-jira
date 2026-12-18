import React, { useState } from "react";
import { Button, Inline, Pressable, Stack, Text, TextArea, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import { Panel, safeText, useApiList } from "../shared/ui";
import StatusBadge from "../shared/StatusBadge";
import { normaliseError } from "../shared/text";

const AUTO = "/modules/ai-manager-automation";

function tryParse(json) {
  try {
    JSON.parse(json);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

/**
 * AutomationRuleEditor lets an operator inspect and edit an
 * automation rule's JSON definition with client-side validation
 * before saving. Only syntactically valid JSON is submitted; the
 * backend schema remains the authority on accepted action types.
 */
export default function AutomationRuleEditor() {
  const rules = useApiList(`${AUTO}/automation-rules`, { pageSize: 100 });
  const [selectedId, setSelectedId] = useState("");
  const [definition, setDefinition] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const rule = rules.items.find((r) => r.id === selectedId) || null;
  const validation = definition.trim() ? tryParse(definition) : { ok: true };

  function selectRule(id) {
    const next = rules.items.find((r) => r.id === id) || null;
    setSelectedId(id);
    setDefinition(next?.definition || "");
    setDirty(false);
    setMessage("");
  }

  async function save() {
    if (!rule || busy) return;
    if (!validation.ok) {
      setMessage(`Invalid JSON: ${validation.error}`);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await apiRequest(`${AUTO}/automation-rules/${encodeURIComponent(rule.id)}`, {
        method: "PATCH",
        body: { definition: definition.trim() || undefined },
      });
      setDirty(false);
      setMessage("Rule definition saved.");
      rules.reload();
    } catch (err) {
      setMessage(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Automation rules" subtitle="Inspect and edit rule definitions; changes need approval to take effect.">
      <Stack space="space.200">
        <Stack space="space.100">
          {rules.items.slice(0, 10).map((r) => (
            <Pressable key={r.id} onClick={() => selectRule(r.id)}>
              <Inline space="space.100" alignBlock="center">
                <Text size="small" weight={selectedId === r.id ? "semibold" : "regular"}>
                  {safeText(r.title, 100)}
                </Text>
                <Text size="small" color="color.text.subtle">
                  {safeText(r.triggerEvent || "", 60)}
                </Text>
                {r.status ? <StatusBadge status={r.status} /> : null}
              </Inline>
            </Pressable>
          ))}
          {rules.items.length === 0 ? (
            <Text size="small" color="color.text.subtle">
              No automation rules yet — create one from the queue below.
            </Text>
          ) : null}
        </Stack>
        {rule ? (
          <Stack space="space.150">
            <Text size="small" weight="semibold">
              {safeText(rule.title, 200)}
            </Text>
            <Text size="small" color="color.text.subtle">
              Trigger: {safeText(rule.triggerEvent, 200)}
            </Text>
            <TextArea
              label="Definition (JSON)"
              value={definition}
              onChange={(e) => {
                setDefinition(e.target.value);
                setDirty(true);
              }}
              placeholder='{"conditions":{},"action":{"type":"send_notification","params":{}}}'
            />
            {!validation.ok ? (
              <Text size="small" color="color.text.danger">
                Invalid JSON: {validation.error}
              </Text>
            ) : null}
            {message ? (
              <Text size="small" color={message.includes("Invalid") ? "color.text.danger" : "color.text.subtle"}>
                {message}
              </Text>
            ) : null}
            <Inline>
              <Button
                appearance="primary"
                isDisabled={busy || !dirty || !validation.ok}
                onClick={save}
              >
                {busy ? "Saving…" : "Save definition"}
              </Button>
            </Inline>
          </Stack>
        ) : null}
      </Stack>
    </Panel>
  );
}
