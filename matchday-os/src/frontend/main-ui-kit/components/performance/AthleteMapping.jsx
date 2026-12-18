import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import {Field, LoadingOrError, Panel, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";

const MAPPINGS_PATH =
  "/modules/player-performance-sports-science/gps-imports/athlete-mappings";
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

/**
 * AthleteMapping maintains the externalAthleteId -> club player
 * lookup used by GPS imports. Corrections made here apply to all
 * future imports automatically.
 */
export default function AthleteMapping() {
  const mappings = useApiList(MAPPINGS_PATH, { pageSize: 500 });
  const players = useApiList(PLAYERS_PATH, { pageSize: 200 });
  const [externalId, setExternalId] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const playerNameById = useMemo(() => {
    const map = new Map();
    for (const p of players.items) map.set(p.id, p.fullName);
    return map;
  }, [players.items]);

  const playerOptions = useMemo(
    () =>
      players.items.map((p) => ({
        label: safeText(p.fullName, 60),
        value: p.id,
      })),
    [players.items],
  );

  async function save() {
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await apiRequest(MAPPINGS_PATH, {
        method: "POST",
        body: {
          externalAthleteId: externalId.trim(),
          playerId,
        },
      });
      setExternalId("");
      setPlayerId("");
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
      subtitle="Link external GPS athlete ids to club players so imports resolve automatically."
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
            <Box xcss={{ minWidth: "220px" }}>
              <Field label="Club player">
                <Select
                  options={[
                    { label: "Select a player…", value: "" },
                    ...playerOptions,
                  ]}
                  value={optionValue([
                    { label: "Select a player…", value: "" },
                    ...playerOptions,
                  ], playerId)}
                  onChange={(e) => setPlayerId((e?.value ?? ""))}
                />
              </Field>
            </Box>
            <Button
              appearance="primary"
              isDisabled={busy || !externalId.trim() || !playerId}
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
          {mappings.items.map((m) => (
            <Box key={m.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small" weight="semibold">
                  {safeText(m.externalAthleteId, 60)}
                </Text>
                <Text size="small" color="color.text.subtle">
                  → {safeText(playerNameById.get(m.playerId) || m.playerId, 60)}
                </Text>
              </Inline>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
