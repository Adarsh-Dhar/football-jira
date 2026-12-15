import React from "react";
import DomainPage from "../components/domain/DomainPage";

const REL = "/modules/player-relations-management";

/** Player relations: meetings, feedback, concerns, mentoring, surveys. */
export default function PlayerRelationsPage(props) {
  return (
    <DomainPage
      pageId="player-relations"
      title="Player Relations"
      description="Player meetings, feedback sessions, concerns and mentoring programmes."
      panels={[
        {
          title: "Meetings",
          path: `${REL}/meetings?pageSize=25`,
          columns: [
            { key: "meetingType", label: "Type" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
        },
        {
          title: "Feedback sessions",
          path: `${REL}/feedback-sessions?pageSize=25`,
          columns: [{ key: "heldOn", label: "Held" }],
        },
        {
          title: "Concerns & requests",
          path: `${REL}/concerns-requests?pageSize=25`,
          columns: [{ key: "summary", label: "Summary" }],
        },
        {
          title: "Mentoring",
          path: `${REL}/mentoring?pageSize=25`,
          columns: [{ key: "startsOn", label: "Started" }],
        },
        {
          title: "Surveys",
          path: `${REL}/surveys?pageSize=25`,
          columns: [
            { key: "title", label: "Survey" },
            { key: "opensOn", label: "Opens" },
          ],
        },
        {
          title: "Grievances",
          path: `${REL}/grievances?pageSize=25`,
          columns: [{ key: ["summary", "title"], label: "Grievance" }],
        },
      ]}
      {...props}
    />
  );
}
