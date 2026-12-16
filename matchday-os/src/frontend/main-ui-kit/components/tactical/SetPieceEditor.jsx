import React, { useState } from "react";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const SET_PIECES_PATH =
  "/modules/tactical-strategy-decision-management/set-pieces";

/**
 * SetPieceEditor manages the club's set-piece library (name, type,
 * diagram reference). Set pieces are club-level resources attached
 * to game plans by reference in the tactical workspace.
 */
export default function SetPieceEditor() {
  const setPieces = useApiList(SET_PIECES_PATH, { pageSize: 200 });
  const [name, setName] = useState("");
  const [setPieceType, setSetPieceType] = useState("");
  const [diagramRef, setDiagramRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    setBusy(true);
    setError("");
    try {
      await apiRequest(SET_PIECES_PATH, {
        method: "POST",
        body: {
          name: name.trim(),
          ...(setPieceType.trim()
            ? { setPieceType: setPieceType.trim() }
            : {}),
          ...(diagramRef.trim() ? { diagramRef: diagramRef.trim() } : {}),
        },
      });
      setName("");
      setSetPieceType("");
      setDiagramRef("");
      await setPieces.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Set pieces"
      subtitle="Club set-piece routines referenced by game plans."
    >
      <LoadingOrError loading={setPieces.loading} error={setPieces.error} />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      <Box xcss={softPanelStyles}>
        <Stack space="space.150">
          <Inline shouldWrap space="space.200" alignBlock="end">
            <Box style={{ minWidth: 180 }}>
              <Field label="Name">
                <Textfield
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
            </Box>
            <Box style={{ minWidth: 160 }}>
              <Field label="Type">
                <Textfield
                  value={setPieceType}
                  placeholder="corner, free-kick…"
                  onChange={(e) => setSetPieceType(e.target.value)}
                />
              </Field>
            </Box>
            <Box style={{ minWidth: 180 }}>
              <Field label="Diagram reference">
                <Textfield
                  value={diagramRef}
                  onChange={(e) => setDiagramRef(e.target.value)}
                />
              </Field>
            </Box>
            <Button
              appearance="primary"
              isDisabled={busy || !name.trim()}
              onClick={() => void create()}
            >
              {busy ? "Saving…" : "Add set piece"}
            </Button>
          </Inline>
        </Stack>
      </Box>

      {setPieces.items.length === 0 && !setPieces.loading ? (
        <Text color="color.text.subtle" size="small">
          No set pieces defined yet.
        </Text>
      ) : (
        <Stack space="space.100">
          {setPieces.items.map((sp) => (
            <Box key={sp.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Text size="small" weight="semibold">
                  {safeText(sp.name, 60)}
                </Text>
                <Inline space="space.150" alignBlock="center">
                  <StatusBadge status={sp.status} />
                  <Text size="small" color="color.text.subtle">
                    {safeText(sp.setPieceType, 40)}
                  </Text>
                </Inline>
              </Inline>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
