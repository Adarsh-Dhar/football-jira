import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";
import DemoClubSetup from "../components/shared/DemoClubSetup";

/** Administration: club communications, meetings, documents and SOPs. */
export default function AdministrationPage(props) {
  return (
    <DepartmentPage
      pageId="administration"
      title="Administration"
      description="Club communications, meetings, shared documents and SOPs."
      extra={<DemoClubSetup roles={props.roles ?? []} />}
      {...props}
    />
  );
}
