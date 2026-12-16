import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const GOV = "/modules/club-structure-hierarchy-governance";
const ETHICS = "/modules/club-ethics-conduct-compliance";
const RISK = "/modules/security-safety-risk-management";

/**
 * GovernanceWorkspace: policies, declarations, investigations,
 * audits and risk registers. Whistleblowing and safeguarding
 * material stays behind restricted permissions; investigations
 * move only through explicit status transitions.
 */
export default function GovernanceWorkspace() {
  return (
    <DepartmentWorkspace
      title="Governance"
      subtitle="Policies, declarations, compliance, investigations and risk."
      queues={[
        {
          title: "Policies",
          path: `${ETHICS}/policies`,
          fields: [
            { key: "title", label: "Policy" },
            { key: "category", label: "Category" },
            { key: "effectiveOn", label: "Effective" },
          ],
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["draft", "approved", "final"] },
            { label: "Retire", status: "retired", when: ["active"] },
          ],
        },
        {
          title: "Declarations",
          path: `${ETHICS}/declarations`,
          fields: [
            { key: "title", label: "Declaration" },
            { key: "declarationType", label: "Type" },
          ],
          actions: [
            { label: "Review", status: "under_review", primary: true, when: ["submitted", "disclosed"] },
            { label: "Clear", status: "cleared", when: ["under_review"] },
            { label: "Escalate", status: "escalated", when: ["under_review", "submitted"] },
          ],
        },
        {
          title: "Investigations",
          path: `${ETHICS}/investigations`,
          fields: [
            { key: "title", label: "Investigation" },
            { key: "openedAt", label: "Opened" },
          ],
          actions: [
            { label: "Investigate", status: "investigating", primary: true, when: ["reported", "open", "triaged"] },
            { label: "Close", status: "closed", when: ["investigating", "in_progress"] },
          ],
        },
        {
          title: "Audits",
          path: `${ETHICS}/audits`,
          fields: [
            { key: "title", label: "Audit" },
            { key: "auditType", label: "Type" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
          actions: [
            { label: "Start", status: "in_progress", primary: true, when: ["planned", "scheduled", "open"] },
            { label: "Complete", status: "complete", when: ["in_progress"] },
          ],
        },
        {
          title: "Risk register",
          path: `${RISK}/risks`,
          fields: [
            { key: "title", label: "Risk" },
            { key: "category", label: "Category" },
            { key: ["likelihood", "impact"], label: "L×I" },
          ],
          actions: [
            { label: "Mitigate", status: "mitigated", primary: true, when: ["open", "reported"] },
            { label: "Close", status: "closed", when: ["mitigated"] },
          ],
        },
        {
          title: "Board reports",
          path: `${GOV}/board-reports`,
          fields: [
            { key: "title", label: "Report" },
            { key: "reportDate", label: "Date" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft", "submitted", "pending"] },
          ],
        },
      ]}
    />
  );
}
