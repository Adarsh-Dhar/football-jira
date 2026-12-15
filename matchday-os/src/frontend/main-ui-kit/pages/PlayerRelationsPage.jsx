import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Player Relations: meetings, feedback, concerns, mentoring and welfare. */
export default function PlayerRelationsPage(props) {
  return (
    <DepartmentPage
      pageId="player-relations"
      title="Player Relations"
      description="Player meetings, feedback sessions, concerns and mentoring programmes."
      {...props}
    />
  );
}
