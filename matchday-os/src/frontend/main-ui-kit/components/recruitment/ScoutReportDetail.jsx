import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import { formatDate, safeText } from "../shared/text";

const RECOMMENDATION_LABELS = {
  recommend: "Recommend",
  monitor: "Monitor further",
  do_not_recommend: "Do not recommend",
};
const RATING_LABELS = [
  ["firstTouch", "First touch"],
  ["passing", "Passing"],
  ["dribbling", "Dribbling"],
  ["finishing", "Finishing"],
  ["tacticalUnderstanding", "Tactical"],
  ["physical", "Physical"],
  ["mental", "Mental"],
  ["positionalSuitability", "Positional fit"],
  ["potential", "Potential"],
];

const CONFIDENCE_LABEL = { low: "Low", medium: "Medium", high: "High" };

function ratingEntries(report) {
  return RATING_LABELS.filter(([key]) => report[key] !== undefined && report[key] !== null);
}

/**
 * ScoutReportDetail renders one scouting report: the structured
 * 1-10 ratings, strengths/weaknesses, match evidence, recommendation
 * and confidence, plus the legacy technical/tactical/summary
 * write-ups and lifecycle status.
 */
export default function ScoutReportDetail({ report }) {
  const ratings = ratingEntries(report);
  return (
    <Box>
      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center">
          <Text size="small" weight="semibold">
            {safeText(report.title, 60)}
          </Text>
          <StatusBadge status={report.status} />
        </Inline>

        {ratings.length ? (
          <Inline shouldWrap space="space.200">
            {ratings.map(([key, label]) => (
              <Text key={key} size="small">
                {label} {report[key]}/10
              </Text>
            ))}
          </Inline>
        ) : null}

        {report.templatePositionKey || report.weightedScore != null ? (
          <Text size="small" color="color.text.subtle">
            {report.templatePositionKey
              ? `Template: ${safeText(report.templatePositionKey, 40)}`
              : ""}
            {report.templateVersion ? ` v${report.templateVersion}` : ""}
            {report.weightedScore != null
              ? ` · Weighted score ${Number(report.weightedScore).toFixed(1)}/10`
              : ""}
            {report.evaluationComplete === false ? " · evaluation incomplete" : ""}
          </Text>
        ) : null}

        {report.attributeRatings?.length ? (
          <Stack space="space.025">
            {report.attributeRatings.map((a) => (
              <Text key={a.key} size="small">
                {safeText(a.name || a.key, 60)}: {a.rating}/10
                {a.weight ? ` (weight ${a.weight})` : ""}
                {a.comment ? ` — ${safeText(a.comment, 160)}` : ""}
              </Text>
            ))}
          </Stack>
        ) : null}

        {report.strengths ? (
          <Text size="small">Strengths: {safeText(report.strengths, 300)}</Text>
        ) : null}
        {report.weaknesses ? (
          <Text size="small">Weaknesses: {safeText(report.weaknesses, 300)}</Text>
        ) : null}
        {report.matchEvidence ? (
          <Text size="small">Match evidence: {safeText(report.matchEvidence, 300)}</Text>
        ) : null}
        {report.recommendation ? (
          <Text size="small">Recommendation: {RECOMMENDATION_LABELS[report.recommendation] || safeText(report.recommendation, 300)}</Text>
        ) : null}
        {report.confidence ? (
          <Text size="small" color="color.text.subtle">
            Confidence: {CONFIDENCE_LABEL[report.confidence] || safeText(report.confidence, 20)}
          </Text>
        ) : null}

        {report.technical ? (
          <Text size="small">Technical: {safeText(report.technical, 300)}</Text>
        ) : null}
        {report.tactical ? (
          <Text size="small">Tactical: {safeText(report.tactical, 300)}</Text>
        ) : null}
        {report.summary ? (
          <Text size="small">Summary: {safeText(report.summary, 300)}</Text>
        ) : null}
        <Text size="small" color="color.text.subtle">
          Created {formatDate(report.createdAt)}
          {report.submittedAt ? ` · Submitted ${formatDate(report.submittedAt)}` : ""}
        </Text>
      </Stack>
    </Box>
  );
}
