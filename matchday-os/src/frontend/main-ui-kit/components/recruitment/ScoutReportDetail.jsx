import React from "react";
import { Box, Inline, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import { formatDate, safeText } from "../shared/text";

/**
 * ScoutReportDetail renders one scouting report: the technical,
 * tactical and summary write-ups captured by the scout, plus its
 * lifecycle status. Used inside the candidate profile.
 */
export default function ScoutReportDetail({ report }) {
  return (
    <Box>
      <Stack space="space.100">
        <Inline spread="space-between" alignBlock="center">
          <Text size="small" weight="semibold">
            {safeText(report.title, 60)}
          </Text>
          <StatusBadge status={report.status} />
        </Inline>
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
        </Text>
      </Stack>
    </Box>
  );
}
