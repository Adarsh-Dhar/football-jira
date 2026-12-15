import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/**
 * Medical & Rehabilitation: injury cases, assessments, treatment
 * and rehab progression, return-to-training and medical clearance -
 * full working sections, not read-only panels.
 */
export default function MedicalPage(props) {
  return (
    <DepartmentPage
      pageId="medical"
      title="Medical & Rehabilitation"
      description="Injury cases, treatment and rehab progression, return-to-training and medical clearance."
      {...props}
    />
  );
}
