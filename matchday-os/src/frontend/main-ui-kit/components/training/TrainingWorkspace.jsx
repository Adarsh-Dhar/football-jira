import React, { useState } from "react";
import { Box, Button, Inline, Stack} from "@forge/react";

import SessionBuilder from "./SessionBuilder";
import DrillLibrary from "./DrillLibrary";
import AttendanceRegister from "./AttendanceRegister";
import WorkloadDashboard from "../performance/WorkloadDashboard";
import GPSImportWizard from "../performance/GPSImportWizard";
import AthleteMapping from "../performance/AthleteMapping";
import FitnessTestingPanel from "../performance/FitnessTestingPanel";

// Training is the single home for coaching AND sports-science work:
// the planner, drill library and attendance register sit alongside
// fitness testing, GPS imports, athlete mappings and the workload
// dashboard as flat contextual views - no second navigation system.
const VIEWS = [
  { id: "builder", label: "Session builder", component: SessionBuilder },
  { id: "drills", label: "Drill library", component: DrillLibrary },
  { id: "attendance", label: "Attendance", component: AttendanceRegister },
  { id: "workload", label: "Workload", component: WorkloadDashboard },
  { id: "gps", label: "GPS import", component: GPSImportWizard },
  { id: "mappings", label: "Athlete mapping", component: AthleteMapping },
  { id: "fitness", label: "Fitness testing", component: FitnessTestingPanel },
];

/**
 * TrainingWorkspace is the primary Training screen: session
 * planning, drills, attendance and the full performance/sports-
 * science toolkit in one place. The generic records view stays
 * available on the page's secondary (admin) tab.
 */
export default function TrainingWorkspace(props) {
  const [view, setView] = useState("builder");
  const Active = VIEWS.find((v) => v.id === view)?.component || SessionBuilder;

  return (
    <Stack space="space.200">
      <Inline space="space.100" shouldWrap>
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
      <Box>
        <Active {...props} />
      </Box>
    </Stack>
  );
}
