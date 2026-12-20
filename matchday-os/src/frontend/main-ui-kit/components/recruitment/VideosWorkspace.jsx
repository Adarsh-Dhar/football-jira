import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Inline,
  Link,
  SectionMessage,
  Select,
  Stack,
  Text,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import PermissionGate from "../shared/PermissionGate";
import StatusBadge from "../shared/StatusBadge";
import {
  Field,
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  optionValue,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";
import VideoAssetDetail from "./VideoAssetDetail";
import { targetName } from "./player-utils";

const BASE = "/modules/recruitment-scouting-talent-identification";
const VIDEOS_PATH = `${BASE}/videos`;
const TARGETS_PATH = `${BASE}/targets`;
const VIDEOS_RESOURCE_KEY = `${BASE}/videos`;

const EMPTY_FORM = {
  title: "",
  externalUrl: "",
  provider: "",
  providerFileId: "",
  targetId: "",
  fixtureRef: "",
  opponent: "",
  competition: "",
  matchDate: "",
  durationMinutes: "",
};

/**
 * VideosWorkspace is the SCOUT DESK video library: authorised
 * external video links with match metadata, associated players and
 * assignments. SCOUT DESK does not host or transcode video - it
 * stores links and timecoded scouting evidence around them.
 */
export default function VideosWorkspace({ roles = [], focusTargetId }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const videos = useApiList(VIDEOS_PATH, { pageSize: 200 });
  const targets = useApiList(TARGETS_PATH, { pageSize: 200 });

  const targetNameById = useMemo(() => {
    const map = new Map();
    for (const t of targets.items) map.set(t.id, targetName(t) || t.title);
    return map;
  }, [targets.items]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return videos.items;
    return videos.items.filter((v) =>
      [v.title, v.opponent, v.competition, v.fixtureRef]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q)),
    );
  }, [videos.items, search]);

  const targetOptions = useMemo(
    () => [
      { label: "No player linked", value: "" },
      ...targets.items.map((t) => ({
        label: safeText(targetName(t) || t.title, 60),
        value: t.id,
      })),
    ],
    [targets.items],
  );

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function createVideo() {
    setBusy(true);
    setError("");
    try {
      const body = {
        title: form.title.trim(),
        externalUrl: form.externalUrl.trim(),
        provider: form.provider.trim() || undefined,
        providerFileId: form.providerFileId.trim() || undefined,
        targetId: form.targetId || undefined,
        fixtureRef: form.fixtureRef.trim() || undefined,
        opponent: form.opponent.trim() || undefined,
        competition: form.competition.trim() || undefined,
        matchDate: form.matchDate || undefined,
        durationMs:
          form.durationMinutes && Number(form.durationMinutes) > 0
            ? Math.round(Number(form.durationMinutes) * 60000)
            : undefined,
      };
      const res = await apiRequest(VIDEOS_PATH, {
        method: "POST",
        body,
      });
      const created = res?.data ?? res;
      setAdding(false);
      setForm(EMPTY_FORM);
      await videos.reload();
      if (created?.id) setSelected(created);
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  if (selected) {
    return (
      <Stack space="space.200">
        <Inline>
          <Button appearance="subtle" onClick={() => setSelected(null)}>
            ← Back to video library
          </Button>
        </Inline>
        <VideoAssetDetail
          video={selected}
          targetName={
            selected.targetId ? targetNameById.get(selected.targetId) : ""
          }
          roles={roles}
        />
      </Stack>
    );
  }

  return (
    <Panel
      title="Video library"
      subtitle="Authorised external video links for scouting review, with timestamped observations and clips. Videos are never hosted or downloaded by SCOUT DESK."
      action={
        <PermissionGate
          resourceKey={VIDEOS_RESOURCE_KEY}
          action="manage"
          roles={roles}
          fallback={<Text size="small" color="color.text.subtle">View only</Text>}
        >
          <Button
            appearance="primary"
            isDisabled={adding}
            onClick={() => setAdding(true)}
          >
            Add video link
          </Button>
        </PermissionGate>
      }
    >
      {adding ? (
        <Box xcss={softPanelStyles}>
          <Stack space="space.150">
            <Text size="small" weight="semibold">Add video link</Text>
            {error ? (
              <SectionMessage appearance="error">{error}</SectionMessage>
            ) : null}
            <Inline shouldWrap space="space.100">
              <Box xcss={{ minWidth: "220px", flexGrow: 1 }}>
                <Field label="Title">
                  <Textfield
                    value={form.title}
                    onChange={(e) => setField("title", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "260px", flexGrow: 2 }}>
                <Field label="Video URL (HTTPS only)">
                  <Textfield
                    value={form.externalUrl}
                    placeholder="https://drive.google.com/…"
                    onChange={(e) => setField("externalUrl", e.target.value)}
                  />
                </Field>
              </Box>
            </Inline>
            <Inline shouldWrap space="space.100">
              <Box xcss={{ minWidth: "140px" }}>
                <Field label="Provider">
                  <Textfield
                    value={form.provider}
                    placeholder="e.g. google-drive"
                    onChange={(e) => setField("provider", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "160px" }}>
                <Field label="Provider file id">
                  <Textfield
                    value={form.providerFileId}
                    onChange={(e) => setField("providerFileId", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "200px" }}>
                <Field label="Player">
                  <Select
                    options={targetOptions}
                    value={optionValue(targetOptions, form.targetId)}
                    onChange={(o) => setField("targetId", o?.value ?? "")}
                  />
                </Field>
              </Box>
            </Inline>
            <Inline shouldWrap space="space.100">
              <Box xcss={{ minWidth: "140px" }}>
                <Field label="Opponent">
                  <Textfield
                    value={form.opponent}
                    onChange={(e) => setField("opponent", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "160px" }}>
                <Field label="Competition">
                  <Textfield
                    value={form.competition}
                    onChange={(e) => setField("competition", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "140px" }}>
                <Field label="Match date">
                  <Textfield
                    value={form.matchDate}
                    placeholder="YYYY-MM-DD"
                    onChange={(e) => setField("matchDate", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "120px" }}>
                <Field label="Duration (min)">
                  <Textfield
                    value={form.durationMinutes}
                    onChange={(e) => setField("durationMinutes", e.target.value)}
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "140px" }}>
                <Field label="Fixture ref">
                  <Textfield
                    value={form.fixtureRef}
                    onChange={(e) => setField("fixtureRef", e.target.value)}
                  />
                </Field>
              </Box>
            </Inline>
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={
                  busy || !form.title.trim() || !form.externalUrl.trim()
                }
                onClick={() => void createVideo()}
              >
                {busy ? "Saving…" : "Save video"}
              </Button>
              <Button
                appearance="subtle"
                isDisabled={busy}
                onClick={() => {
                  setAdding(false);
                  setForm(EMPTY_FORM);
                  setError("");
                }}
              >
                Cancel
              </Button>
            </Inline>
          </Stack>
        </Box>
      ) : null}

      <LoadingOrError loading={videos.loading} error={videos.error} />
      <Box xcss={{ maxWidth: "280px" }}>
        <Field label="Search">
          <Textfield
            value={search}
            placeholder="Title, opponent, competition…"
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>
      </Box>

      {visible.length === 0 && !videos.loading ? (
        <Text size="small" color="color.text.subtle">
          No videos yet. Add an authorised external link to start building
          the scouting video library.
        </Text>
      ) : (
        <Stack space="space.100">
          {visible.map((v) => (
            <Box key={v.id} xcss={softPanelStyles}>
              <Stack space="space.050">
                <Inline spread="space-between" alignBlock="center" shouldWrap>
                  <Button appearance="subtle" onClick={() => setSelected(v)}>
                    {safeText(v.title, 80)}
                  </Button>
                  <StatusBadge status={v.videoSource || "external_link"} />
                </Inline>
                <Text size="small" color="color.text.subtle">
                  {[
                    v.targetId ? targetNameById.get(v.targetId) : "",
                    v.opponent ? `vs ${safeText(v.opponent, 40)}` : "",
                    safeText(v.competition, 50),
                    v.matchDate ? formatDate(v.matchDate) : "",
                  ]
                    .filter(Boolean)
                    .join(" · ") || "No details"}
                </Text>
                <Inline space="space.100">
                  <Link href={v.externalUrl} openNewTab>
                    Open video
                  </Link>
                </Inline>
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}
