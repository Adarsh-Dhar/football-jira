import React, { useState } from "react";
import { Box, Button, Inline, Stack } from "@forge/react";

import SessionBuilder from "./SessionBuilder";
import DrillLibrary from "./DrillLibrary";
import AttendanceRegister from "./AttendanceRegister";
import WorkloadDashboard from "../performance/WorkloadDashboard";
import GPSImportWizard from "../performance/GPSImportWizard";
import AthleteMapping from "../performance/AthleteMapping";
import FitnessTestingPanel from "../performance/FitnessTestingPanel";

// Training is the single home for coaching AND sports-science work,
// organised into three coherent groups instead of seven flat choices:
//   Plan                 - sessions and the drill library
//   Attendance           - the attendance register
//   Fitness & Performance - GPS imports, athlete mapping, workload
//                           dashboard and fitness testing
const GROUPS = [
  {
    id: "plan",
    label: "Plan",
    views: [
      { id: "builder", label: "Sessions", component: SessionBuilder },
      { id: "drills", label: "Drill library", component: DrillLibrary },
    ],
  },
  {
    id: "attendance",
    label: "Attendance",
    views: [{ id: "attendance", label: "Attendance register", component: AttendanceRegister }],
  },
  {
    id: "fitness",
    label: "Fitness & performance",
    views: [
      { id: "workload", label: "Workload", component: WorkloadDashboard },
      { id: "gps", label: "GPS import", component: GPSImportWizard },
      { id: "mappings", label: "Athlete mapping", component: AthleteMapping },
      { id: "fitness", label: "Fitness testing", component: FitnessTestingPanel },
    ],
  },
];

/**
 * TrainingWorkspace is the primary Training screen. The detailed
 * tools live inside the three groups as contextual sub-views - no
 * second navigation system, and no sports-science capability lost.
 * The generic records view stays available on the page's secondary
 * (admin) tab.
 */
export default function TrainingWorkspace(props) {
  const [groupId, setGroupId] = useState("plan");
  const [viewId, setViewId] = useState("builder");

  const group = GROUPS.find((g) => g.id === groupId) || GROUPS[0];
  const view = group.views.find((v) => v.id === viewId) || group.views[0];
  const Active = view.component;

  function selectGroup(next) {
    setGroupId(next.id);
    setViewId(next.views[0].id);
  }

  return (
    <Stack space="space.200">
      <Inline space="space.100" shouldWrap>
        {GROUPS.map((g) => (
          <Button
            key={g.id}
            appearance={g.id === group.id ? "primary" : "subtle"}
            onClick={() => selectGroup(g)}
          >
            {g.label}
          </Button>
        ))}
      </Inline>
      {group.views.length > 1 ? (
        <Inline space="space.100" shouldWrap>
          {group.views.map((v) => (
            <Button
              key={v.id}
              appearance={v.id === view.id ? "default" : "subtle"}
              onClick={() => setViewId(v.id)}
            >
              {v.label}
            </Button>
          ))}
        </Inline>
      ) : null}
      <Box>
        <Active {...props} />
      </Box>
    </Stack>
  );
}
