import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Inline,
  SectionMessage,
  Select,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  formatDate,
  normaliseError,
  optionValue,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";

const BASE = "/modules/recruitment-scouting-talent-identification";
const OBSERVATIONS_PATH = `${BASE}/observations`;

const ASSESSMENT_OPTIONS = [
  { label: "Positive", value: "positive" },
  { label: "Neutral", value: "neutral" },
  { label: "Negative", value: "negative" },
];

const EVENT_SUGGESTIONS = [
  "chance_created",
  "chance_missed",
  "possession_loss",
  "tackle",
  "interception",
  "cross",
  "shot",
  "save",
  "aerial_duel",
  "set_piece",
];

/** "mm:ss" or seconds -> milliseconds, or null when unparseable. */
export function parseTimecode(input) {
  const raw = String(input || "").trim();
  if (!raw) return null;
  if (/^\d+(\.\d+)?$/.test(raw)) return Math.round(Number(raw) * 1000);
  const m = raw.match(/^(?:(\d+):)?(\d{1,2})(?:\.(\d{1,3}))?$/);
  if (!m) return null;
  const minutes = Number(m[1] ?? 0);
  const seconds = Number(m[2]);
  const millis = Number((m[3] ?? "").padEnd(3, "0").slice(0, 3) || 0);
  if (seconds > 59) return null;
  return minutes * 60_000 + seconds * 1000 + millis;
}

/** milliseconds -> "m:ss.d" display. */
export function formatTimecode(ms) {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return "";
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const tenths = Math.floor((total % 1000) / 100);
  return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

/**
 * VideoObservationTimeline lists timestamped scouting observations
 * in chronological order and lets scouts record new ones against a
 * video. Observations always carry the verified author's identity
 * server-side; the UI never sends an author id.
 */
export default function VideoObservationTimeline({
  videoId,
  targetId,
  reportId,
  roles = [],
  canCreate = true,
}) {
  const query = new URLSearchParams();
  if (videoId) query.set("videoId", videoId);
  if (targetId) query.set("targetId", targetId);
  const observations = useApiList(
    `${OBSERVATIONS_PATH}?${query.toString()}`,
    { pageSize: 200 },
  );

  const [timecode, setTimecode] = useState("");
  const [eventType, setEventType] = useState("");
  const [assessment, setAssessment] = useState("neutral");
  const [matchPeriod, setMatchPeriod] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const items = useMemo(
    () =>
      [...observations.items].sort(
        (a, b) => (a.timestampMs ?? 0) - (b.timestampMs ?? 0),
      ),
    [observations.items],
  );

  async function addObservation() {
    const timestampMs = parseTimecode(timecode);
    if (timestampMs === null || !eventType.trim()) {
      setError("Enter a valid timecode (e.g. 12:34) and an event type.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(OBSERVATIONS_PATH, {
        method: "POST",
        body: {
          videoId,
          targetId: targetId || undefined,
          reportId: reportId || undefined,
          timestampMs,
          matchPeriod: matchPeriod.trim() || undefined,
          eventType: eventType.trim(),
          assessment,
          notes: notes.trim() || undefined,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        },
      });
      setTimecode("");
      setEventType("");
      setMatchPeriod("");
      setNotes("");
      setTags("");
      await observations.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack space="space.150">
      <LoadingOrError loading={observations.loading} error={observations.error} />
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      {items.length === 0 && !observations.loading ? (
        <Text size="small" color="color.text.subtle">
          No observations recorded yet.
        </Text>
      ) : (
        <Stack space="space.050">
          {items.map((o) => (
            <Box key={o.id} xcss={softPanelStyles}>
              <Stack space="space.050">
                <Inline space="space.100" alignBlock="center" shouldWrap>
                  <Text size="small" weight="semibold">
                    {formatTimecode(o.timestampMs)}
                  </Text>
                  <Text size="small">{safeText(o.eventType, 60)}</Text>
                  <StatusBadge status={o.assessment || "neutral"} />
                  {o.matchPeriod ? (
                    <Text size="small" color="color.text.subtle">
                      {safeText(o.matchPeriod, 20)}
                    </Text>
                  ) : null}
                </Inline>
                {o.notes ? (
                  <Text size="small">{safeText(o.notes, 400)}</Text>
                ) : null}
                {o.tags?.length ? (
                  <Text size="small" color="color.text.subtle">
                    {o.tags.map((t) => `#${t}`).join(" ")}
                  </Text>
                ) : null}
                <Text size="small" color="color.text.subtle">
                  {o.authorName ? `${safeText(o.authorName, 40)} · ` : ""}
                  {o.createdAt ? formatDate(o.createdAt) : ""}
                </Text>
              </Stack>
            </Box>
          ))}
        </Stack>
      )}

      {canCreate ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.100">
            <Text size="small" weight="semibold">Record observation</Text>
            <Inline shouldWrap space="space.100" alignBlock="end">
              <Box xcss={{ minWidth: "110px" }}>
                <Field label="Timecode">
                  <Textfield
                    value={timecode}
                    placeholder="12:34"
                    onChange={(e) => setTimecode(e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "160px" }}>
                <Field label="Event type">
                  <Select
                    options={EVENT_SUGGESTIONS.map((v) => ({
                      label: v.replace(/_/g, " "),
                      value: v,
                    }))}
                    value={optionValue(
                      EVENT_SUGGESTIONS.map((v) => ({
                        label: v.replace(/_/g, " "),
                        value: v,
                      })),
                      eventType,
                    )}
                    onChange={(o) => setEventType(o?.value ?? "")}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "110px" }}>
                <Field label="Assessment">
                  <Select
                    options={ASSESSMENT_OPTIONS}
                    value={optionValue(ASSESSMENT_OPTIONS, assessment)}
                    onChange={(o) => setAssessment(o?.value ?? "neutral")}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "110px" }}>
                <Field label="Period">
                  <Textfield
                    value={matchPeriod}
                    placeholder="2H"
                    onChange={(e) => setMatchPeriod(e.target.value)}
                  />
                </Field>
              </Box>
            </Inline>
            <Field label="Notes">
              <Textfield
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <Field label="Tags (comma separated)">
              <Textfield value={tags} onChange={(e) => setTags(e.target.value)} />
            </Field>
            <Inline>
              <Button
                appearance="primary"
                isDisabled={busy}
                onClick={() => void addObservation()}
              >
                {busy ? "Saving…" : "Add observation"}
              </Button>
            </Inline>
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}
