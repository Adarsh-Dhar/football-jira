import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Performance: GPS imports, training load, workload alerts, fitness and recovery. */
export default function PerformancePage(props) {
  return (
    <DepartmentPage
      pageId="performance"
      title="Performance"
      description="GPS imports, training load, workload alerts and fitness testing."
      {...props}
    />
  );
}
