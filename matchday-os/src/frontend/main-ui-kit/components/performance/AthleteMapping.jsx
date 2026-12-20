import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import {Field, LoadingOrError, Panel, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const MAPPINGS_PATH =
  "/modules/player-performance-sports-science/gps-imports/athlete-mappings";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";
const TARGETS_PATH =
  "/modules/recruitment-scouting-talent-identification/targets";

/**
 * AthleteMapping maintains the externalAthleteId -> subject lookup
 * used by GPS imports. A subject is either a squad player or a
 * recruitment target (exactly one, enforced by the backend).
 * Corrections made here apply to all future imports automatically.
 */
export default function AthleteMapping() {
  const mappings = useApiList(MAPPINGS_PATH, { pageSize: 500 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  // Optional: roles without recruit-targets read get an empty list
  // and only squad-player mapping stays available.
  const targets = useApiList(TARGETS_PATH, { pageSize: 200 });
  const [externalId, setExternalId] = useState("");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const subjectOptions = useMemo(
    () => [
      { label: "Select a player or recruit…", value: "" },
      ...players.items.map((p) => ({
        label: safeText(p.fullName, 60),
        value: `player:${p.id}`,
      })),
      ...targets.items.map((t) => ({
        label: `Recruit: ${safeText(t.title || t.name || t.id, 50)}`,
        value: `target:${t.id}`,
      })),
    ],
    [players.items, targets.items],
  );

  const subjectNameByKey = useMemo(() => {
    const map = new Map();
    for (const p of players.items) map.set(`player:${p.id}`, p.fullName);
    for (const t of targets.items) {
      map.set(`target:${t.id}`, `Recruit: ${safeText(t.title || t.name || t.id, 50)}`);
    }
    return map;
  }, [players.items, targets.items]);

  async function save() {
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const [kind, id] = String(subject).split(":");
      await apiRequest(MAPPINGS_PATH, {
        method: "POST",
        body:
          kind === "target"
            ? { externalAthleteId: externalId.trim(), targetId: id }
            : { externalAthleteId: externalId.trim(), playerId: id },
      });
      setExternalId("");
      setSubject("");
      setSaved(true);
      await mappings.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Athlete mapping"
      subtitle="Link external GPS athlete ids to a squad player or a recruitment target so imports resolve automatically."
    >
      <LoadingOrError
        loading={mappings.loading || players.loading}
        error={mappings.error || players.error}
      />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      {saved ? (
        <SectionMessage appearance="success">Mapping saved.</SectionMessage>
      ) : null}

      <Box xcss={softPanelStyles}>
        <Stack space="space.150">
          <Inline shouldWrap space="space.200" alignBlock="end">
            <Box xcss={{ minWidth: "200px" }}>
              <Field label="External athlete id">
                <Textfield
                  value={externalId}
                  onChange={(e) => setExternalId(e.target.value)}
                />
              </Field>
            </Box>
            <Box xcss={{ minWidth: "260px" }}>
              <Field label="Club player or recruit target">
                <Select
                  options={subjectOptions}
                  value={optionValue(subjectOptions, subject)}
                  onChange={(e) => setSubject(e?.value ?? "")}
                />
              </Field>
            </Box>
            <Button
              appearance="primary"
              isDisabled={busy || !externalId.trim() || !subject}
              onClick={() => void save()}
            >
              {busy ? "Saving…" : "Save mapping"}
            </Button>
          </Inline>
        </Stack>
      </Box>

      {mappings.items.length === 0 && !mappings.loading ? (
        <Text color="color.text.subtle" size="small">
          No athlete mappings yet. Mappings are created automatically when
          you correct unmapped athletes during a GPS import.
        </Text>
      ) : (
        <Stack space="space.100">
          {mappings.items.map((m) => {
            const key = m.targetId ? `target:${m.targetId}` : `player:${m.playerId}`;
            return (
              <Box key={m.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Text size="small" weight="semibold">
                    {safeText(m.externalAthleteId, 60)}
                  </Text>
                  <Text size="small" color="color.text.subtle">
                    → {safeText(subjectNameByKey.get(key) || key, 60)}
                  </Text>
                </Inline>
              </Box>
            );
          })}
        </Stack>
      )}
    </Panel>
  );
}
