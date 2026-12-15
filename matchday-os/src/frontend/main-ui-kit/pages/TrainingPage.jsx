import React from "react";
import DomainPage from "../components/domain/DomainPage";

const TRAIN = "/modules/coaching-training-management";

/** Training: sessions, plans, drills, attendance and groups. */
export default function TrainingPage(props) {
  return (
    <DomainPage
      pageId="training"
      title="Training"
      description="Session builder overview, drill library, attendance and training groups."
      panels={[
        {
          title: "Sessions",
          path: `${TRAIN}/sessions?pageSize=25`,
          columns: [
            { key: ["title", "sessionId"], label: "Session" },
            { key: "status", label: "Status" },
          ],
        },
        {
          title: "Session plans",
          path: `${TRAIN}/session-plans?pageSize=25`,
          columns: [{ key: ["title", "planId"], label: "Plan" }],
        },
        {
          title: "Drill library",
          path: `${TRAIN}/drills?pageSize=25`,
          columns: [
            { key: "name", label: "Drill" },
            { key: "category", label: "Category" },
          ],
        },
        {
          title: "Attendance",
          path: `${TRAIN}/attendance?pageSize=25`,
          columns: [{ key: "note", label: "Note" }],
        },
        {
          title: "Training groups",
          path: `${TRAIN}/training-groups?pageSize=25`,
          columns: [{ key: ["name", "title"], label: "Group" }],
        },
        {
          title: "Programmes",
          path: `${TRAIN}/training-programmes?pageSize=25`,
          columns: [
            { key: "title", label: "Programme" },
            { key: "startOn", label: "From" },
            { key: "endOn", label: "To" },
          ],
        },
      ]}
      {...props}
    />
  );
}
