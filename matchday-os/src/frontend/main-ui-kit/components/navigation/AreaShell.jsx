import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Heading, Inline, SectionMessage, Spinner, Stack, Text, Textfield, xcss } from "@forge/react";

import { PAGE_COMPONENTS } from "../../pages/page-registry";
import SectionRecords from "./SectionRecords";
import MyActions from "./MyActions";
import FixtureCentre from "./FixtureCentre";
import AskAIChat from "../intelligence/AskAIChat";
import Player360 from "../player/Player360";
import { searchClub } from "./global-search";
import {
  AREAS,
  ADMIN_AREA,
  defaultLanding,
  getArea,
  sectionVisible,
  viewVisible,
  visibleAreas,
  visibleSections,
} from "../../workflows/navigation-catalog";

const barStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.100",
});
const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});
const sidebarPaneStyles = xcss({ width: "15rem" });
const contentPaneStyles = xcss({ flexGrow: 1, minWidth: "28rem" });
const aiPaneStyles = xcss({ width: "24rem" });

/**
 * AreaShell is the single navigation layer: five manager destinations in
 * the top bar (plus role-restricted Admin), the active area's sections in
 * the sidebar, global search, and a
 * persistent Matchday AI panel. Sections render the EXISTING page
 * components, so no workflow is reimplemented here.
 *
 * Props:
 *  - nav / onNavigate(areaId, sectionId, viewId?, ctx?) - owned by the shell
 *  - renderers - shell render functions for dashboard/calendar/briefings/
 *    reports/settings/explorer
 */
