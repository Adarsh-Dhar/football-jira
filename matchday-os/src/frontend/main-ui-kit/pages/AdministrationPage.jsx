import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Administration: club communications, meetings, documents and SOPs. */
export default function AdministrationPage(props) {
  return (
    <DepartmentPage
      pageId="administration"
      title="Administration"
      description="Club communications, meetings, shared documents and SOPs."
      {...props}
    />
  );
}
