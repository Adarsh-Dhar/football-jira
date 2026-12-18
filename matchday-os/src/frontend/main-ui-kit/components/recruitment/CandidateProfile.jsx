import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Select, Stack, Text, Textfield } from "@forge/react";

import { apiRequest } from "../../api";
import StatusBadge from "../shared/StatusBadge";
import {Field, LoadingOrError, Panel, formatDate, normaliseError, optionValue, safeText, softPanelStyles, useApiList} from "../shared/ui";
import ScoutReportDetail from "./ScoutReportDetail";
import RecruitmentApprovalPanel from "./RecruitmentApprovalPanel";
import { TARGETS_PATH } from "./RecruitmentPipeline";

const BASE = "/modules/recruitment-scouting-talent-identification";
const REPORTS_PATH = `${BASE}/scouting-reports`;
const TRIALS_PATH = `${BASE}/trials`;
const DUE_DILIGENCE_PATH = `${BASE}/due-diligence`;
const MEDICAL_PATH = `${BASE}/medical-requests`;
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

function useResource(path) {
  return useApiList(path, { pageSize: 300 });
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
  onChanged,
  onTargetChange,
}) {
  const reports = useResource(REPORTS_PATH);
  const trials = useResource(TRIALS_PATH);
  const dueDiligence = useResource(DUE_DILIGENCE_PATH);
  const medical = useResource(MEDICAL_PATH);
  const players = useResource(PLAYERS_PATH);

  const [linkPlayerId, setLinkPlayerId] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Small create forms kept local to each resource block.
  const [reportForm, setReportForm] = useState({ title: "", summary: "" });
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

  const playerOptions = players.items.map((p) => ({
    label: safeText(p.fullName, 60),
    value: p.id,
  }));

  return (
    <Stack space="space.200">
      <Panel
        title={safeText(target.title, 80)}
        subtitle={[safeText(target.position, 40), safeText(target.currentClub, 40)]
          .filter((v) => v !== "—")
          .join(" · ")}
        action={<StatusBadge status={target.status} />}
      >
        {error ? (
          <SectionMessage appearance="error">{error}</SectionMessage>
        ) : null}
        {notice ? (
          <SectionMessage appearance="success">{notice}</SectionMessage>
        ) : null}

        <Inline shouldWrap space="space.100">
          {nextStatuses.map((s) => (
            <Button
              key={s}
              appearance={s === "signed" ? "primary" : "subtle"}
              isDisabled={busy !== ""}
              onClick={() => void transition(s)}
            >
              Mark {s}
            </Button>
          ))}
        </Inline>

        {isSigned && !isLinked ? (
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
        ) : null}
        {isLinked ? (
          <Text size="small" color="color.text.subtle">
            Linked to squad player {safeText(target.squadPlayerId, 12)}.
          </Text>
        ) : null}
      </Panel>

      <Panel
        title="Scouting reports"
        subtitle="Technical, tactical and summary reports for this target."
      >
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
                {r.status === "draft" ? (
                  <Button
                    appearance="subtle"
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
                ) : null}
              </Box>
            ))}
          </Stack>
        )}
        <Box xcss={softPanelStyles}>
          <Stack space="space.100">
            <Inline shouldWrap space="space.200" alignBlock="end">
              <Box xcss={{ minWidth: "200px" }}>
                <Field label="Report title">
                  <Textfield
                    value={reportForm.title}
                    onChange={(e) =>
                      setReportForm((f) => ({ ...f, title: e.target.value }))
                    }
                  />
                </Field>
              </Box>
              <Box xcss={{ minWidth: "260px" }}>
                <Field label="Summary">
                  <Textfield
                    value={reportForm.summary}
                    onChange={(e) =>
                      setReportForm((f) => ({ ...f, summary: e.target.value }))
                    }
                  />
                </Field>
              </Box>
              <Button
                appearance="primary"
                isDisabled={busy !== "" || !reportForm.title.trim()}
                onClick={() =>
                  void run(
                    "report-create",
                    () =>
                      apiRequest(REPORTS_PATH, {
                        method: "POST",
                        body: {
                          title: reportForm.title.trim(),
                          targetId: target.id,
                          ...(reportForm.summary.trim()
                            ? { summary: reportForm.summary.trim() }
                            : {}),
                        },
                      }),
                    () => setReportForm({ title: "", summary: "" }),
                  )
                }
              >
                Add report
              </Button>
            </Inline>
          </Stack>
        </Box>
      </Panel>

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

      <RecruitmentApprovalPanel targetId={target.id} onChanged={onChanged} />
    </Stack>
  );
}
