import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const REL = "/modules/player-relations-management";

/**
 * PlayerRelationsWorkspace: the player-facing care queues -
 * meetings, feedback sessions, concerns and grievances. Welfare
 * and safeguarding material stays behind its own restricted
 * permissions; this workspace only surfaces what the API returns.
 */
export default function PlayerRelationsWorkspace() {
  return (
    <DepartmentWorkspace
      title="Player Relations"
      subtitle="Meetings, feedback, concerns and grievances."
      queues={[
        {
          title: "Player meetings",
          path: `${REL}/meetings`,
          fields: [
            { key: "title", label: "Meeting" },
            { key: "meetingType", label: "Type" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
          actions: [
            { label: "Hold", status: "held", primary: true, when: ["scheduled"] },
            { label: "Cancel", status: "cancelled", when: ["scheduled"] },
          ],
        },
        {
          title: "Feedback sessions",
          path: `${REL}/feedback-sessions`,
          fields: [
            { key: "title", label: "Session" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
          actions: [
            { label: "Hold", status: "held", primary: true, when: ["scheduled", "planned"] },
          ],
        },
        {
          title: "Concerns & requests",
          path: `${REL}/concerns-requests`,
          fields: [
            { key: "title", label: "Concern" },
            { key: "createdAt", label: "Raised" },
          ],
          actions: [
            { label: "Start review", status: "under_review", primary: true, when: ["received", "open", "new"] },
            { label: "Resolve", status: "resolved", when: ["under_review", "in_progress"] },
          ],
        },
        {
          title: "Grievances",
          path: `${REL}/grievances`,
          fields: [
            { key: "title", label: "Grievance" },
            { key: "createdAt", label: "Raised" },
          ],
          actions: [
            { label: "Review", status: "under_review", primary: true, when: ["received", "open", "new"] },
            { label: "Close", status: "closed", when: ["under_review", "in_progress"] },
          ],
        },
      ]}
    />
  );
}
