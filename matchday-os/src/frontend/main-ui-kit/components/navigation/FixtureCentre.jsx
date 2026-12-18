import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Heading, Inline, SectionMessage, Select, Stack, Text } from "@forge/react";

import StatusBadge from "../shared/StatusBadge";
import SectionRecords from "./SectionRecords";
import MatchweekWorkspace from "../matchweek/MatchweekWorkspace";
import TeamSelectionBoard from "../selection/TeamSelectionBoard";
import TacticalWorkspace from "../tactical/TacticalWorkspace";
import MatchdayOperationsBoard from "../club-operations/MatchdayOperationsBoard";
import TravelPlanner from "../club-operations/TravelPlanner";
import KitInventoryBoard from "../club-operations/KitInventoryBoard";
import CateringWorkspace from "../club-operations/CateringWorkspace";
import { LoadingOrError, Panel, formatDate, safeText, softPanelStyles, useApiList } from "../shared/ui";
import { canSeePage, canSeeRecordsTab } from "../../workflows/permissions";

const FIXTURES = "/modules/fixture-matchweek-manager/fixtures";
const MATCHDAY_SQUADS = "/modules/fixture-matchweek-manager/matchday-squads";
const MATCHWEEKS = "/modules/fixture-matchweek-manager/matchweeks";
const MATCHWEEK_TASKS = "/modules/fixture-matchweek-manager/matchweek-tasks";
const MATCH_REPORTS = "/modules/fixture-matchweek-manager/match-reports";
const MATCH_SUMMARIES = "/modules/player-performance-sports-science/match-summaries";
const GAME_PLANS = "/modules/tactical-strategy-decision-management/game-plans";

// Generic record management for every matchday-related module. These
// are the same curated resources the old sidebar sections exposed;
// create/edit/approve actions remain permission-gated per record.
const RECORDS_PICKS = [
  "fixture-matchweek-manager/*",
  "tactical-strategy-decision-management/*",
  "matchday-operations-incident-centre/*",
  "travel-logistics-management/*",
  "travel-accommodation-relocation/*",
  "kit-equipment-management/*",
  "nutrition-catering-management/*",
];

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "team", label: "Team" },
  { id: "tactics", label: "Tactics" },
  { id: "preparation", label: "Preparation" },
  { id: "operations", label: "Operations" },
  { id: "report", label: "Report" },
  { id: "records", label: "Records" },
];

