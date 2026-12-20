import React, { useMemo, useState } from "react";
import { Box, Button, Inline, SectionMessage, Stack, Text, xcss } from "@forge/react";

import {
  LoadingOrError,
  Panel,
  formatDate,
  safeText,
  softPanelStyles,
} from "../shared/ui";
import { apiRequest } from "../../api";
import { useApiResource } from "./player-panels-hooks";

const BASE = "/modules/recruitment-scouting-talent-identification";

const CATEGORIES = [
  {
    id: "attacking",
    label: "Attacking",
    fields: [
      ["appearances", "Apps"],
      ["starts", "Starts"],
      ["minutes", "Minutes"],
      ["goals", "Goals"],
      ["assists", "Assists"],
      ["shots", "Shots"],
      ["shotsOnTarget", "Shots on target"],
      ["penaltyScored", "Pens scored"],
      ["penaltyMissed", "Pens missed"],
      ["penaltyWon", "Pens won"],
    ],
  },
  {
    id: "passing",
    label: "Passing",
    fields: [
      ["passes", "Passes"],
      ["passAccuracy", "Pass accuracy %"],
      ["keyPasses", "Key passes"],
    ],
  },
  {
    id: "defending",
    label: "Defending",
    fields: [
      ["tackles", "Tackles"],
      ["interceptions", "Interceptions"],
      ["blocks", "Blocks"],
      ["duelsWon", "Duels won"],
      ["duelsTotal", "Duels"],
      ["yellowCards", "Yellow cards"],
      ["yellowRedCards", "Second yellows"],
      ["redCards", "Red cards"],
    ],
  },
  {
    id: "possession",
    label: "Possession",
    fields: [
      ["dribbleAttempts", "Dribbles"],
      ["dribbleSuccess", "Successful dribbles"],
      ["foulsCommitted", "Fouls committed"],
      ["foulsDrawn", "Fouls drawn"],
    ],
  },
  {
    id: "goalkeeping",
    label: "Goalkeeping",
    fields: [
      ["saves", "Saves"],
      ["goalsConceded", "Goals conceded"],
      ["penaltySaved", "Pens saved"],
    ],
  },
  {
    id: "squad",
    label: "Squad usage",
    fields: [
      ["rating", "Rating"],
      ["substitutesIn", "Came on"],
      ["substitutesOut", "Subbed off"],
      ["bench", "Bench appearances"],
    ],
  },
];

function statValue(stat, key) {
  const v = stat?.[key];
  return v === null || v === undefined ? "—" : String(v);
}

/**
 * PlayerStatisticsPanel shows provider-supplied match statistics
 * for a recruit target, grouped by competition and season with
 * explicit source attribution. It never blends statistics across
 * competitions or seasons without labelling them, and shows an
 * honest empty state when no provider is configured or the player
 * has no coverage.
 */
export default function PlayerStatisticsPanel({ target }) {
  const [category, setCategory] = useState("attacking");
  const { data, loading, error, reload } = useApiResource(
    target?.id ? `${BASE}/targets/${encodeURIComponent(target.id)}/statistics` : null,
  );

  const payload = data?.data ?? data;
  const stats = Array.isArray(payload?.providerStatistics)
    ? payload.providerStatistics
    : [];

  // Group by competition + season so values from unrelated leagues
  // are never averaged or silently mixed.
  const groups = useMemo(() => {
    const map = new Map();
    for (const s of stats) {
      const key = `${s.competitionName ?? "Unknown competition"}|${s.season ?? ""}`;
      if (!map.has(key)) {
        map.set(key, {
          competition: s.competitionName ?? "Unknown competition",
          season: s.season ?? "",
          team: s.teamName ?? "",
          provider: s.provider ?? payload?.externalProvider ?? "",
          sourceAttribution: s.sourceAttribution ?? "",
          fetchedAt: s.fetchedAt ?? "",
          rows: [],
        });
      }
      map.get(key).rows.push(s);
    }
    return [...map.values()];
  }, [stats, payload?.externalProvider]);

  const cat = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  return (
    <Panel
      title="Statistics"
      subtitle="Provider match statistics, kept separate from scout ratings and GPS measurements."
    >
      <LoadingOrError loading={loading} error={error} />
      {payload && payload.providerConfigured === false ? (
        <SectionMessage appearance="information">
          No external statistics provider is configured. Statistics will
          appear here once a provider is set up and the player has been
          linked through external search.
        </SectionMessage>
      ) : null}
      {!loading && !error && stats.length === 0 ? (
        <Text size="small" color="color.text.subtle">
          {payload?.externalProvider
            ? `No ${payload.externalProvider} statistics on record for this player.`
            : "No provider statistics available for this player."}
        </Text>
      ) : null}

      {stats.length ? (
        <>
          <Inline shouldWrap space="space.050">
            {CATEGORIES.map((c) => (
              <Button
                key={c.id}
                appearance={category === c.id ? "primary" : "subtle"}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </Button>
            ))}
          </Inline>
          <Stack space="space.150">
            {groups.map((g) => (
              <Box key={`${g.competition}-${g.season}`} xcss={softPanelStyles}>
                <Stack space="space.050">
                  <Inline spread="space-between" alignBlock="center" shouldWrap>
                    <Text size="small" weight="semibold">
                      {safeText(g.competition, 80)}
                      {g.season ? ` · ${g.season}` : ""}
                      {g.team ? ` · ${safeText(g.team, 60)}` : ""}
                    </Text>
                    <Text size="small" color="color.text.subtle">
                      {g.provider}
                      {g.fetchedAt ? ` · updated ${formatDate(g.fetchedAt)}` : ""}
                    </Text>
                  </Inline>
                  {g.sourceAttribution ? (
                    <Text size="small" color="color.text.subtle">
                      Source: {g.sourceAttribution}
                    </Text>
                  ) : null}
                  {g.rows.map((s, i) => (
                    <Box key={i}>
                      <Inline shouldWrap space="space.100">
                        {cat.fields.map(([key, label]) => (
                          <Box key={key} xcss={{ minWidth: "90px" }}>
                            <Text size="small" color="color.text.subtle">
                              {label}
                            </Text>
                            <Text size="small">{statValue(s, key)}</Text>
                          </Box>
                        ))}
                      </Inline>
                    </Box>
                  ))}
                </Stack>
              </Box>
            ))}
          </Stack>
          <Text size="small" color="color.text.subtle">
            Statistics are reported per competition and season by the
            provider. Values are never averaged across competitions.
          </Text>
        </>
      ) : null}
    </Panel>
  );
}
