import React, { useState } from "react";
import { Button, Inline, Stack } from "@forge/react";

import AthleteMapping from "./AthleteMapping";
import FitnessTestingPanel from "./FitnessTestingPanel";
import GPSImportWizard from "./GPSImportWizard";
import WorkloadDashboard from "./WorkloadDashboard";

const VIEWS = [
  { id: "dashboard", label: "Workload dashboard" },
  { id: "import", label: "GPS import" },
  { id: "mappings", label: "Athlete mapping" },
  { id: "fitness", label: "Fitness testing" },
];

/**
 * PerformanceWorkspace is the primary Performance screen: real
 * GPS-imported measurements on the workload dashboard, the
 * CSV import pipeline, athlete mappings and fitness testing.
 * Generic resource records remain available via the page's
 * secondary tab.
 */
export default function PerformanceWorkspace() {
  const [view, setView] = useState("dashboard");

  return (
    <Stack space="space.200">
      <Inline space="space.100">
        {VIEWS.map((v) => (
          <Button
            key={v.id}
            appearance={view === v.id ? "primary" : "subtle"}
            onClick={() => setView(v.id)}
          >
            {v.label}
          </Button>
        ))}
      </Inline>

      {view === "dashboard" ? <WorkloadDashboard /> : null}
      {view === "import" ? <GPSImportWizard /> : null}
      {view === "mappings" ? <AthleteMapping /> : null}
      {view === "fitness" ? <FitnessTestingPanel /> : null}
    </Stack>
  );
}
