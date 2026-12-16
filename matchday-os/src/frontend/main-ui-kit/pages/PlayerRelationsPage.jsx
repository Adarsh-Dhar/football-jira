import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import PlayerRelationsWorkspace from "../components/relations/PlayerRelationsWorkspace";

/** PlayerRelations: dedicated operational workspace primary; generic records secondary. */
export default function PlayerRelationsPage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="player-relations"
      title="Player Relations"
      description="Player meetings, feedback, concerns, grievances and welfare."
      workspace={PlayerRelationsWorkspace}
      {...props}
    />
  );
}
