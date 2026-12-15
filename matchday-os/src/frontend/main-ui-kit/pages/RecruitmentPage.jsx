import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Recruitment & Scouting: assignments, reports, shortlists, trials and approvals. */
export default function RecruitmentPage(props) {
  return (
    <DepartmentPage
      pageId="recruitment"
      title="Recruitment & Scouting"
      description="Scouting assignments, reports, shortlists and trial pipeline."
      {...props}
    />
  );
}
