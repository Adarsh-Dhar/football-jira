import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** People & Academy: staff lifecycle, academy squads, coaches and youth fixtures. */
export default function PeopleAcademyPage(props) {
  return (
    <DepartmentPage
      pageId="people-academy"
      title="People & Academy"
      description="Academy squads, age-group teams, coaches and youth fixtures."
      {...props}
    />
  );
}
