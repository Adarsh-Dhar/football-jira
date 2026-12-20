import React, { useMemo, useState } from "react";
import { Box, Button, Inline, Link, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import { canPerform } from "../../workflows/permissions";
import StatusBadge from "../shared/StatusBadge";
import FormRenderer from "../shared/FormRenderer";
import PermissionGate from "../shared/PermissionGate";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";
import ScoutReportDetail from "./ScoutReportDetail";
import RecruitmentApprovalPanel from "./RecruitmentApprovalPanel";
import ScoutingReportForm from "./ScoutingReportForm";
import PlayerStatisticsPanel from "./PlayerStatisticsPanel";
import PlayerPerformancePanel from "./PlayerPerformancePanel";
import VideoObservationTimeline from "./VideoObservationTimeline";
import { ScoutIntelligenceButton } from "./ScoutIntelligenceAssistant";
import { playerIntelligencePrompt } from "./scout-intelligence-prompts";
import { TARGETS_PATH, TARGETS_RESOURCE_KEY, derivedStage } from "./RecruitmentPipeline";
import { buildHistory, profileDetails, safeProfileUrl, targetName } from "./player-utils";

const BASE = "/modules/recruitment-scouting-talent-identification";
const REPORTS_PATH = `${BASE}/scouting-reports`;
const ASSIGNMENTS_PATH = `${BASE}/scouting-assignments`;
const APPROVALS_PATH = `${BASE}/approvals`;
const TRIALS_PATH = `${BASE}/trials`;
const DUE_DILIGENCE_PATH = `${BASE}/due-diligence`;
const MEDICAL_PATH = `${BASE}/medical-requests`;
const SHORTLISTS_PATH = `${BASE}/shortlists`;
const VIDEOS_PATH = `${BASE}/videos`;
const PLAYERS_PATH = "/modules/squad-player-coordination/players";

// Mirrors TARGETS_STATUS_TRANSITIONS in the backend so the UI only
// offers moves the service will accept.
const NEXT_STATUSES = {
  discovered: ["monitoring", "shortlisted", "signed", "rejected"],
  monitoring: ["discovered", "shortlisted", "signed", "rejected"],
  shortlisted: ["discovered", "monitoring", "signed", "rejected"],
  signed: ["discovered", "monitoring", "shortlisted", "rejected"],
  rejected: [],
};

const TRIAL_NEXT = { planned: ["active", "completed"], active: ["completed"] };
const DD_NEXT = { open: ["cleared", "flagged"] };
const MED_NEXT = {
  requested: ["scheduled", "completed"],
  scheduled: ["completed"],
};

function useResource(path, enabled = true) {
  return useApiList(path, { pageSize: 300, enabled });
}

function filterByTarget(items, targetId) {
  return items.filter((r) => r.targetId === targetId);
}

/**
 * CandidateProfile is the single-candidate operational view: core
 * target details, pipeline stage transitions, linked scouting
 * reports, trials, due diligence, medical requests and the
 * recruitment approval panel - plus the signed -> squad player
 * conversion that feeds Player 360.
 */
export default function CandidateProfile({
  target,
  roles = [],
  onChanged,
  onTargetChange,
}) {
  // Reports and assignments are fetched per player (?targetId=) so the
  // profile never pulls the whole club's scouting workload; the other
  // resources stay club-wide because they are already small. Every
  // optional list is only requested when the caller's roles hold the
  // matching read grant - scouts and the recruitment director would
  // otherwise collect guaranteed 403s on trials, due diligence,
  // medical, approvals and squad-player data.
  const reports = useApiList(`${REPORTS_PATH}?targetId=${encodeURIComponent(target.id)}`, { pageSize: 300 });
  const canReadTrials = canPerform(`${BASE}/trials`, "read", roles);
  const canReadDueDiligence = canPerform(`${BASE}/due-diligence`, "read", roles);
  const canReadMedical = canPerform(`${BASE}/medical-requests`, "read", roles);
  const canReadSquadPlayers = canPerform("squad-player-coordination/players", "read", roles);
  const canReadApprovals = canPerform(`${BASE}/approvals`, "read", roles);
  const canReadAssignments = canPerform(`${BASE}/scouting-assignments`, "read", roles);
  const canReadVideos = canPerform(`${BASE}/videos`, "read", roles);
  const canReadObservations = canPerform(`${BASE}/observations`, "read", roles);
  const canSubmitReports = canPerform(`${BASE}/scouting-reports`, "submit", roles);
  const trials = useResource(TRIALS_PATH, canReadTrials);
  const dueDiligence = useResource(DUE_DILIGENCE_PATH, canReadDueDiligence);
  const medical = useResource(MEDICAL_PATH, canReadMedical);
  const players = useResource(PLAYERS_PATH, canReadSquadPlayers);
  const assignments = useApiList(`${ASSIGNMENTS_PATH}?targetId=${encodeURIComponent(target.id)}`, { pageSize: 300, enabled: canReadAssignments });
  const approvals = useResource(APPROVALS_PATH, canReadApprovals);
  const openShortlists = useApiList(`${SHORTLISTS_PATH}?status=open`, { pageSize: 100 });
  const targetVideos = useApiList(
    `${VIDEOS_PATH}?targetId=${encodeURIComponent(target.id)}`,
    { pageSize: 100, enabled: canReadVideos },
  );
  const [editing, setEditing] = useState(false);
  const [shortlistId, setShortlistId] = useState("");

  const [linkPlayerId, setLinkPlayerId] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Report form state: "new" opens a blank evaluation, a report
  // object opens it in edit mode (drafts only - submitted reports
  // are locked server-side).
  const [reportForm, setReportForm] = useState(null);
  const [trialForm, setTrialForm] = useState({ title: "", startsOn: "" });
  const [ddForm, setDdForm] = useState({ title: "", findings: "" });
  const [medForm, setMedForm] = useState({ title: "", scheduledAt: "" });

  const targetReports = useMemo(
    () => filterByTarget(reports.items, target.id),
    [reports.items, target.id],
  );
  const targetTrials = useMemo(
    () => filterByTarget(trials.items, target.id),
    [trials.items, target.id],
  );
  const targetDD = useMemo(
    () => filterByTarget(dueDiligence.items, target.id),
    [dueDiligence.items, target.id],
  );
  const targetMedical = useMemo(
    () => filterByTarget(medical.items, target.id),
    [medical.items, target.id],
  );
  const targetAssignments = useMemo(
    () => filterByTarget(assignments.items, target.id),
    [assignments.items, target.id],
  );
  const history = useMemo(
    () =>
      buildHistory({
        assignments: targetAssignments,
        reports: targetReports,
        trials: targetTrials,
        dueDiligence: targetDD,
        medical: targetMedical,
      }),
    [targetAssignments, targetReports, targetTrials, targetDD, targetMedical],
  );
  // Effective stage = persisted status refined by linked records
  // (same rule as the Players board).
  const currentStage = derivedStage(target, {
    trial: targetTrials.length > 0,
    dueDiligence: targetDD.length > 0,
    pendingApproval: approvals.items.some(
      (a) =>
        a.targetId === target.id &&
        ["pending", "submitted", "requested", "draft", "proposed", "awaiting_approval", "open"].includes(
          String(a.status || "").toLowerCase(),
        ),
    ),
  });
  const details = profileDetails(target);
  const profileUrl = safeProfileUrl(target.profileUrl);

  const nextStatuses = NEXT_STATUSES[target.status] || [];
  const isSigned = target.status === "signed";
  const isLinked = Boolean(target.squadPlayerId);

  async function run(key, fn, after) {
    setBusy(key);
    setError("");
    setNotice("");
    try {
      await fn();
      after?.();
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy("");
    }
  }

  function transition(status) {
    return run(
      `status-${status}`,
      async () => {
        const res = await apiRequest(
          `${TARGETS_PATH}/${encodeURIComponent(target.id)}`,
          { method: "PATCH", body: { status } },
        );
        const updated = res?.data || res;
        if (updated && typeof updated === "object" && updated.id) {
          onTargetChange?.(updated);
        }
      },
    );
  }

  // Re-reads the player after an edit so the profile shows the saved
  // values without leaving the page.
  async function refreshTarget() {
    setEditing(false);
    try {
      const res = await apiRequest(`${TARGETS_PATH}/${encodeURIComponent(target.id)}`);
      const updated = res?.data || res;
      if (updated && typeof updated === "object" && updated.id) onTargetChange?.(updated);
      onChanged?.();
    } catch (err) {
      setError(normaliseError(err));
    }
  }

  function linkPlayer() {
    return run(
      "link",
      async () => {
        const res = await apiRequest(
          `${TARGETS_PATH}/${encodeURIComponent(target.id)}/link-player`,
          { method: "POST", body: { squadPlayerId: linkPlayerId } },
        );
        const updated = res?.data || res;
        if (updated && typeof updated === "object" && updated.id) {
          onTargetChange?.(updated);
        }
      },
      () => setNotice("Recruit linked to squad player."),
    );
  }

  // Adds this player to an open shortlist via the membership endpoint
  // (POST /shortlists/:id/targets). The backend requires
  // ShortlistsManage, so the button is also hidden for roles that
  // only hold shortlists.read (e.g. the recruitment director).
  function addToShortlist() {
    return run(
      "shortlist-add",
      async () => {
        await apiRequest(
          `${SHORTLISTS_PATH}/${encodeURIComponent(shortlistId)}/targets`,
          { method: "POST", body: { targetId: target.id } },
        );
      },
      () => {
        setShortlistId("");
        setNotice("Player added to shortlist.");
      },
    );
  }

  const playerOptions = players.items.map((p) => ({
    label: safeText(p.fullName, 60),
    value: p.id,
  }));

  return (
    <Stack space="space.200">
      <Panel
        title={safeText(targetName(target) || target.title || "Player", 80)}
        subtitle={[
          target.title && target.title !== targetName(target) ? safeText(target.title, 60) : "",
          safeText(target.position, 40),
          safeText(target.currentClub, 40),
          safeText(target.currentLeague, 40),
        ]
          .filter((v) => v && v !== "—")
          .join(" · ")}
        action={
          <Inline space="space.100" alignBlock="center">
            <StatusBadge status={target.status} />
            <ScoutIntelligenceButton
              prompt={playerIntelligencePrompt(target)}
              label="Ask Rovo"
            />
          </Inline>
        }
      >
        {error ? (
          <SectionMessage appearance="error">{error}</SectionMessage>
        ) : null}
        {notice ? (
          <SectionMessage appearance="success">{notice}</SectionMessage>
        ) : null}

        <Inline shouldWrap space="space.100" alignBlock="center">
          <Text size="small" color="color.text.subtle">Current stage</Text>
          <StatusBadge status={currentStage} />
          {currentStage !== target.status ? (
            <Text size="small" color="color.text.subtle">
              (recorded status: {target.status})
            </Text>
          ) : null}
        </Inline>

        {details.length || profileUrl ? (
          <Box xcss={softPanelStyles}>
            <Stack space="space.050">
              {details.map((row) => (
                <Inline key={row.label} space="space.100">
                  <Text size="small" color="color.text.subtle">{row.label}:</Text>
                  <Text size="small">{safeText(row.value, 80)}</Text>
                </Inline>
              ))}
              {profileUrl ? (
                <Inline space="space.100">
                  <Text size="small" color="color.text.subtle">Source:</Text>
                  <Link href={profileUrl} openNewTab>{safeText(profileUrl, 80)}</Link>
                </Inline>
              ) : null}
            </Stack>
          </Box>
        ) : null}

        <PermissionGate resourceKey={TARGETS_RESOURCE_KEY} action="update" roles={roles} fallback={null}>
          <Inline shouldWrap space="space.100" alignBlock="center">
            <Button appearance="subtle" isDisabled={editing} onClick={() => setEditing(true)}>
              Edit player
            </Button>
            {nextStatuses.length ? (
              <Text size="small" color="color.text.subtle">Move to:</Text>
            ) : (
              <Text size="small" color="color.text.subtle">Rejected players cannot be moved.</Text>
            )}
            {nextStatuses.map((s) => (
              <Button
                key={s}
                appearance={s === "signed" ? "primary" : "subtle"}
                isDisabled={busy !== ""}
                onClick={() => void transition(s)}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </Button>
            ))}
          </Inline>
        </PermissionGate>

        {editing ? (
          <FormRenderer
            formId="scouting-target-edit"
            record={target}
            onClose={() => setEditing(false)}
            onUpdated={() => void refreshTarget()}
          />
        ) : null}

        {isSigned && !isLinked ? (
          <PermissionGate
            resourceKey={TARGETS_RESOURCE_KEY}
            action="update"
            roles={roles}
            fallback={null}
          >
          <Box xcss={softPanelStyles}>
            <Stack space="space.100">
              <Text size="small" weight="semibold">
                Convert to squad player
              </Text>
              <Text size="small" color="color.text.subtle">
                Link this signed recruit to a squad player record so their
                recruitment history appears in Player 360.
              </Text>
              <Inline shouldWrap space="space.200" alignBlock="end">
                <Box xcss={{ minWidth: "220px" }}>
                  <Field label="Squad player">
                    <Select
                      options={[
                        { label: "Select a player…", value: "" },
                        ...playerOptions,
                      ]}
                      value={optionValue([
                        { label: "Select a player…", value: "" },
                        ...playerOptions,
                      ], linkPlayerId)}
                      onChange={(e) => setLinkPlayerId((e?.value ?? ""))}
                    />
                  </Field>
                </Box>
                <Button
                  appearance="primary"
                  isDisabled={busy !== "" || !linkPlayerId}
                  onClick={() => void linkPlayer()}
                >
                  {busy === "link" ? "Linking…" : "Link player"}
                </Button>
              </Inline>
            </Stack>
          </Box>
          </PermissionGate>
        ) : null}
        {isLinked ? (
          <Text size="small" color="color.text.subtle">
            Linked to squad player {safeText(target.squadPlayerId, 12)}.
          </Text>
        ) : null}

        <PermissionGate
          resourceKey="recruitment-scouting-talent-identification/shortlists"
          action="manage"
          roles={roles}
          fallback={null}
        >
          {openShortlists.items.length ? (
            <Inline shouldWrap space="space.100" alignBlock="end">
              <Box xcss={{ minWidth: "240px" }}>
                <Field label="Add to shortlist">
                  <Select
                    options={[
                      { label: "Select a shortlist…", value: "" },
                      ...openShortlists.items.map((s) => ({
                        label: safeText(s.title, 60),
                        value: s.id,
                      })),
                    ]}
                    value={optionValue(
                      [
                        { label: "Select a shortlist…", value: "" },
                        ...openShortlists.items.map((s) => ({
                          label: safeText(s.title, 60),
                          value: s.id,
                        })),
                      ],
                      shortlistId,
                    )}
                    onChange={(e) => setShortlistId(e?.value ?? "")}
                  />
                </Field>
              </Box>
              <Button
                appearance="primary"
                isDisabled={busy !== "" || !shortlistId}
                onClick={() => void addToShortlist()}
              >
                {busy === "shortlist-add" ? "Adding…" : "Add to shortlist"}
              </Button>
            </Inline>
          ) : null}
        </PermissionGate>
      </Panel>

      <Panel
        title="Scouting reports"
        subtitle="Structured evaluations for this player. Drafts can be edited until submitted."
        action={
          reportForm || !canSubmitReports ? null : (
            <Button appearance="primary" onClick={() => setReportForm("new")}>
              New evaluation
            </Button>
          )
        }
      >
        {reportForm ? (
          <ScoutingReportForm
            target={target}
            report={reportForm === "new" ? undefined : reportForm}
            onClose={() => setReportForm(null)}
            onSaved={() => {
              setReportForm(null);
              reports.reload();
            }}
          />
        ) : null}
        <LoadingOrError loading={reports.loading} error={reports.error} />
        {targetReports.length === 0 && !reports.loading ? (
          <Text size="small" color="color.text.subtle">
            No scouting reports yet.
          </Text>
        ) : (
          <Stack space="space.150">
            {targetReports.map((r) => (
              <Box key={r.id} xcss={softPanelStyles}>
                <ScoutReportDetail report={r} />
                {r.status === "draft" && canSubmitReports ? (
                  <Inline space="space.100">
                    <Button
                      appearance="subtle"
                      isDisabled={busy !== ""}
                      onClick={() => setReportForm(r)}
                    >
                      Edit draft
                    </Button>
                    <Button
                      appearance="primary"
                      isDisabled={busy !== ""}
                      onClick={() =>
                        void run(`report-${r.id}`, () =>
                          apiRequest(
                            `${REPORTS_PATH}/${encodeURIComponent(r.id)}/submit`,
                            { method: "POST" },
                          ),
                        )
                      }
                    >
                      Submit report
                    </Button>
                  </Inline>
                ) : null}
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      <PlayerStatisticsPanel target={target} />

      {canReadVideos || canReadObservations ? (
        <Panel
          title="Video & observations"
          subtitle="External video links and timestamped scouting observations for this player."
        >
          <LoadingOrError
            loading={targetVideos.loading}
            error={targetVideos.error}
          />
          {targetVideos.items.length ? (
            <Stack space="space.050">
              {targetVideos.items.map((v) => (
                <Box key={v.id} xcss={softPanelStyles}>
                  <Inline spread="space-between" alignBlock="center" shouldWrap>
                    <Text size="small" weight="semibold">
                      {safeText(v.title, 80)}
                    </Text>
                    <Link href={v.externalUrl} openNewTab>
                      Open video
                    </Link>
                  </Inline>
                  <Text size="small" color="color.text.subtle">
                    {[safeText(v.competition, 50), v.matchDate ? formatDate(v.matchDate) : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </Box>
              ))}
            </Stack>
          ) : null}
          {canReadObservations ? (
            <VideoObservationTimeline
              targetId={target.id}
              roles={roles}
            />
          ) : null}
        </Panel>
      ) : null}

      <PlayerPerformancePanel target={target} roles={roles} />

      {canReadTrials ? (
      <Panel title="Trials" subtitle="Trial scheduling and outcomes.">
        <LoadingOrError loading={trials.loading} error={trials.error} />
        {targetTrials.length === 0 && !trials.loading ? (
          <Text size="small" color="color.text.subtle">
            No trials scheduled.
          </Text>
        ) : (
          <Stack space="space.100">
            {targetTrials.map((t) => (
              <Box key={t.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center" shouldWrap>
                  <Text size="small">
                    {safeText(t.title, 60)}
                    {t.startsOn ? ` · ${formatDate(t.startsOn)}` : ""}
                  </Text>
                  <Inline space="space.100" alignBlock="center">
                    <StatusBadge status={t.status} />
                    {(TRIAL_NEXT[t.status] || []).map((s) => (
                      <Button
                        key={s}
                        appearance="subtle"
                        isDisabled={busy !== ""}
                        onClick={() =>
                          void run(`trial-${t.id}-${s}`, () =>
                            apiRequest(
                              `${TRIALS_PATH}/${encodeURIComponent(t.id)}`,
                              { method: "PATCH", body: { status: s } },
                            ),
                          )
                        }
                      >
                        {s}
                      </Button>
                    ))}
                  </Inline>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Trial title">
              <Textfield
                value={trialForm.title}
                onChange={(e) =>
                  setTrialForm((f) => ({ ...f, title: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "150px" }}>
            <Field label="Starts on">
              <Textfield
                type="date"
                value={trialForm.startsOn}
                onChange={(e) =>
                  setTrialForm((f) => ({ ...f, startsOn: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Button
            appearance="primary"
            isDisabled={busy !== "" || !trialForm.title.trim()}
            onClick={() =>
              void run(
                "trial-create",
                () =>
                  apiRequest(TRIALS_PATH, {
                    method: "POST",
                    body: {
                      title: trialForm.title.trim(),
                      targetId: target.id,
                      ...(trialForm.startsOn
                        ? { startsOn: trialForm.startsOn }
                        : {}),
                    },
                  }),
                () => setTrialForm({ title: "", startsOn: "" }),
              )
            }
          >
            Schedule trial
          </Button>
        </Inline>
      </Panel>
      ) : null}

      {canReadDueDiligence ? (
      <Panel title="Due diligence" subtitle="Background checks and findings.">
        <LoadingOrError
          loading={dueDiligence.loading}
          error={dueDiligence.error}
        />
        {targetDD.length === 0 && !dueDiligence.loading ? (
          <Text size="small" color="color.text.subtle">
            No due-diligence records.
          </Text>
        ) : (
          <Stack space="space.100">
            {targetDD.map((d) => (
              <Box key={d.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center" shouldWrap>
                  <Text size="small">
                    {safeText(d.title, 60)}
                    {d.findings ? ` — ${safeText(d.findings, 80)}` : ""}
                  </Text>
                  <Inline space="space.100" alignBlock="center">
                    <StatusBadge status={d.status} />
                    {(DD_NEXT[d.status] || []).map((s) => (
                      <Button
                        key={s}
                        appearance="subtle"
                        isDisabled={busy !== ""}
                        onClick={() =>
                          void run(`dd-${d.id}-${s}`, () =>
                            apiRequest(
                              `${DUE_DILIGENCE_PATH}/${encodeURIComponent(d.id)}`,
                              { method: "PATCH", body: { status: s } },
                            ),
                          )
                        }
                      >
                        {s}
                      </Button>
                    ))}
                  </Inline>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Check title">
              <Textfield
                value={ddForm.title}
                onChange={(e) =>
                  setDdForm((f) => ({ ...f, title: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "240px" }}>
            <Field label="Findings">
              <Textfield
                value={ddForm.findings}
                onChange={(e) =>
                  setDdForm((f) => ({ ...f, findings: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Button
            appearance="primary"
            isDisabled={busy !== "" || !ddForm.title.trim()}
            onClick={() =>
              void run(
                "dd-create",
                () =>
                  apiRequest(DUE_DILIGENCE_PATH, {
                    method: "POST",
                    body: {
                      title: ddForm.title.trim(),
                      targetId: target.id,
                      ...(ddForm.findings.trim()
                        ? { findings: ddForm.findings.trim() }
                        : {}),
                    },
                  }),
                () => setDdForm({ title: "", findings: "" }),
              )
            }
          >
            Add check
          </Button>
        </Inline>
      </Panel>
      ) : null}

      {canReadMedical ? (
      <Panel
        title="Medical assessment"
        subtitle="Request and track the recruit's medical."
      >
        <LoadingOrError loading={medical.loading} error={medical.error} />
        {targetMedical.length === 0 && !medical.loading ? (
          <Text size="small" color="color.text.subtle">
            No medical requests.
          </Text>
        ) : (
          <Stack space="space.100">
            {targetMedical.map((m) => (
              <Box key={m.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center" shouldWrap>
                  <Text size="small">
                    {safeText(m.title, 60)}
                    {m.scheduledAt ? ` · ${formatDate(m.scheduledAt)}` : ""}
                  </Text>
                  <Inline space="space.100" alignBlock="center">
                    <StatusBadge status={m.status} />
                    {(MED_NEXT[m.status] || []).map((s) => (
                      <Button
                        key={s}
                        appearance="subtle"
                        isDisabled={busy !== ""}
                        onClick={() =>
                          void run(`med-${m.id}-${s}`, () =>
                            apiRequest(
                              `${MEDICAL_PATH}/${encodeURIComponent(m.id)}`,
                              { method: "PATCH", body: { status: s } },
                            ),
                          )
                        }
                      >
                        {s}
                      </Button>
                    ))}
                  </Inline>
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
        <Inline shouldWrap space="space.200" alignBlock="end">
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Request title">
              <Textfield
                value={medForm.title}
                onChange={(e) =>
                  setMedForm((f) => ({ ...f, title: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Scheduled at">
              <Textfield
                type="datetime-local"
                value={medForm.scheduledAt}
                onChange={(e) =>
                  setMedForm((f) => ({ ...f, scheduledAt: e.target.value }))
                }
              />
            </Field>
          </Box>
          <Button
            appearance="primary"
            isDisabled={busy !== "" || !medForm.title.trim()}
            onClick={() =>
              void run(
                "med-create",
                () =>
                  apiRequest(MEDICAL_PATH, {
                    method: "POST",
                    body: {
                      title: medForm.title.trim(),
                      targetId: target.id,
                      ...(medForm.scheduledAt
                        ? {
                            scheduledAt: new Date(
                              medForm.scheduledAt,
                            ).toISOString(),
                          }
                        : {}),
                    },
                  }),
                () => setMedForm({ title: "", scheduledAt: "" }),
              )
            }
          >
            Request medical
          </Button>
        </Inline>
      </Panel>
      ) : null}

      <Panel
        title="Scouting history"
        subtitle="Assignments, reports, trials and checks recorded for this player, newest first."
      >
        <LoadingOrError loading={assignments.loading} error={assignments.error} />
        {history.length === 0 && !assignments.loading ? (
          <Text size="small" color="color.text.subtle">
            No scouting activity recorded yet.
          </Text>
        ) : (
          <Stack space="space.100">
            {history.map((h) => (
              <Box key={`${h.kind}-${h.id}`} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center" shouldWrap>
                  <Stack space="space.025">
                    <Text size="small" weight="semibold">
                      {h.kind}: {safeText(h.title, 70)}
                    </Text>
                    <Text size="small" color="color.text.subtle">
                      {[h.at ? formatDate(h.at) : "", safeText(h.detail, 80) === "—" ? "" : safeText(h.detail, 80)]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </Stack>
                  <StatusBadge status={h.status} />
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      {canReadApprovals ? (
        <RecruitmentApprovalPanel targetId={target.id} onChanged={onChanged} roles={roles} />
      ) : null}
    </Stack>
  );
}
