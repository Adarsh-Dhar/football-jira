import React, { useEffect, useRef, useState } from "react";
import { Box, Button, Inline, SectionMessage, Stack, Text, xcss } from "@forge/react";

import { PAGE_COMPONENTS } from "../../pages/page-registry";
import SectionRecords from "./SectionRecords";
import MyActions from "./MyActions";
import FixtureCentre from "./FixtureCentre";
import Player360 from "../player/Player360";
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

/**
 * AreaShell is the single navigation layer for MATCHDAY CONTROL:
 * the operational destinations in the top bar (Matches, Action
 * Queue) plus the role-restricted Configuration destination. Each
 * destination has exactly one section, so there is no sidebar -
 * the top bar IS the navigation. Sections render the EXISTING
 * page components and record hubs, so no workflow is
 * reimplemented here.
 *
 * Props:
 *  - nav / onNavigate(areaId, sectionId, viewId?, ctx?) - owned by the shell
 *  - renderers - shell render functions for dashboard/calendar/briefings/
 *    reports/settings/explorer
 */
export default function AreaShell({ nav, onNavigate, roles = [], dashboard = {}, clubEpochRef, renderers = {} }) {
  const [views, setViews] = useState({}); // remembered view per section
  const landed = useRef(false);

  // Land each role on its most relevant destination once roles load.
  useEffect(() => {
    if (landed.current || !roles.length) return;
    landed.current = true;
    const landing = defaultLanding(roles);
    if (landing !== nav.areaId) {
      onNavigate(landing, visibleSections(getArea(landing), roles)[0]?.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roles.join("|")]);

  // A navigation request may name a view (e.g. Fixture Centre).
  useEffect(() => {
    if (nav.viewId) setViews((current) => ({ ...current, [nav.sectionId]: nav.viewId }));
  }, [nav.areaId, nav.sectionId, nav.viewId]);

  const area = getArea(nav.areaId) || AREAS[0];
  const sections = visibleSections(area, roles);
  const section = sections.find((s) => s.id === nav.sectionId) || sections[0];

  function open(areaId, sectionId, viewId, ctx) {
    onNavigate(areaId, sectionId, viewId, ctx);
  }

  function renderTarget(target) {
    const common = { roles, clubEpochRef, dashboard };
    switch (target.kind) {
      case "page": {
        const Page = PAGE_COMPONENTS[target.pageId];
        // Context keys let actions deep-link into a record:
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

  const areas = visibleAreas(roles);
  const adminSections = visibleSections(ADMIN_AREA, roles);
  const showAdmin = adminSections.length > 0;

  return (
    <Stack space="space.200">
      <Box xcss={barStyles}>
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
              {ADMIN_AREA.title}
            </Button>
          ) : null}
        </Inline>
      </Box>

      {/* No key here on purpose: forcing a remount on every
          navigation destroyed in-progress form state. Sections
          that need isolation key themselves; drafts are preserved
          by the shared draft store (see shared/draft-store.js). */}
      <Stack space="space.100">
        {renderSection()}
      </Stack>
    </Stack>
  );
}
