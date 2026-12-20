import React, { useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  Link,
  SectionMessage,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import PermissionGate from "../shared/PermissionGate";
import {
  Field,
  LoadingOrError,
  formatDate,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";
import VideoObservationTimeline, { formatTimecode, parseTimecode } from "./VideoObservationTimeline";

const BASE = "/modules/recruitment-scouting-talent-identification";
const VIDEOS_PATH = `${BASE}/videos`;
const VIDEOS_RESOURCE_KEY = `${BASE}/videos`;

/**
 * VideoAssetDetail shows one scouting video asset: metadata, the
 * authorised external link, named clip ranges and the timestamped
 * observation timeline. External providers decide whether deep
 * links into a timecode are supported; the UI only builds them
 * when the provider documents a fragment format.
 */
export default function VideoAssetDetail({ video, targetName, roles = [] }) {
  const clips = useApiList(
    `${VIDEOS_PATH}/clips?videoId=${encodeURIComponent(video.id)}`,
    { pageSize: 100 },
  );

  const [clipForm, setClipForm] = useState(false);
  const [clipTitle, setClipTitle] = useState("");
  const [clipStart, setClipStart] = useState("");
  const [clipEnd, setClipEnd] = useState("");
  const [clipCategory, setClipCategory] = useState("");
  const [clipDescription, setClipDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const meta = [
    video.opponent ? `vs ${safeText(video.opponent, 40)}` : "",
    safeText(video.competition, 60),
    video.matchDate ? formatDate(video.matchDate) : "",
    video.durationMs ? `${Math.round(video.durationMs / 60000)} min` : "",
    video.provider ? safeText(video.provider, 40) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  async function createClip() {
    const startMs = parseTimecode(clipStart);
    const endMs = parseTimecode(clipEnd);
    if (startMs === null || endMs === null || !clipTitle.trim()) {
      setError("Enter a clip title and valid start/end timecodes.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiRequest(`${VIDEOS_PATH}/clips`, {
        method: "POST",
        body: {
          videoId: video.id,
          targetId: video.targetId || undefined,
          startMs,
          endMs,
          title: clipTitle.trim(),
          eventCategory: clipCategory.trim() || undefined,
          description: clipDescription.trim() || undefined,
        },
      });
      setClipForm(false);
      setClipTitle("");
      setClipStart("");
      setClipEnd("");
      setClipCategory("");
      setClipDescription("");
      await clips.reload();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack space="space.200">
      <Box xcss={softPanelStyles}>
        <Stack space="space.100">
          <Inline spread="space-between" alignBlock="center" shouldWrap>
            <Stack space="space.050">
              <Heading as="h4">{safeText(video.title, 120)}</Heading>
              {meta ? (
                <Text size="small" color="color.text.subtle">{meta}</Text>
              ) : null}
              {targetName ? (
                <Text size="small" color="color.text.subtle">
                  Player: {safeText(targetName, 80)}
                </Text>
              ) : null}
            </Stack>
            <Link href={video.externalUrl} openNewTab>
              Open video
            </Link>
          </Inline>
          <Text size="small" color="color.text.subtle">
            External video link - playback happens on the provider. SCOUT
            DESK stores metadata and timecoded observations only.
          </Text>
        </Stack>
      </Box>

      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}

      <Box xcss={softPanelStyles}>
        <Stack space="space.100">
          <Inline spread="space-between" alignBlock="center">
            <Text size="small" weight="semibold">Clips</Text>
            {/* Clip creation requires the same manage permission as the
                video library; the backend enforces it, this only hides
                the control from roles that would receive a 403. */}
            <PermissionGate
              resourceKey={VIDEOS_RESOURCE_KEY}
              action="manage"
              roles={roles}
              fallback={null}
            >
              <Button
                appearance="subtle"
                onClick={() => setClipForm((v) => !v)}
              >
                {clipForm ? "Cancel" : "New clip"}
              </Button>
            </PermissionGate>
          </Inline>
          <LoadingOrError loading={clips.loading} error={clips.error} />
          {clips.items.length === 0 && !clips.loading ? (
            <Text size="small" color="color.text.subtle">
              No clips saved for this video.
            </Text>
          ) : (
            <Stack space="space.050">
              {clips.items.map((c) => (
                <Box key={c.id} xcss={softPanelStyles}>
                  <Inline spread="space-between" alignBlock="center" shouldWrap>
                    <Text size="small" weight="semibold">
                      {safeText(c.title, 80)}
                    </Text>
                    <Text size="small" color="color.text.subtle">
                      {formatTimecode(c.startMs)} – {formatTimecode(c.endMs)}
                      {c.eventCategory ? ` · ${safeText(c.eventCategory, 40)}` : ""}
                    </Text>
                  </Inline>
                  {c.description ? (
                    <Text size="small">{safeText(c.description, 300)}</Text>
                  ) : null}
                </Box>
              ))}
            </Stack>
          )}

          {clipForm ? (
            <PermissionGate
              resourceKey={VIDEOS_RESOURCE_KEY}
              action="manage"
              roles={roles}
              fallback={null}
            >
            <Stack space="space.100">
              <Inline shouldWrap space="space.100">
                <Box xcss={{ minWidth: "200px", flexGrow: 1 }}>
                  <Field label="Clip title">
                    <Textfield
                      value={clipTitle}
                      onChange={(e) => setClipTitle(e.target.value)}
                    />
                  </Field>
                </Box>
                <Box xcss={{ minWidth: "100px" }}>
                  <Field label="Start">
                    <Textfield
                      value={clipStart}
                      placeholder="12:00"
                      onChange={(e) => setClipStart(e.target.value)}
                    />
                  </Field>
                </Box>
                <Box xcss={{ minWidth: "100px" }}>
                  <Field label="End">
                    <Textfield
                      value={clipEnd}
                      placeholder="12:45"
                      onChange={(e) => setClipEnd(e.target.value)}
                    />
                  </Field>
                </Box>
                <Box xcss={{ minWidth: "140px" }}>
                  <Field label="Category">
                    <Textfield
                      value={clipCategory}
                      onChange={(e) => setClipCategory(e.target.value)}
                    />
                  </Field>
                </Box>
              </Inline>
              <Field label="Description">
                <Textfield
                  value={clipDescription}
                  onChange={(e) => setClipDescription(e.target.value)}
                />
              </Field>
              <Inline>
                <Button
                  appearance="primary"
                  isDisabled={busy}
                  onClick={() => void createClip()}
                >
                  {busy ? "Saving…" : "Save clip"}
                </Button>
              </Inline>
            </Stack>
            </PermissionGate>
          ) : null}
        </Stack>
      </Box>

      <Box xcss={softPanelStyles}>
        <Stack space="space.100">
          <Text size="small" weight="semibold">Observations</Text>
          <VideoObservationTimeline
            videoId={video.id}
            targetId={video.targetId}
            roles={roles}
          />
        </Stack>
      </Box>
    </Stack>
  );
}
