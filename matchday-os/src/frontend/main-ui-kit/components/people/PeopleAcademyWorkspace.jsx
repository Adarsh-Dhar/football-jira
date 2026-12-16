import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const HR = "/modules/staff-management-human-resources";
const ACAD = "/modules/academy-youth-development";

/**
 * PeopleAcademyWorkspace: staff lifecycle queues (leave, onboarding,
 * reviews) alongside academy progression (players, development
 * plans, pathways). Safeguarding cases and guardian consents are
 * permission-protected and intentionally not surfaced here - the
 * backend enforces restricted reads.
 */
export default function PeopleAcademyWorkspace() {
  return (
    <DepartmentWorkspace
      title="People & Academy"
      subtitle="Staff lifecycle, leave, onboarding and academy development."
      queues={[
        {
          title: "Staff",
          path: `${HR}/staff`,
          fields: [
            { key: ["fullName", "full_name"], label: "Name" },
            { key: ["role", "jobTitle"], label: "Role" },
          ],
          actions: [
            { label: "Activate", status: "active", when: ["on_leave", "inactive", "draft"] },
          ],
        },
        {
          title: "Leave requests",
          path: `${HR}/leave-requests`,
          fields: [
            { key: ["staffName", "staff_name"], label: "Staff" },
            { key: "leaveType", label: "Type" },
            { key: "endsOn", label: "Ends" },
          ],
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["requested"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["requested"],
            },
          ],
        },
        {
          title: "Onboarding",
          path: `${HR}/onboarding-tasks`,
          fields: [
            { key: "title", label: "Task" },
            { key: "dueAt", label: "Due" },
          ],
          actions: [
            { label: "Done", status: "done", primary: true, when: ["open", "in_progress"] },
          ],
        },
        {
          title: "Academy players",
          path: `${ACAD}/players`,
          fields: [
            { key: ["fullName", "full_name"], label: "Name" },
            { key: ["ageGroup", "age_group"], label: "Age group" },
            { key: "position", label: "Position" },
          ],
        },
        {
          title: "Development plans",
          path: `${ACAD}/development-plans`,
          fields: [
            { key: "title", label: "Plan" },
            { key: "targetDate", label: "Target" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft", "pending", "proposed"] },
          ],
        },
        {
          title: "Academy pathways",
          path: `${ACAD}/pathways`,
          fields: [
            { key: "title", label: "Pathway" },
            { key: "pathwayType", label: "Type" },
          ],
          actions: [
            { label: "Activate", status: "active", when: ["planned", "draft", "proposed"] },
          ],
        },
      ]}
    />
  );
}
