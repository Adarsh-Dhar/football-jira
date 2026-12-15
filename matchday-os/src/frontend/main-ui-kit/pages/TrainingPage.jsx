import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Training: sessions, session plans, drill library, attendance, groups and programmes. */
export default function TrainingPage(props) {
  return (
    <DepartmentPage
      pageId="training"
      title="Training"
      description="Session builder overview, drill library, attendance and training groups."
      {...props}
    />
  );
}
