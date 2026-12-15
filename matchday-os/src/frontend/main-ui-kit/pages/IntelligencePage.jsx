import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Intelligence & Automation: AI briefings, agents, rules and oversight. */
export default function IntelligencePage(props) {
  return (
    <DepartmentPage
      pageId="intelligence"
      title="Intelligence & Automation"
      description="AI operations briefings, agents, automation rules and eligibility oversight."
      {...props}
    />
  );
}
