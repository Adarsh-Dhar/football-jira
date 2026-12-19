import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Checkbox, Inline, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import { canPerform } from "../../workflows/permissions";
import StatusBadge from "../shared/StatusBadge";
import FormRenderer from "../shared/FormRenderer";
import {
  LoadingOrError,
  Panel,
  formatDate,
  normaliseError,
  optionValue,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";
import { distinctValues } from "./player-utils";
import {
  MAX_COMPARE,
  addablePlayers,
  canCompare,
  comparisonRows,
  playerOptions,
  pruneSelection,
  recommendationLabel,
  recommendationTally,
  toggleSelection,
} from "./shortlist-utils";
import { ScoutIntelligenceButton } from "./ScoutIntelligenceAssistant";
import {
  genericShortlistIntelligencePrompt,
  positionalIntelligencePrompt,
  shortlistIntelligencePrompt,
} from "./scout-intelligence-prompts";

const BASE = "/modules/recruitment-scouting-talent-identification";
const SHORTLISTS_PATH = `${BASE}/shortlists`;
const TARGETS_PATH = `${BASE}/targets`;
const SHORTLISTS_RESOURCE_KEY = `${BASE}/shortlists`;

/**
 * ShortlistsWorkspace is the SCOUT DESK Shortlists screen: shortlists
 * filtered by position/status, their member players, add/remove, and
 * a multi-player comparison built from SUBMITTED scouting reports
 * (conflicting scout opinions are shown side by side). The backend
 * decides which reports a caller may see and enforces
 * ShortlistsManage on every write; read-only roles (the recruitment
 * director) get the comparison view without management controls.
 */
export default function ShortlistsWorkspace({ roles = [] }) {
  const canManage = canPerform(SHORTLISTS_RESOURCE_KEY, "manage", roles);
  const [position, setPosition] = useState("");
  const [status, setStatus] = useState("");
  const query = [
    position ? `position=${encodeURIComponent(position)}` : "",
    status ? `status=${encodeURIComponent(status)}` : "",
  ].filter(Boolean).join("&");
  const shortlists = useApiList(query ? `${SHORTLISTS_PATH}?${query}` : SHORTLISTS_PATH, { pageSize: 200 });
  // Unfiltered list only feeds the position dropdown.
  const everyShortlist = useApiList(SHORTLISTS_PATH, { pageSize: 200 });
  const positionOptions = useMemo(
    () => [{ label: "All positions", value: "" }, ...distinctValues(everyShortlist.items, "position").map((p) => ({ label: p, value: p }))],
    [everyShortlist.items],
  );
  const statusOptions = [
    { label: "Any status", value: "" },
    { label: "Open", value: "open" },
    { label: "Closed", value: "closed" },
  ];

  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const selected = shortlists.items.find((s) => s.id === selectedId) || null;

  return (
    <Stack space="space.200">
      <Panel
        title="Shortlists"
        subtitle="Recruitment targets grouped by role. Add players, then compare them using their submitted scouting reports."
        action={
          <Inline space="space.100" alignBlock="center">
            {canManage ? (
              <Button appearance="primary" isDisabled={creating} onClick={() => setCreating(true)}>
                New shortlist
              </Button>
            ) : null}
            <ScoutIntelligenceButton
              prompt={genericShortlistIntelligencePrompt()}
              label="Ask Rovo"
            />
          </Inline>
        }
      >
        {creating ? (
          <FormRenderer
            formId="shortlist-create"
            onClose={() => setCreating(false)}
            onCreated={() => {
              setCreating(false);
              shortlists.reload();
              everyShortlist.reload();
            }}
          />
        ) : null}
        <Inline space="space.100" alignBlock="end" shouldWrap>
          <Box xcss={{ minWidth: "180px" }}>
            <Select
              id="shortlist-position-filter"
              options={positionOptions}
              value={optionValue(positionOptions, position) || positionOptions[0]}
              onChange={(o) => setPosition(o?.value || "")}
            />
          </Box>
          <Box xcss={{ minWidth: "160px" }}>
            <Select
              id="shortlist-status-filter"
              options={statusOptions}
              value={optionValue(statusOptions, status) || statusOptions[0]}
              onChange={(o) => setStatus(o?.value || "")}
            />
          </Box>
          {position || status ? (
            <Button appearance="subtle" onClick={() => { setPosition(""); setStatus(""); }}>
              Clear filters
            </Button>
          ) : null}
        </Inline>
        <LoadingOrError loading={shortlists.loading} error={shortlists.error} />
        {shortlists.items.length === 0 && !shortlists.loading ? (
          <Text size="small" color="color.text.subtle">
            {position || status
              ? "No shortlists match these filters."
              : canManage
                ? "No shortlists yet. Create one to start collecting targets."
                : "No shortlists yet."}
          </Text>
        ) : (
          <Stack space="space.100">
            {shortlists.items.map((s) => (
              <Box key={s.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center" shouldWrap>
                  <Stack space="space.025">
                    <Text size="small" weight="semibold">{safeText(s.title, 80)}</Text>
                    <Text size="small" color="color.text.subtle">
                      {[s.position ? `Position: ${safeText(s.position, 40)}` : "", s.createdAt ? `Created ${formatDate(s.createdAt)}` : ""].filter(Boolean).join(" · ")}
                    </Text>
                    {s.requirements ? (
                      <Text size="small" color="color.text.subtle">{safeText(s.requirements, 160)}</Text>
                    ) : null}
                  </Stack>
                  <Inline space="space.100" alignBlock="center">
                    <StatusBadge status={s.status} />
                    <Button appearance={selectedId === s.id ? "primary" : "subtle"} onClick={() => setSelectedId(selectedId === s.id ? "" : s.id)}>
                      {selectedId === s.id ? "Close" : "Open"}
                    </Button>
                  </Inline>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      {selected ? <ShortlistDetail key={selected.id} shortlist={selected} canManage={canManage} onChanged={() => shortlists.reload()} /> : null}
    </Stack>
  );
}

function ShortlistDetail({ shortlist, canManage, onChanged }) {
  const membersPath = `${SHORTLISTS_PATH}/${encodeURIComponent(shortlist.id)}/targets`;
  const members = useApiList(membersPath, { pageSize: 200 });
  // The add-player picker only feeds the membership form, so it is
  // not requested for read-only reviewers.
  const targets = useApiList(TARGETS_PATH, { pageSize: 500, enabled: canManage });
  const isOpen = shortlist.status === "open";

  const [toAdd, setToAdd] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [picked, setPicked] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);

  const options = useMemo(() => playerOptions(addablePlayers(targets.items, members.items)), [targets.items, members.items]);

  useEffect(() => {
    setPicked((current) => pruneSelection(current, members.items));
  }, [members.items]);

  async function run(key, fn) {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  const add = () =>
    run("add", async () => {
      await apiRequest(membersPath, { method: "POST", body: { targetId: toAdd, ...(note.trim() ? { note: note.trim() } : {}) } });
      setToAdd("");
      setNote("");
      setComparison(null);
      members.reload();
      onChanged();
    });

  const remove = (member) =>
    run(`remove-${member.targetId}`, async () => {
      await apiRequest(`${membersPath}/${encodeURIComponent(member.targetId)}`, { method: "DELETE" });
      setComparison(null);
      members.reload();
      onChanged();
    });

  const compare = () => {
    setComparing(true);
    return run("compare", async () => {
      const ids = encodeURIComponent(picked.join(","));
      const payload = await apiRequest(`${SHORTLISTS_PATH}/${encodeURIComponent(shortlist.id)}/compare?targetIds=${ids}`);
      setComparison(payload?.data ?? null);
    }).finally(() => setComparing(false));
  };

  return (
    <Panel
      title={`${safeText(shortlist.title, 60)} · players`}
      subtitle={isOpen ? (canManage ? "Add or remove players, then tick two or more to compare." : "Tick two or more players to compare their submitted reports.") : "This shortlist is closed: members are read-only."}
      action={
        <Inline space="space.100" alignBlock="center">
          <ScoutIntelligenceButton
            prompt={shortlistIntelligencePrompt(shortlist, picked)}
            label="Ask Rovo"
          />
          <ScoutIntelligenceButton
            prompt={positionalIntelligencePrompt(shortlist.position)}
            label="Position gaps"
          />
        </Inline>
      }
    >
      {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
      <LoadingOrError loading={members.loading} error={members.error} />

      {isOpen && canManage ? (
        <Inline space="space.100" alignBlock="end" shouldWrap>
          <Box xcss={{ minWidth: "260px" }}>
            <Select
              id="shortlist-add-player"
              placeholder="Add a player…"
              options={options}
              value={optionValue(options, toAdd)}
              onChange={(o) => setToAdd(o?.value || "")}
            />
          </Box>
          <Box xcss={{ minWidth: "200px" }}>
            <Textfield id="shortlist-add-note" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          </Box>
          <Button appearance="primary" isDisabled={!toAdd || busy !== ""} onClick={() => void add()}>
            {busy === "add" ? "Adding…" : "Add to shortlist"}
          </Button>
        </Inline>
      ) : null}

      {members.items.length === 0 && !members.loading ? (
        <Text size="small" color="color.text.subtle">No players on this shortlist yet.</Text>
      ) : (
        <Stack space="space.100">
          {members.items.map((m) => (
            <Box key={m.id} xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center" shouldWrap>
                <Inline space="space.100" alignBlock="center">
                  <Checkbox
                    label=""
                    isChecked={picked.includes(m.targetId)}
                    isDisabled={!picked.includes(m.targetId) && picked.length >= MAX_COMPARE}
                    onChange={() => setPicked((cur) => toggleSelection(cur, m.targetId))}
                  />
                  <Stack space="space.025">
                    <Text size="small" weight="semibold">{safeText(m.name || "Player", 60)}</Text>
                    <Text size="small" color="color.text.subtle">
                      {[m.position, m.currentClub, m.nationality].filter(Boolean).map((v) => safeText(v, 40)).join(" · ")}
                      {m.note ? ` · Note: ${safeText(m.note, 80)}` : ""}
                    </Text>
                  </Stack>
                </Inline>
                <Inline space="space.100" alignBlock="center">
                  {m.stage ? <StatusBadge status={m.stage} /> : null}
                  {isOpen && canManage ? (
                    <Button appearance="subtle" isDisabled={busy !== ""} onClick={() => void remove(m)}>
                      {busy === `remove-${m.targetId}` ? "Removing…" : "Remove"}
                    </Button>
                  ) : null}
                </Inline>
              </Inline>
            </Box>
          ))}
        </Stack>
      )}

      {members.items.length >= 2 ? (
        <Inline space="space.100" alignBlock="center">
          <Button appearance="primary" isDisabled={!canCompare(picked) || comparing} onClick={() => void compare()}>
            {comparing ? "Comparing…" : `Compare selected (${picked.length})`}
          </Button>
          <Text size="small" color="color.text.subtle">Pick 2 to {MAX_COMPARE} players.</Text>
        </Inline>
      ) : null}

      {comparison ? <ComparisonView data={comparison} /> : null}
    </Panel>
  );
}

function ComparisonView({ data }) {
  const rows = comparisonRows(data);
  const players = data.players ?? [];
  return (
    <Stack space="space.150">
      <Text weight="semibold">Comparison</Text>
      {data.allScoutsIncluded === false ? (
        <SectionMessage appearance="warning">
          You can only see reports you wrote yourself, so this comparison may be incomplete.
        </SectionMessage>
      ) : null}
      <Text size="small" color="color.text.subtle">
        Ratings are averages of submitted scouting reports (report count in brackets). ▲ marks the highest average; ⚠ marks scouts who disagree by 3+ points.
      </Text>

      <Stack space="space.050">
        <Inline space="space.100">
          <Box xcss={{ width: "190px" }}><Text size="small" weight="semibold">Attribute</Text></Box>
          {players.map((p) => (
            <Box key={p.targetId} xcss={{ width: "130px" }}>
              <Text size="small" weight="semibold">{safeText(p.player?.name || "Player", 24)}</Text>
            </Box>
          ))}
        </Inline>
        {rows.map((row) => (
          <Inline key={row.key} space="space.100">
            <Box xcss={{ width: "190px" }}><Text size="small">{row.label}</Text></Box>
            {row.cells.map((c) => (
              <Box key={c.targetId} xcss={{ width: "130px" }}>
                <Text size="small" weight={c.leader ? "semibold" : "regular"}>
                  {c.text}{c.leader ? " ▲" : ""}{c.wide ? " ⚠" : ""}
                </Text>
              </Box>
            ))}
          </Inline>
        ))}
      </Stack>

      {players.map((p) => (
        <Box key={p.targetId} xcss={softPanelStyles}>
          <Stack space="space.100">
            <Inline spread="space-between" alignBlock="center" shouldWrap>
              <Text size="small" weight="semibold">{safeText(p.player?.name || "Player", 60)}</Text>
              <Text size="small" color="color.text.subtle">{recommendationTally(p)}</Text>
            </Inline>
            {p.conflict ? (
              <SectionMessage appearance="warning" title="Conflicting scout opinions">
                {p.conflictReasons.join(". ")}
              </SectionMessage>
            ) : null}
            {p.reports.length === 0 ? (
              <Text size="small" color="color.text.subtle">No submitted reports for this player yet.</Text>
            ) : (
              p.reports.map((r) => (
                <Stack key={r.id} space="space.025">
                  <Text size="small" weight="semibold">
                    {safeText(r.authorName || "Scout", 40)} · {recommendationLabel(r.recommendation)}
                    {r.confidence ? ` · ${r.confidence} confidence` : ""}
                    {r.submittedAt ? ` · ${formatDate(r.submittedAt)}` : ""}
                  </Text>
                  {r.strengths ? <Text size="small">Strengths: {safeText(r.strengths, 200)}</Text> : null}
                  {r.weaknesses ? <Text size="small">Weaknesses: {safeText(r.weaknesses, 200)}</Text> : null}
                </Stack>
              ))
            )}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
