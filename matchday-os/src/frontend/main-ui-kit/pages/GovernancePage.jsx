import React from "react";
import DomainPage from "../components/domain/DomainPage";

const GOV = "/modules/club-structure-hierarchy-governance";

/** Governance: policies, calendar, board reports, org structure. */
export default function GovernancePage(props) {
  return (
    <DomainPage
      pageId="governance"
      title="Governance"
      description="Policies, governance calendar, board reports and organisation structure."
      panels={[
        {
          title: "Policies",
          path: `${GOV}/policies?pageSize=25`,
          columns: [
            { key: "title", label: "Policy" },
            { key: "version", label: "Version" },
            { key: "reviewOn", label: "Review" },
          ],
        },
        {
          title: "Governance calendar",
          path: `${GOV}/governance-calendar?pageSize=25`,
          columns: [
            { key: "title", label: "Item" },
            { key: "dueOn", label: "Due" },
          ],
        },
        {
          title: "Board reports",
          path: `${GOV}/board-reports?pageSize=25`,
          columns: [
            { key: "title", label: "Report" },
            { key: "periodStart", label: "From" },
            { key: "periodEnd", label: "To" },
          ],
        },
        {
          title: "Organisation units",
          path: `${GOV}/organisation-units?pageSize=25`,
          columns: [
            { key: "name", label: "Unit" },
            { key: "unitType", label: "Type" },
          ],
        },
        {
          title: "Roles",
          path: `${GOV}/roles?pageSize=25`,
          columns: [
            { key: "title", label: "Role" },
            { key: "responsibilities", label: "Responsibilities" },
          ],
        },
        {
          title: "Org changes",
          path: `${GOV}/org-changes?pageSize=25`,
          columns: [
            { key: "changeType", label: "Type" },
            { key: "effectiveOn", label: "Effective" },
          ],
        },
      ]}
      {...props}
    />
  );
}
