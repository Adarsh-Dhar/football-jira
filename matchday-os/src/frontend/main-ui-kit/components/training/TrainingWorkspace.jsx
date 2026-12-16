import React, { useState } from "react";
import { Box, Button, Inline, Stack } from "@forge/react";

import SessionBuilder from "./SessionBuilder";
import DrillLibrary from "./DrillLibrary";
import AttendanceRegister from "./AttendanceRegister";

const VIEWS = [
  { id: "builder", label: "Session builder", component: SessionBuilder },
  { id: "drills", label: "Drill library", component: DrillLibrary },
  { id: "attendance", label: "Attendance", component: AttendanceRegister },
];

/**
 * TrainingWorkspace is the primary Training screen: a session
 * builder backed by the drill library, plus the squad attendance
 * register. The generic records view stays available on the page's
 * secondary tab.
 */
export default function TrainingWorkspace(props) {
  const [view, setView] = useState("builder");
  const Active = VIEWS.find((v) => v.id === view)?.component || SessionBuilder;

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
      <Box>
        <Active {...props} />
      </Box>
    </Stack>
  );
}
