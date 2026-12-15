import React from "react";
import DomainPage from "../components/domain/DomainPage";

const PERF = "/modules/player-performance-sports-science";

/** Performance: GPS load, workload alerts, fitness testing. */
export default function PerformancePage(props) {
  return (
    <DomainPage
      pageId="performance"
      title="Performance"
      description="GPS imports, training load, workload alerts and fitness testing."
      panels={[
        {
          title: "GPS imports",
          path: `${PERF}/gps-imports?pageSize=25`,
          columns: [
            { key: "source", label: "Source" },
            { key: "sessionRef", label: "Session" },
            { key: "importedAt", label: "Imported" },
          ],
        },
        {
          title: "Training loads",
          path: `${PERF}/training-loads?pageSize=25`,
          columns: [
            { key: "loadValue", label: "Load" },
            { key: "loadUnit", label: "Unit" },
            { key: "loadDate", label: "Date" },
          ],
        },
        {
          title: "Workload alerts",
          path: `${PERF}/workload-alerts?pageSize=25`,
          columns: [
            { key: "alertType", label: "Alert" },
            { key: "raisedAt", label: "Raised" },
          ],
        },
        {
          title: "Fitness tests",
          path: `${PERF}/fitness-tests?pageSize=25`,
          columns: [
            { key: "testName", label: "Test" },
            { key: "scheduledOn", label: "Scheduled" },
          ],
        },
        {
          title: "Recovery activities",
          path: `${PERF}/recovery-activities?pageSize=25`,
          columns: [
            { key: "activity", label: "Activity" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
        },
        {
          title: "Match summaries",
          path: `${PERF}/match-summaries?pageSize=25`,
          columns: [
            { key: "summaryRef", label: "Summary" },
            { key: "fixtureId", label: "Fixture" },
          ],
        },
      ]}
      {...props}
    />
  );
}
