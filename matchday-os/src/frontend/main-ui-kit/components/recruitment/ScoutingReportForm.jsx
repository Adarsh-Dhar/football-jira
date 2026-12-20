import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Heading,
  Inline,
  SectionMessage,
  Select,
  Stack,
  Text,
  TextArea,
  Textfield,
} from "@forge/react";

import { apiRequest } from "../../api";
import {
  Field,
  LoadingOrError,
  normaliseError,
  safeText,
  softPanelStyles,
  useApiList,
} from "../shared/ui";
import { targetName } from "./player-utils";

const BASE = "/modules/recruitment-scouting-talent-identification";
const REPORTS_PATH = `${BASE}/scouting-reports`;
const TEMPLATES_PATH = `${BASE}/evaluation-templates`;
const TARGETS_PATH = `${BASE}/targets`;

const RATING_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
  label: String(n),
  value: n,
}));

const RECOMMENDATION_OPTIONS = [
  { label: "Recommend", value: "recommend" },
  { label: "Monitor", value: "monitor" },
  { label: "Do not recommend", value: "do_not_recommend" },
];

const CONFIDENCE_OPTIONS = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

// Legacy nine fixed ratings, kept for players/targets that have no
// position-specific template. Submitted reports keep both shapes.
const LEGACY_RATINGS = [
  ["firstTouch", "First touch"],
  ["passing", "Passing"],
  ["dribbling", "Dribbling"],
  ["finishing", "Finishing"],
  ["tacticalUnderstanding", "Tactical understanding"],
  ["physical", "Physical"],
  ["mental", "Mental"],
  ["positionalSuitability", "Positional suitability"],
  ["potential", "Potential"],
];

function ratingSelect(value, onChange, id) {
  return (
    <Select
      id={id}
      options={RATING_OPTIONS}
      value={RATING_OPTIONS.find((o) => o.value === value) ?? null}
      onChange={(o) => onChange(o?.value ?? undefined)}
    />
  );
}

/**
 * ScoutingReportForm renders a position-specific evaluation when an
 * active template resolves for the player's position, and falls back
 * to the legacy nine-rating form otherwise. Attribute ratings and
 * comments are submitted as attributeRatings so the backend can
 * snapshot the template version and compute the weighted score.
 */
