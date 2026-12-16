import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import ClubOperationsWorkspace from "../components/club-operations/ClubOperationsWorkspace";

/** ClubOperations: dedicated operational workspace primary; generic records secondary. */
export default function ClubOperationsPage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="club-operations"
      title="Club Operations"
      description="Travel, facilities, kit, matchday operations and catering."
      workspace={ClubOperationsWorkspace}
      {...props}
    />
  );
}
