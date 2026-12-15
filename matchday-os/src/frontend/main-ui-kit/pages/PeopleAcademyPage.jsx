import React from "react";
import DomainPage from "../components/domain/DomainPage";

const ACAD = "/modules/academy-youth-development";

/** People & Academy: academy players, teams, coaches, fixtures. */
export default function PeopleAcademyPage(props) {
  return (
    <DomainPage
      pageId="people-academy"
      title="People & Academy"
      description="Academy squads, age-group teams, coaches and youth fixtures."
      panels={[
        {
          title: "Academy players",
          path: `${ACAD}/players?pageSize=25`,
          columns: [
            { key: ["firstName", "fullName", "name"], label: "First" },
            { key: "lastName", label: "Last" },
            { key: "dateOfBirth", label: "Born" },
          ],
        },
        {
          title: "Teams",
          path: `${ACAD}/teams?pageSize=25`,
          columns: [
            { key: "name", label: "Team" },
            { key: ["ageGroup", "category"], label: "Age group" },
          ],
        },
        {
          title: "Coaches",
          path: `${ACAD}/coaches?pageSize=25`,
          columns: [
            { key: ["firstName", "fullName", "name"], label: "First" },
            { key: "lastName", label: "Last" },
          ],
        },
        {
          title: "Fixtures",
          path: `${ACAD}/fixtures?pageSize=25`,
          columns: [
            { key: ["opponentName", "opponent"], label: "Opponent" },
            { key: "scheduledAt", label: "When" },
          ],
        },
        {
          title: "Safeguarding",
          path: `${ACAD}/safeguarding?pageSize=25`,
          columns: [
            { key: "summary", label: "Case" },
            { key: "severity", label: "Severity" },
          ],
        },
        {
          title: "Scholarships",
          path: `${ACAD}/scholarships?pageSize=25`,
          columns: [
            { key: "name", label: "Scholarship" },
            { key: "amount", label: "Amount" },
          ],
        },
      ]}
      {...props}
    />
  );
}