export default function AreaShell({ nav, onNavigate, roles = [], dashboard = {}, clubEpochRef, renderers = {} }) {
  const [aiOpen, setAiOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(null); // { term, loading, groups }
  const [views, setViews] = useState({}); // remembered view per section
  const landed = useRef(false);

  // Land each role on its most relevant destination once roles load.
  useEffect(() => {
    if (landed.current || !roles.length) return;
    landed.current = true;
    const landing = defaultLanding(roles);
    if (landing !== "home") onNavigate(landing, visibleSections(getArea(landing), roles)[0]?.id);
  }, [roles.join("|")]);

  // A navigation request may name a view (e.g. Fixture Centre).
  useEffect(() => {
    if (nav.viewId) setViews((current) => ({ ...current, [nav.sectionId]: nav.viewId }));
  }, [nav.areaId, nav.sectionId, nav.viewId]);

  const area = getArea(nav.areaId) || AREAS[0];
  const sections = visibleSections(area, roles);
  const section = sections.find((s) => s.id === nav.sectionId) || sections[0];

  async function runSearch() {
    const term = query.trim();
    if (term.length < 2) return;
    setSearch({ term, loading: true, groups: [] });
    const groups = await searchClub(term, roles);
    setSearch({ term, loading: false, groups });
  }

  function open(areaId, sectionId, viewId, ctx) {
    setSearch(null);
    onNavigate(areaId, sectionId, viewId, ctx);
  }

  function renderTarget(target) {
    const common = { roles, clubEpochRef, dashboard };
    switch (target.kind) {
      case "page": {
        const Page = PAGE_COMPONENTS[target.pageId];
        // Context keys let search/actions deep-link into a record:
        // playerId opens Player 360, fixtureId opens the Fixture
        // Centre, targetId opens a candidate profile.
        return Page ? <Page {...common} playerId={nav.ctx?.playerId} fixtureId={nav.ctx?.fixtureId} targetId={nav.ctx?.targetId} /> : <SectionMessage appearance="warning">Unknown page “{target.pageId}”.</SectionMessage>;
      }
      case "records":
        return <SectionRecords title={target.title || section.title} description={target.description || section.description} picks={target.picks} {...common} />;
      case "panel": {
        const render = renderers[target.panel];
        return render ? render() : null;
      }
      case "actions":
        return <MyActions roles={roles} onNavigate={(a, s, v) => open(a, s, v)} />;
      case "player360":
        return <Player360 initialPlayerId={nav.ctx?.playerId} roles={roles} />;
      case "fixture-centre":
        return <FixtureCentre initialFixtureId={nav.ctx?.fixtureId} roles={roles} clubEpochRef={clubEpochRef} onNavigate={(a, s, v, c) => open(a, s, v, c)} />;
      default:
        return null;
    }
  }

  function renderSection() {
    if (!section || !sectionVisible(section, roles)) {
      return (
        <Box xcss={panelStyles}>
          <Stack space="space.100">
            <Text weight="semibold">Section unavailable</Text>
            <Text color="color.text.subtle" size="small">Your club role does not have access to this section. Ask an administrator to grant the required role.</Text>
          </Stack>
        </Box>
      );
    }
    if (section.views) {
      const sectionViews = section.views.filter((v) => viewVisible(v, roles));
      if (!sectionViews.length) return null;
      const activeId = views[section.id] || sectionViews[0].id;
      const view = sectionViews.find((v) => v.id === activeId) || sectionViews[0];
      return (
        <Stack space="space.200">
          {/* A single visible view needs no switcher row. */}
          {sectionViews.length > 1 ? (
            <Inline space="space.100">
              {sectionViews.map((v) => (
                <Button key={v.id} appearance={v.id === view.id ? "primary" : "subtle"} onClick={() => setViews((c) => ({ ...c, [section.id]: v.id }))}>
                  {v.label}
                </Button>
              ))}
            </Inline>
          ) : null}
          {renderTarget({ ...view, title: view.label })}
        </Stack>
      );
    }
    return renderTarget(section);
  }

  function renderSearch() {
    return (
      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading as="h2">Search results for “{search.term}”</Heading>
          <Button appearance="subtle" onClick={() => setSearch(null)}>Close search</Button>
        </Inline>
        {search.loading ? <Spinner size="medium" /> : null}
        {!search.loading && !search.groups.length ? (
          <SectionMessage appearance="information">No authorised records match “{search.term}”.</SectionMessage>
        ) : null}
        {search.groups.map(({ source, hits }) => (
          <Box key={source.id} xcss={panelStyles}>
            <Stack space="space.100">
              <Heading as="h4">{source.label}</Heading>
              {hits.map((item) => (
                <Inline key={item.id} spread="space-between" alignBlock="center">
                  <Stack space="space.025">
                    <Text weight="semibold">{source.labelKeys.map((k) => item[k]).filter(Boolean)[0] || "Record"}</Text>
                    <Text color="color.text.subtle" size="small">{source.subKeys.map((k) => item[k]).filter(Boolean).join(" · ")}</Text>
                  </Stack>
                  <Button
                    appearance="subtle"
                    onClick={() => open(source.go[0], source.go[1], source.go[2], source.ctxKey ? { [source.ctxKey]: item[source.ctxKey] ?? item.id } : {})}
                  >
                    Open
                  </Button>
                </Inline>
              ))}
            </Stack>
          </Box>
        ))}
      </Stack>
    );
  }

  const areas = visibleAreas(roles);
  const adminSections = visibleSections(ADMIN_AREA, roles);
  const showAdmin = adminSections.length > 0;

  return (
    <Stack space="space.200">
      <Box xcss={barStyles}>
        <Stack space="space.100">
          <Inline space="space.100" alignBlock="center" shouldWrap>
            {areas.map((a) => (
              <Button
                key={a.id}
                appearance={a.id === area.id ? "primary" : "subtle"}
                onClick={() => open(a.id, visibleSections(a, roles)[0]?.id)}
              >
                {a.title}
              </Button>
            ))}
            {showAdmin ? (
              <Button appearance={area.id === ADMIN_AREA.id ? "primary" : "subtle"} onClick={() => open(ADMIN_AREA.id, adminSections[0].id)}>
                Admin
              </Button>
            ) : null}
            <Button appearance={aiOpen ? "primary" : "default"} onClick={() => setAiOpen(!aiOpen)}>
              Matchday AI
            </Button>
          </Inline>
          <Inline space="space.100" alignBlock="center">
            <Textfield
              id="matchday-global-search"
              value={query}
              placeholder="Search players, fixtures, staff, contracts, targets, tasks…"
              onChange={(event) => setQuery(event.target.value)}
            />
            <Button appearance="default" isDisabled={query.trim().length < 2} onClick={() => void runSearch()}>Search</Button>
          </Inline>
        </Stack>
      </Box>

      <Inline space="space.200" alignBlock="start" grow="fill">
        <Box xcss={sidebarPaneStyles}>
          <Box xcss={panelStyles}>
            <Stack space="space.100">
              <Heading as="h3">{area.title}</Heading>
              {sections.map((s) => (
                <Button
                  key={s.id}
                  appearance={section && s.id === section.id && !search ? "primary" : "subtle"}
                  onClick={() => open(area.id, s.id)}
                >
                  {s.title}
                </Button>
              ))}
              {!sections.length ? <Text color="color.text.subtle" size="small">No sections are available for your role.</Text> : null}
            </Stack>
          </Box>
        </Box>
        <Box xcss={contentPaneStyles}>
          {search ? renderSearch() : (
            // No key here on purpose: forcing a remount on every
            // navigation destroyed in-progress form state. Sections
            // that need isolation key themselves; drafts are preserved
            // by the shared draft store (see shared/draft-store.js).
            <Stack space="space.100">
              {renderSection()}
            </Stack>
          )}
        </Box>
        {aiOpen ? (
          <Box xcss={aiPaneStyles}>
            <Stack space="space.100">
              <Text color="color.text.subtle" size="small">Context: {area.title} › {section?.title || "—"}</Text>
              <AskAIChat />
              <SectionMessage appearance="information">
                Proposed actions still require human approval in My Actions or Intelligence.
              </SectionMessage>
            </Stack>
          </Box>
        ) : null}
      </Inline>
    </Stack>
  );
}