/** Normalise whatever id shape arrives (string, uuid object, number). */
function normId(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

/** Fixture linkage is stored as fixtureId; tolerate snake_case too. */
function fixtureRef(item) {
  return normId(item?.fixtureId ?? item?.fixture_id);
}

function fixtureOptions(fixtures) {
  const today = new Date().toISOString().slice(0, 10);
  const kickoffDay = (f) => String(f.kickoffAt ?? "").slice(0, 10);
  const decorate = fixtures
    .filter((f) => ["scheduled", "postponed"].includes(f.status))
    .map((f) => ({
      fixture: f,
      label: `${safeText(f.opponent || f.competitionName || "Fixture", 40)} · ${formatDate(f.kickoffAt)}`,
      value: f.id,
    }));
  const upcoming = decorate
    .filter((o) => kickoffDay(o.fixture) >= today)
    .sort((a, b) => String(a.fixture.kickoffAt).localeCompare(String(b.fixture.kickoffAt)));
  const past = decorate
    .filter((o) => kickoffDay(o.fixture) < today)
    .sort((a, b) => String(b.fixture.kickoffAt).localeCompare(String(a.fixture.kickoffAt)));
  return [...upcoming, ...past].map(({ label, value }) => ({ label, value }));
}

/** Small count tile used on the Overview tab. */
function CountTile({ label, value, loading }) {
  return (
    <Box xcss={{ ...softPanelStyles, flexGrow: 1, minWidth: "120px" }}>
      <Text size="small" color="color.text.subtle">{label}</Text>
      <Heading as="h4">{loading ? "…" : value}</Heading>
    </Box>
  );
}

function FixtureReport({ fixtureId, roles }) {
  const reports = useApiList(`${MATCH_REPORTS}?fixtureId=${encodeURIComponent(fixtureId)}`, {
    enabled: Boolean(fixtureId) && canSeePage("matchweek", roles),
  });
  const summaries = useApiList(MATCH_SUMMARIES, {
    enabled: Boolean(fixtureId) && canSeePage("performance", roles),
    pageSize: 200,
  });
  const reportRows = reports.items.filter((r) => fixtureRef(r) === fixtureId);
  const summaryRows = summaries.items.filter((s) => fixtureRef(s) === fixtureId);

  return (
    <Stack space="space.200">
      <Panel title="Match report" subtitle="Result and report for this fixture.">
        <LoadingOrError loading={reports.loading} error={reports.error} />
        {!reports.loading && !reportRows.length ? (
          <Text color="color.text.subtle" size="small">No match report recorded for this fixture yet.</Text>
        ) : (
          <Stack space="space.100">
            {reportRows.map((r) => (
              <Box key={r.id} xcss={softPanelStyles}>
                <Inline spread="space-between" alignBlock="center">
                  <Stack space="space.025">
                    <Text weight="semibold">{safeText(r.score || r.title || "Match report", 60)}</Text>
                    {r.summary ? <Text size="small" color="color.text.subtle">{safeText(r.summary, 140)}</Text> : null}
                  </Stack>
                  <StatusBadge status={r.status} />
                </Inline>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>
      <Panel title="Player match summaries" subtitle="Per-player performance summaries for this fixture.">
        <LoadingOrError loading={summaries.loading} error={summaries.error} />
        {!summaries.loading && !summaryRows.length ? (
          <Text color="color.text.subtle" size="small">No player match summaries for this fixture.</Text>
        ) : (
          <Stack space="space.100">
            {summaryRows.slice(0, 25).map((s) => (
              <Inline key={s.id} spread="space-between" alignBlock="center">
                <Text size="small">{safeText(s.playerName || s.summaryRef || "Player summary", 80)}</Text>
                {s.status ? <StatusBadge status={s.status} /> : null}
              </Inline>
            ))}
          </Stack>
        )}
      </Panel>
    </Stack>
  );
}

/**
 * Fixture Centre is the integrated Match Centre: pick ONE fixture and
 * work through overview, team selection, tactics, preparation,
 * operations and the match report without losing the fixture context.
 * The same fixture id is passed into every child workspace.
 */
export default function FixtureCentre({ initialFixtureId, roles = [], clubEpochRef, onNavigate }) {
  const fixtures = useApiList(FIXTURES, { pageSize: 100 });
  // Fixture ids are normalised to strings everywhere so a uuid from
  // search/context and a uuid from the list always compare equal.
  const [fixtureId, setFixtureId] = useState(normId(initialFixtureId));
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    const next = normId(initialFixtureId);
    if (next && next !== fixtureId) {
      setFixtureId(next);
      setTab("overview");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFixtureId]);

  const options = useMemo(() => fixtureOptions(fixtures.items), [fixtures.items]);
  const fixture = fixtures.items.find((f) => normId(f.id) === fixtureId);

  // Overview counts: cheap filtered list calls, all keyed on fixtureId.
  const squads = useApiList(
    `${MATCHDAY_SQUADS}?fixtureId=${encodeURIComponent(fixtureId)}`,
    { enabled: Boolean(fixtureId) && canSeePage("matchweek", roles) },
  );
  const matchweeks = useApiList(MATCHWEEKS, {
    enabled: Boolean(fixtureId) && canSeePage("matchweek", roles),
    pageSize: 100,
  });
  // Tasks key on matchweekId, not fixtureId: resolve the fixture's
  // matchweek from its kickoff date (same rule as MatchweekWorkspace).
  const matchweek = useMemo(() => {
    if (!fixture?.kickoffAt) return null;
    const kickoffDate = String(fixture.kickoffAt).slice(0, 10);
    return (
      matchweeks.items.find(
        (m) => m.startsOn && m.endsOn && m.startsOn <= kickoffDate && kickoffDate <= m.endsOn,
      ) ?? null
    );
  }, [fixture, matchweeks.items]);
  const tasks = useApiList(
    matchweek ? `${MATCHWEEK_TASKS}?matchweekId=${encodeURIComponent(matchweek.id)}` : "",
    { enabled: Boolean(matchweek) && canSeePage("matchweek", roles) },
  );
  const gamePlans = useApiList(GAME_PLANS, {
    enabled: Boolean(fixtureId) && canSeePage("tactical", roles),
    pageSize: 200,
  });

  const squadRows = squads.items.filter((s) => fixtureRef(s) === fixtureId);
  const taskRows = tasks.items;
  const planRows = gamePlans.items.filter((p) => fixtureRef(p) === fixtureId);
  const openTasks = taskRows.filter((t) => !["done", "completed", "cancelled"].includes(String(t.status || "").toLowerCase()));

  const tabs = TABS.filter((t) => {
    if (t.id === "team" || t.id === "preparation" || t.id === "report" || t.id === "overview") return canSeePage("matchweek", roles);
    if (t.id === "tactics") return canSeePage("tactical", roles) || canSeePage("matchweek", roles);
    if (t.id === "operations") return canSeePage("club-operations", roles) || canSeePage("matchweek", roles);
    // Generic record browsing is an administrator tool everywhere.
    if (t.id === "records") return canSeeRecordsTab(roles);
    return true;
  });
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "overview";

  return (
    <Stack space="space.200">
      <Panel title="Match Centre" subtitle="One fixture: squad, tactics, preparation, operations and report.">
        <LoadingOrError loading={fixtures.loading} error={fixtures.error} />
        <Select
          id="fixture-centre-select"
          placeholder="Choose a fixture"
          options={options}
          value={options.find((o) => normId(o.value) === fixtureId) || undefined}
          onChange={(option) => {
            setFixtureId(normId(option?.value));
            setTab("overview");
          }}
        />
      </Panel>

      {!fixtureId ? (
        <SectionMessage appearance="information">Choose a fixture to open its match centre.</SectionMessage>
      ) : (
        <>
          {fixture ? (
            <Box xcss={softPanelStyles}>
              <Inline spread="space-between" alignBlock="center">
                <Stack space="space.025">
                  <Text weight="semibold">
                    {safeText(fixture.opponent || "Fixture", 60)} {fixture.homeAway ? `(${fixture.homeAway})` : ""}
                  </Text>
                  <Text color="color.text.subtle" size="small">
                    {formatDate(fixture.kickoffAt)}
                    {fixture.venue ? ` · ${fixture.venue}` : ""}
                    {fixture.competitionName ? ` · ${safeText(fixture.competitionName, 40)}` : ""}
                  </Text>
                </Stack>
                <StatusBadge status={fixture.status} />
              </Inline>
            </Box>
          ) : null}

          <Inline space="space.100" shouldWrap>
            {tabs.map((t) => (
              <Button
                key={t.id}
                appearance={t.id === activeTab ? "primary" : "subtle"}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </Inline>

          {activeTab === "overview" ? (
            <Stack space="space.200">
              <Panel title="Readiness" subtitle="Connected records for this fixture.">
                <Inline shouldWrap space="space.150">
                  <CountTile label="Matchday squad" value={squadRows.length} loading={squads.loading} />
                  <CountTile label="Open tasks" value={openTasks.length} loading={tasks.loading} />
                  <CountTile label="Game plans" value={planRows.length} loading={gamePlans.loading} />
                </Inline>
                <Text size="small" color="color.text.subtle">
                  Use the Team, Tactics, Preparation, Operations and Report tabs to work this fixture end to end.
                </Text>
              </Panel>
            </Stack>
          ) : null}

          {activeTab === "team" ? (
            <TeamSelectionBoard
              roles={roles}
              fixtureId={fixtureId}
              onFixtureChange={(value) => setFixtureId(normId(value))}
            />
          ) : null}

          {activeTab === "tactics" ? (
            <Stack space="space.200">
              <TacticalWorkspace fixtureId={fixtureId} />
              {canSeePage("tactical", roles) ? null : (
                <SectionMessage appearance="information">
                  Game plans and lineups are shown for this fixture; opposition analysis records are under Records.
                </SectionMessage>
              )}
            </Stack>
          ) : null}

          {activeTab === "preparation" ? (
            <MatchweekWorkspace
              roles={roles}
              fixtureId={fixtureId}
              onFixtureChange={(value) => setFixtureId(normId(value))}
            />
          ) : null}

          {activeTab === "operations" ? (
            <Stack space="space.200">
              <MatchdayOperationsBoard fixtureId={fixtureId} />
              <KitInventoryBoard fixtureId={fixtureId} />
              <CateringWorkspace fixtureId={fixtureId} />
              <TravelPlanner fixture={fixture} fixtureId={fixtureId} fixtureLoading={fixtures.loading} />
            </Stack>
          ) : null}

          {activeTab === "report" ? (
            <FixtureReport fixtureId={fixtureId} roles={roles} />
          ) : null}

          {activeTab === "records" ? (
            <SectionRecords
              title="Matchday records"
              description="Fixtures, matchweeks, tasks, squads, reports, tactics, travel, kit and catering records."
              picks={RECORDS_PICKS}
              roles={roles}
              clubEpochRef={clubEpochRef}
            />
          ) : null}
        </>
      )}
    </Stack>
  );
}
