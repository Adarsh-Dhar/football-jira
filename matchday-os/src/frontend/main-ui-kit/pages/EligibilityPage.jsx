import React from "react";
import DomainPage from "../components/domain/DomainPage";

const ELIG = "/modules/suspension-player-eligibility-management";

/** Eligibility: checks, suspensions, appeals, restrictions, alerts. */
export default function EligibilityPage(props) {
  return (
    <DomainPage
      pageId="eligibility"
      title="Eligibility & Suspensions"
      description="Eligibility checks, suspensions, appeals and squad alerts."
      panels={[
        {
          title: "Eligibility checks",
          path: `${ELIG}/eligibility-checks?pageSize=25`,
          columns: [{ key: "result", label: "Result" }],
        },
        {
          title: "Suspensions",
          path: `${ELIG}/suspensions?pageSize=25`,
          columns: [
            { key: "reason", label: "Reason" },
            { key: "endsOn", label: "Ends" },
            { key: ["competition", "competitionId"], label: "Competition" },
          ],
        },
        {
          title: "Suspension matches",
          path: `${ELIG}/suspension-matches?pageSize=25`,
          columns: [
            { key: "fixtureId", label: "Fixture" },
            { key: "served", label: "Served" },
          ],
        },
        {
          title: "Appeals",
          path: `${ELIG}/appeals?pageSize=25`,
          columns: [
            { key: "filedOn", label: "Filed" },
            { key: "deadlineOn", label: "Deadline" },
          ],
        },
        {
          title: "Internal restrictions",
          path: `${ELIG}/internal-restrictions?pageSize=25`,
          columns: [
            { key: "restrictionType", label: "Type" },
            { key: "reason", label: "Reason" },
          ],
        },
        {
          title: "Squad alerts",
          path: `${ELIG}/squad-alerts?pageSize=25`,
          columns: [
            { key: "alertType", label: "Alert" },
            { key: "raisedAt", label: "Raised" },
          ],
        },
      ]}
      {...props}
    />
  );
}