export default function ScoutingReportForm({
  target,
  report,
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(report?.id);
  // When no target is supplied (Reports workspace), the scout picks
  // the player first so the position-specific template can resolve.
  const [pickedTargetId, setPickedTargetId] = useState("");
  const targets = useApiList(TARGETS_PATH, {
    pageSize: 200,
    enabled: !target && !isEdit,
  });
  const pickedTarget = useMemo(
    () => targets.items.find((t) => t.id === pickedTargetId) ?? null,
    [targets.items, pickedTargetId],
  );
  const effectiveTarget = target ?? pickedTarget;
  const [template, setTemplate] = useState(null);
  const [loadingTemplate, setLoadingTemplate] = useState(true);
  const [templateError, setTemplateError] = useState("");

  const [title, setTitle] = useState(report?.title ?? "");
  const [summary, setSummary] = useState(report?.summary ?? "");
  const [strengths, setStrengths] = useState(report?.strengths ?? "");
  const [weaknesses, setWeaknesses] = useState(report?.weaknesses ?? "");
  const [matchEvidence, setMatchEvidence] = useState(report?.matchEvidence ?? "");
  const [recommendation, setRecommendation] = useState(report?.recommendation ?? "");
  const [confidence, setConfidence] = useState(report?.confidence ?? "");

  // attributeKey -> { rating, comment }
  const [ratings, setRatings] = useState({});
  const [legacy, setLegacy] = useState({});
  // Full report detail (list rows omit attribute ratings).
  const [detail, setDetail] = useState(null);
  const source = detail ?? report;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Resolve the template: an existing report keeps its own template
  // (fetched by id so historical versions still render); a new report
  // resolves from the player's position.
  useEffect(() => {
    let cancelled = false;
    setLoadingTemplate(true);
    setTemplateError("");
    (async () => {
      try {
        let entity = null;
        if (isEdit && source?.templateId) {
          const res = await apiRequest(
            `${TEMPLATES_PATH}/${encodeURIComponent(source.templateId)}`,
          );
          entity = res?.data ?? res;
        } else if (effectiveTarget?.position) {
          const res = await apiRequest(
            `${TEMPLATES_PATH}/resolve?position=${encodeURIComponent(effectiveTarget.position)}`,
          );
          entity = res?.data ?? res;
        }
        if (!cancelled) setTemplate(entity && entity.attributes ? entity : null);
      } catch (err) {
        if (!cancelled) setTemplateError(normaliseError(err));
      } finally {
        if (!cancelled) setLoadingTemplate(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, source?.templateId, effectiveTarget?.position]);

  // For edits, load the full report so the stored attribute-rating
  // snapshot and template id are available for prefill.
  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiRequest(
          `${REPORTS_PATH}/${encodeURIComponent(report.id)}`,
        );
        if (!cancelled) setDetail(res?.data ?? res);
      } catch {
        if (!cancelled) setDetail(report);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, report?.id]);

  // Prefill from the stored snapshot once detail arrives.
  useEffect(() => {
    if (!isEdit || !source) return;
    const next = {};
    for (const r of source.attributeRatings ?? []) {
      next[r.key] = { rating: r.rating, comment: r.comment ?? "" };
    }
    setRatings(next);
    const legacyNext = {};
    for (const [key] of LEGACY_RATINGS) {
      if (source[key] != null) legacyNext[key] = source[key];
    }
    setLegacy(legacyNext);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, source?.id, source?.attributeRatings]);

  const attributes = useMemo(
    () =>
      (template?.attributes ?? []).slice().sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      ),
    [template],
  );

  // Live weighted-score preview, mirroring the backend rule: only
  // computable when every required attribute has a rating.
  const preview = useMemo(() => {
    if (!attributes.length) return null;
    const missing = attributes.filter(
      (a) => a.required && !(ratings[a.key]?.rating > 0),
    );
    if (missing.length) return { complete: false, missing };
    let weighted = 0;
    let weightSum = 0;
    for (const a of attributes) {
      const rating = ratings[a.key]?.rating;
      if (rating == null) continue;
      weighted += rating * (a.weight ?? 1);
      weightSum += a.weight ?? 1;
    }
    return {
      complete: weightSum > 0,
      score: weightSum > 0 ? weighted / weightSum : null,
      rated: attributes.filter((a) => ratings[a.key]?.rating != null).length,
      total: attributes.length,
    };
  }, [attributes, ratings]);

  function setAttribute(key, patch) {
    setRatings((prev) => ({
      ...prev,
      [key]: { rating: undefined, comment: "", ...prev[key], ...patch },
    }));
  }

  function buildPayload() {
    const body = {
      title: title.trim() || `Evaluation — ${safeText(effectiveTarget?.title, 60)}`,
      targetId: effectiveTarget?.id,
      summary: summary.trim() || undefined,
      strengths: strengths.trim() || undefined,
      weaknesses: weaknesses.trim() || undefined,
      matchEvidence: matchEvidence.trim() || undefined,
      recommendation: recommendation || undefined,
      confidence: confidence || undefined,
    };
    if (attributes.length) {
      body.templateId = isEdit ? source?.templateId : template?.id;
      body.attributeRatings = attributes
        .filter((a) => ratings[a.key]?.rating != null)
        .map((a) => ({
          key: a.key,
          rating: ratings[a.key].rating,
          comment: ratings[a.key].comment?.trim() || undefined,
        }));
    } else {
      for (const [key, value] of Object.entries(legacy)) {
        if (value != null) body[key] = value;
      }
    }
    return body;
  }

  async function save(submit) {
    setBusy(true);
    setError("");
    try {
      const body = buildPayload();
      let saved;
      if (isEdit) {
        const res = await apiRequest(
          `${REPORTS_PATH}/${encodeURIComponent(report.id)}`,
          { method: "PATCH", body },
        );
        saved = res?.data ?? res;
      } else {
        const res = await apiRequest(REPORTS_PATH, {
          method: "POST",
          body,
        });
        saved = res?.data ?? res;
      }
      if (submit && saved?.id && saved.status !== "submitted") {
        await apiRequest(
          `${REPORTS_PATH}/${encodeURIComponent(saved.id)}/submit`,
          { method: "POST" },
        );
      }
      onSaved?.();
    } catch (err) {
      setError(normaliseError(err));
    } finally {
      setBusy(false);
    }
  }

  const submitBlocked =
    attributes.length > 0 && preview?.complete === false;

  return (
    <Box xcss={softPanelStyles}>
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h4">
            {isEdit ? "Edit evaluation" : "New evaluation"}
          </Heading>
          <Button appearance="subtle" onClick={onClose} isDisabled={busy}>
            Cancel
          </Button>
        </Inline>

        {loadingTemplate ? <LoadingOrError loading error="" /> : null}
        {templateError ? (
          <SectionMessage appearance="warning">{templateError}</SectionMessage>
        ) : null}

        {!target && !isEdit ? (
          <Field label="Player">
            <Select
              options={[
                { label: "Select a player…", value: "" },
                ...targets.items.map((t) => ({
                  label: safeText(targetName(t) || t.title || t.id, 60),
                  value: t.id,
                })),
              ]}
              value={optionOrNull(
                [
                  { label: "Select a player…", value: "" },
                  ...targets.items.map((t) => ({
                    label: safeText(targetName(t) || t.title || t.id, 60),
                    value: t.id,
                  })),
                ],
                pickedTargetId,
              )}
              onChange={(o) => setPickedTargetId(o?.value ?? "")}
            />
          </Field>
        ) : null}

        <Field label="Report title">
          <Textfield
            value={title}
            placeholder="e.g. Match vs Harrowgate U18"
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>

        {attributes.length ? (
          <Stack space="space.100">
            <Inline space="space.100" alignBlock="center">
              <Text size="small" weight="semibold">
                {template.name}
              </Text>
              <Text size="small" color="color.text.subtle">
                v{template.version} · {template.positionKey}
              </Text>
              {preview?.complete === false ? (
                <Text size="small" color="color.text.subtle">
                  {preview.missing.length} required attribute
                  {preview.missing.length === 1 ? "" : "s"} missing
                </Text>
              ) : null}
              {preview?.score != null ? (
                <Text size="small" weight="semibold">
                  Weighted score: {preview.score.toFixed(1)}
                </Text>
              ) : null}
            </Inline>
            {attributes.map((a) => (
              <Box key={a.key} xcss={softPanelStyles}>
                <Stack space="space.050">
                  <Inline space="space.100" alignBlock="center">
                    <Text size="small" weight="semibold">
                      {a.name}
                      {a.required ? " *" : ""}
                    </Text>
                    <Text size="small" color="color.text.subtle">
                      weight {a.weight ?? 1}
                    </Text>
                    <Box xcss={{ minWidth: "70px" }}>
                      {ratingSelect(
                        ratings[a.key]?.rating,
                        (v) => setAttribute(a.key, { rating: v }),
                        `rating-${a.key}`,
                      )}
                    </Box>
                  </Inline>
                  {a.description ? (
                    <Text size="small" color="color.text.subtle">
                      {a.description}
                    </Text>
                  ) : null}
                  <Textfield
                    placeholder="Observation (optional)"
                    value={ratings[a.key]?.comment ?? ""}
                    onChange={(e) =>
                      setAttribute(a.key, { comment: e.target.value })
                    }
                  />
                </Stack>
              </Box>
            ))}
          </Stack>
        ) : (
          !loadingTemplate && (
            <Stack space="space.050">
              <Text size="small" color="color.text.subtle">
                No position-specific template applies to this player, so the
                standard evaluation ratings are used.
              </Text>
              <Inline shouldWrap space="space.100">
                {LEGACY_RATINGS.map(([key, label]) => (
                  <Box key={key} xcss={{ minWidth: "150px" }}>
                    <Field label={label}>
                      {ratingSelect(
                        legacy[key],
                        (v) => setLegacy((prev) => ({ ...prev, [key]: v })),
                        `legacy-${key}`,
                      )}
                    </Field>
                  </Box>
                ))}
              </Inline>
            </Stack>
          )
        )}

        <Inline shouldWrap space="space.100">
          <Box xcss={{ minWidth: "200px" }}>
            <Field label="Recommendation">
              <Select
                options={RECOMMENDATION_OPTIONS}
                value={optionOrNull(RECOMMENDATION_OPTIONS, recommendation)}
                onChange={(o) => setRecommendation(o?.value ?? "")}
              />
            </Field>
          </Box>
          <Box xcss={{ minWidth: "160px" }}>
            <Field label="Confidence">
              <Select
                options={CONFIDENCE_OPTIONS}
                value={optionOrNull(CONFIDENCE_OPTIONS, confidence)}
                onChange={(o) => setConfidence(o?.value ?? "")}
              />
            </Field>
          </Box>
        </Inline>

        <Field label="Summary">
          <TextArea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </Field>
        <Field label="Strengths">
          <TextArea
            value={strengths}
            onChange={(e) => setStrengths(e.target.value)}
          />
        </Field>
        <Field label="Weaknesses / development areas">
          <TextArea
            value={weaknesses}
            onChange={(e) => setWeaknesses(e.target.value)}
          />
        </Field>
        <Field label="Match evidence">
          <TextArea
            value={matchEvidence}
            onChange={(e) => setMatchEvidence(e.target.value)}
          />
        </Field>

        {error ? <SectionMessage appearance="error">{error}</SectionMessage> : null}
        {submitBlocked ? (
          <Text size="small" color="color.text.subtle">
            Required attributes must all be rated before the report can be
            submitted. Save as draft to continue later.
          </Text>
        ) : null}

        <Inline space="space.100">
          <Button
            appearance="subtle"
            isDisabled={busy}
            onClick={() => void save(false)}
          >
            {busy ? "Saving…" : "Save draft"}
          </Button>
          <Button
            appearance="primary"
            isDisabled={busy || submitBlocked}
            onClick={() => void save(true)}
          >
            {busy ? "Submitting…" : isEdit ? "Update & submit" : "Submit report"}
          </Button>
        </Inline>
      </Stack>
    </Box>
  );
}

function optionOrNull(options, value) {
  return options.find((o) => o.value === value) ?? null;
}
