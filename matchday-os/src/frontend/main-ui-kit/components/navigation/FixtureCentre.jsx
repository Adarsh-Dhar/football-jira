import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Inline, Lozenge, SectionMessage, Select, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import { LoadingOrError, Panel, formatDate, safeText, softPanelStyles, useApiList } from "../shared/ui";
import { canSeePage } from "../../workflows/permissions";

const FIXTURES = "/modules/fixture-matchweek-manager/fixtures";

// Records that hang off a fixture, each opened in the section that
// owns it. Counts only include rows whose fixtureId matches.
const LINKS = [
  { label: "Squad & eligibility", path: "/modules/fixture-matchweek-manager/matchday-squads", access: "matchweek", go: ["matchday", "match-centre", "eligibility"] },
  { label: "Matchweek tasks", path: "/modules/fixture-matchweek-manager/matchweek-tasks", access: "matchweek", go: ["matchday", "match-centre", "matchweek"] },
  { label: "Tactical game plans", path: "/modules/tactical-strategy-decision-management/game-plans", access: "tactical", go: ["matchday", "tactics"] },
  { label: "Matchday plans", path: "/modules/matchday-operations-incident-centre/matchday-plans", access: "club-operations", go: ["matchday", "operations", "matchday-ops"] },
  { label: "Kit plans", path: "/modules/kit-equipment-management/matchday-kit-plans", access: "club-operations", go: ["matchday", "operations", "kit-catering"] },
  { label: "Matchday catering", path: "/modules/nutrition-catering-management/matchday-catering", access: "club-operations", go: ["matchday", "operations", "kit-catering"] },
  { label: "Match report", path: "/modules/fixture-matchweek-manager/match-reports", access: "matchweek", go: ["matchday", "reports"] },
];

function LinkRow({ link, fixtureId, roles, onNavigate }) {
  const allowed = canSeePage(link.access, roles);
  const list = useApiList(`${link.path}?fixtureId=${encodeURIComponent(fixtureId)}`, { enabled: allowed && Boolean(fixtureId), pageSize: 100 });
  const linked = list.items.filter((item) => item.fixtureId === fixtureId);
  return (
    <Inline spread="space-between" alignBlock="center">
      <Text>{link.label}</Text>
      <Inline space="space.100" alignBlock="center">
        <Lozenge appearance={linked.length ? "success" : "default"}>
          {!allowed ? "No access" : list.loading ? "…" : list.error ? "n/a" : `${linked.length}`}
        </Lozenge>
        <Button appearance="subtle" isDisabled={!allowed} onClick={() => onNavigate(...link.go)}>Open</Button>
      </Inline>
    </Inline>
  );
}

/**
 * Fixture Centre: one place to see everything tied to a fixture. It
 * links to the existing sections instead of duplicating records.
 */
export default function FixtureCentre({ initialFixtureId, roles = [], onNavigate }) {
  const fixtures = useApiList(FIXTURES, { pageSize: 100 });
  const [fixtureId, setFixtureId] = useState(initialFixtureId || "");

  useEffect(() => {
    if (initialFixtureId) setFixtureId(initialFixtureId);
  }, [initialFixtureId]);

  const options = useMemo(
    () => fixtures.items.map((f) => ({
      label: `${safeText(f.opponent || f.competitionName || "Fixture", 40)} · ${formatDate(f.kickoffAt)}`,
      value: f.id,
    })),
    [fixtures.items],
  );
  const fixture = fixtures.items.find((f) => f.id === fixtureId);

  return (
    <Stack space="space.200">
      <Panel title="Fixture Centre" subtitle="Squad, tactics, preparation, operations and report for one fixture.">
        <LoadingOrError loading={fixtures.loading} error={fixtures.error} />
        <Select
          id="fixture-centre-select"
          placeholder="Choose a fixture"
          options={options}
          value={options.find((o) => o.value === fixtureId) || undefined}
          onChange={(option) => setFixtureId(option?.value || "")}
        />
      </Panel>
      {!fixtureId ? (
        <SectionMessage appearance="information">Choose a fixture to see its connected records.</SectionMessage>
      ) : (
        <>
          {fixture ? (
            <Box xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Stack space="space.025">
                  <Text weight="semibold">{safeText(fixture.opponent || "Fixture", 60)} {fixture.homeAway ? `(${fixture.homeAway})` : ""}</Text>
                  <Text color="color.text.subtle" size="small">
                    {formatDate(fixture.kickoffAt)}{fixture.venue ? ` · ${fixture.venue}` : ""}
                  </Text>
                </Stack>
                <StatusBadge status={fixture.status} />
              </Inline>
            </Box>
          ) : null}
          <Panel title="Connected records" subtitle="Counts of records linked to this fixture.">
            <Stack space="space.100">
              {LINKS.map((link) => (
                <LinkRow key={link.label} link={link} fixtureId={fixtureId} roles={roles} onNavigate={onNavigate} />
              ))}
            </Stack>
          </Panel>
        </>
      )}
    </Stack>
  );
}
