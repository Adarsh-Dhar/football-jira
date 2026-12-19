import React from "react";

import ReportsWorkspace from "../components/recruitment/ReportsWorkspace";

/**
 * SCOUT DESK Reports destination: structured scouting evaluations
 * the caller may see, with draft editing and submission.
 */
export default function ReportsPage(props) {
  return <ReportsWorkspace roles={props.roles || []} />;
}
