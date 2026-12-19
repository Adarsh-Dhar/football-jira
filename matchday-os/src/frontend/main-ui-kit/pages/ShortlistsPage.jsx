import React from "react";

import ShortlistsWorkspace from "../components/recruitment/ShortlistsWorkspace";

/**
 * SCOUT DESK Shortlists destination (Phase 7): shortlists with real
 * player membership and report-based comparison, on the existing
 * recruitment shortlists/targets/scouting-reports APIs.
 */
export default function ShortlistsPage(props) {
  return <ShortlistsWorkspace roles={props.roles || []} />;
}
