import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import PeopleAcademyWorkspace from "../components/people/PeopleAcademyWorkspace";

/** PeopleAcademy: dedicated operational workspace primary; generic records secondary. */
export default function PeopleAcademyPage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="people-academy"
      title="People & Academy"
      description="Staff lifecycle, leave, onboarding, academy progression and development plans."
      workspace={PeopleAcademyWorkspace}
      {...props}
    />
  );
}
