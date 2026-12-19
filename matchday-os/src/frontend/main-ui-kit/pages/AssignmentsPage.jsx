import React from "react";

import AssignmentsWorkspace from "../components/recruitment/AssignmentsWorkspace";

/**
 * SCOUT DESK Assignments destination: the scout task workspace with
 * "My assignments" (records booked to the caller's linked staff
 * account) and "All assignments" views.
 */
export default function AssignmentsPage(props) {
  return <AssignmentsWorkspace roles={props.roles || []} />;
}
