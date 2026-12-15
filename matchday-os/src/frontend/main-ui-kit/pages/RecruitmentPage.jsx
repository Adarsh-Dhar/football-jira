import React from "react";
import DomainPage from "../components/domain/DomainPage";

const REC = "/modules/recruitment-scouting-talent-identification";

/** Recruitment: scouting assignments, reports, shortlists, trials. */
export default function RecruitmentPage(props) {
  return (
    <DomainPage
      pageId="recruitment"
      title="Recruitment & Scouting"
      description="Scouting assignments, reports, shortlists and trial pipeline."
      panels={[
        {
          title: "Scouting assignments",
          path: `${REC}/scouting-assignments?pageSize=25`,
          columns: [{ key: ["title", "targetId"], label: "Assignment" }],
        },
        {
          title: "Scouting targets",
          path: `${REC}/targets?pageSize=25`,
          columns: [
            { key: "title", label: "Target" },
            { key: "position", label: "Position" },
            { key: "currentClub", label: "Club" },
          ],
        },
        {
          title: "Scouting reports",
          path: `${REC}/scouting-reports?pageSize=25`,
          columns: [{ key: "title", label: "Report" }],
        },
        {
          title: "Shortlists",
          path: `${REC}/shortlists?pageSize=25`,
          columns: [
            { key: "title", label: "Shortlist" },
            { key: "position", label: "Position" },
          ],
        },
        {
          title: "Trials",
          path: `${REC}/trials?pageSize=25`,
          columns: [
            { key: "title", label: "Trial" },
            { key: "startsOn", label: "Starts" },
          ],
        },
        {
          title: "Approvals",
          path: `${REC}/approvals?pageSize=25`,
          columns: [
            { key: "title", label: "Approval" },
            { key: "decidedAt", label: "Decided" },
          ],
        },
      ]}
      {...props}
    />
  );
}
