import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import InvestigationDetail from "./InvestigationDetail";
import RiskRegisterBoard from "./RiskRegisterBoard";
import ComplianceCalendar from "./ComplianceCalendar";
import AuditProgramPanel from "./AuditProgramPanel";
import BoardReportViewer from "./BoardReportViewer";

const GOV = "/modules/club-structure-hierarchy-governance";
const ETHICS = "/modules/club-ethics-conduct-compliance";
const RISK = "/modules/security-safety-risk-management";

const STAFF_ENTITY = {
  module: "staff-management-human-resources",
  resource: "staff",
  labelKey: "fullName",
};
const AUDIT_ENTITY = {
  module: "club-ethics-conduct-compliance",
  resource: "audits",
  labelKey: "title",
};
const UNIT_ENTITY = {
  module: "club-structure-hierarchy-governance",
  resource: "organisation-units",
  labelKey: "name",
};
const ROLE_ENTITY = {
  module: "club-structure-hierarchy-governance",
  resource: "roles",
  labelKey: "title",
};
const FACILITY_ENTITY = {
  module: "facilities-infrastructure-maintenance",
  resource: "facilities",
  labelKey: "name",
};
const FIXTURE_ENTITY = {
  module: "fixture-matchweek-manager",
  resource: "fixtures",
  labelTemplate: "{opponent} · {venue}",
};

// datetime-local inputs produce "YYYY-MM-DDTHH:mm"; the API expects
// an ISO datetime, so convert before submit.
const toIso = (value) => (value ? new Date(value).toISOString() : undefined);
const toNum = (value) =>
  value === undefined || value === null || value === "" ? undefined : Number(value);

/**
 * GovernanceWorkspace: policies, declarations, investigations,
 * audits, integrity reports, gifts & hospitality, the risk
 * register, security planning and board reporting. Policy
 * approvals go through the dedicated approve/reject endpoints so
 * the shared approval is resolved; whistleblowing and
 * safeguarding material stays behind restricted permissions.
 */
export default function GovernanceWorkspace() {
  return (
    <DepartmentWorkspace
      title="Governance"
      subtitle="Policies, declarations, compliance, investigations, risk and board reporting."
      panels={[
        <AuditProgramPanel key="audit-program" />,
        <RiskRegisterBoard key="risk-heatmap" />,
        <ComplianceCalendar key="compliance-calendar" />,
      ]}
      queues={[
        {
          title: "Ethics policies",
          path: `${ETHICS}/policies`,
          fields: [
            { key: "title", label: "Policy" },
            { key: "policyType", label: "Type" },
            { key: "version", label: "Version" },
            { key: "effectiveFrom", label: "Effective" },
          ],
          create: {
            label: "New policy",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "policyType", label: "Policy type", required: true },
              { key: "version", label: "Version" },
              { key: "effectiveFrom", label: "Effective from", type: "date" },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["draft"],
            },
            { label: "Retire", status: "retired", when: ["active"] },
          ],
        },
        {
          title: "Declarations",
          path: `${ETHICS}/declarations`,
          fields: [
            { key: "title", label: "Declaration" },
            { key: "declarationType", label: "Type" },
            { key: "declarantId", label: "Declarant" },
          ],
          create: {
            label: "New declaration",
            fields: [
              {
                key: "declarantId",
                label: "Declarant",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "declarationType", label: "Declaration type", required: true },
              { key: "description", label: "Description", type: "textarea" },
            ],
          },
          actions: [
            { label: "Start review", status: "under_review", primary: true, when: ["submitted"] },
            { label: "Clear", status: "cleared", when: ["under_review"] },
            { label: "Escalate", status: "escalated", when: ["under_review", "submitted"] },
          ],
        },
        {
          title: "Investigations",
          path: `${ETHICS}/investigations`,
          fields: [
            { key: "title", label: "Investigation" },
            { key: "caseRef", label: "Case ref" },
            { key: "leadId", label: "Lead" },
          ],
          create: {
            label: "Open investigation",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "caseRef", label: "Case reference" },
              {
                key: "leadId",
                label: "Lead",
                type: "entity",
                entity: STAFF_ENTITY,
              },
            ],
          },
          detailComponent: InvestigationDetail,
          attachments: { category: "investigations" },
          actions: [
            { label: "Investigate", status: "in_progress", primary: true, when: ["open"] },
            { label: "Close", status: "closed", when: ["in_progress", "open"] },
          ],
        },
        {
          title: "Integrity reports",
          path: `${ETHICS}/integrity-reports`,
          fields: [
            { key: "title", label: "Report" },
            { key: "integrityType", label: "Type" },
            { key: "reportedOn", label: "Reported" },
          ],
          create: {
            label: "New integrity report",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "integrityType", label: "Integrity type", required: true },
              { key: "summary", label: "Summary", type: "textarea" },
              { key: "reportedOn", label: "Reported at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, reportedOn: toIso(values.reportedOn) }),
          },
          actions: [
            { label: "Start review", status: "reviewing", primary: true, when: ["reported"] },
            { label: "Escalate", status: "escalated", when: ["reviewing", "reported"] },
            { label: "Close", status: "closed", when: ["reviewing", "escalated"] },
          ],
        },
        {
          title: "Audits",
          path: `${ETHICS}/audits`,
          fields: [
            { key: "title", label: "Audit" },
            { key: "scope", label: "Scope" },
            { key: "dueOn", label: "Due" },
          ],
          create: {
            label: "Schedule audit",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "scope", label: "Scope", required: true },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
          actions: [
            { label: "Start", status: "in_progress", primary: true, when: ["planned"] },
            { label: "Complete", status: "complete", when: ["in_progress"] },
          ],
        },
        {
          title: "Audit actions",
          path: `${ETHICS}/audit-actions`,
          fields: [
            { key: "title", label: "Action" },
            { key: "auditId", label: "Audit" },
            { key: "dueOn", label: "Due" },
          ],
          create: {
            label: "New action",
            fields: [
              {
                key: "auditId",
                label: "Audit",
                type: "entity",
                entity: AUDIT_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              {
                key: "ownerId",
                label: "Owner",
                type: "entity",
                entity: STAFF_ENTITY,
              },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
          actions: [
            { label: "In progress", status: "in_progress", primary: true, when: ["open"] },
            { label: "Done", status: "done", when: ["in_progress", "open"] },
          ],
        },
        {
          title: "Gifts & hospitality",
          path: `${ETHICS}/gifts-hospitality`,
          fields: [
            { key: "giver", label: "Giver" },
            { key: "recipientId", label: "Recipient" },
            { key: "valueEstimate", label: "Value" },
          ],
          create: {
            label: "Disclose gift",
            fields: [
              { key: "giver", label: "Giver", required: true },
              {
                key: "recipientId",
                label: "Recipient",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "valueEstimate", label: "Value estimate", type: "number" },
              { key: "description", label: "Description", type: "textarea" },
            ],
            body: (values) => ({ ...values, valueEstimate: toNum(values.valueEstimate) }),
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["disclosed"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["disclosed"],
            },
          ],
        },
        {
          title: "Risk register",
          path: `${RISK}/risks`,
          fields: [
            { key: "title", label: "Risk" },
            { key: "ownerId", label: "Owner" },
            { key: "likelihood", label: "Likelihood" },
            { key: "impact", label: "Impact" },
          ],
          create: {
            label: "New risk",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "ownerId",
                label: "Owner",
                type: "entity",
                entity: STAFF_ENTITY,
              },
              { key: "likelihood", label: "Likelihood" },
              { key: "impact", label: "Impact" },
              { key: "mitigation", label: "Mitigation", type: "textarea" },
            ],
          },
          edit: {
            label: "Edit risk",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "ownerId",
                label: "Owner",
                type: "entity",
                entity: STAFF_ENTITY,
              },
              { key: "likelihood", label: "Likelihood" },
              { key: "impact", label: "Impact" },
              { key: "mitigation", label: "Mitigation", type: "textarea" },
            ],
          },
          actions: [
            { label: "Record mitigation", status: "mitigated", primary: true, when: ["open"] },
            { label: "Reopen", status: "open", when: ["mitigated"] },
            { label: "Close", status: "closed", when: ["mitigated", "open"] },
          ],
        },
        {
          title: "Security incidents",
          path: `${RISK}/incidents`,
          fields: [
            { key: "title", label: "Incident" },
            { key: "severity", label: "Severity" },
            { key: "location", label: "Location" },
          ],
          create: {
            label: "Report incident",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "severity", label: "Severity", required: true },
              { key: "location", label: "Location" },
              { key: "occurredAt", label: "Occurred at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, occurredAt: toIso(values.occurredAt) }),
          },
          actions: [
            { label: "Investigate", status: "investigating", primary: true, when: ["reported"] },
            { label: "Close", status: "closed", when: ["investigating", "reported"] },
          ],
        },
        {
          title: "Security inspections",
          path: `${RISK}/inspections`,
          fields: [
            { key: "title", label: "Inspection" },
            { key: "facilityId", label: "Facility" },
            { key: "dueOn", label: "Due" },
          ],
          create: {
            label: "Schedule inspection",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "facilityId",
                label: "Facility",
                type: "entity",
                entity: FACILITY_ENTITY,
              },
              { key: "dueOn", label: "Due on", type: "date" },
              { key: "findings", label: "Findings", type: "textarea" },
            ],
          },
          actions: [
            { label: "Pass", status: "passed", primary: true, when: ["scheduled"] },
            { label: "Fail", status: "failed", danger: true, when: ["scheduled"] },
          ],
        },
        {
          title: "Security plans",
          path: `${RISK}/security-plans`,
          fields: [
            { key: "title", label: "Plan" },
            { key: "planType", label: "Type" },
            { key: "fixtureId", label: "Fixture" },
          ],
          create: {
            label: "New security plan",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "planType", label: "Plan type", required: true },
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
              },
              { key: "documentKey", label: "Document reference" },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
          ],
        },
        {
          title: "Procedures",
          path: `${RISK}/procedures`,
          fields: [
            { key: "title", label: "Procedure" },
            { key: "procedureType", label: "Type" },
            { key: "reviewOn", label: "Review" },
          ],
          create: {
            label: "New procedure",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "procedureType", label: "Procedure type", required: true },
              { key: "documentKey", label: "Document reference" },
              { key: "reviewOn", label: "Review on", type: "date" },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
            { label: "Retire", status: "retired", when: ["approved"] },
          ],
        },
        {
          title: "Access passes",
          path: `${RISK}/access-passes`,
          fields: [
            { key: "title", label: "Pass" },
            { key: "holderId", label: "Holder" },
            { key: "area", label: "Area" },
          ],
          create: {
            label: "Request access pass",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "holderId",
                label: "Holder",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "area", label: "Area", required: true },
              { key: "validFromAt", label: "Valid from", type: "datetime-local" },
              { key: "validToAt", label: "Valid to", type: "datetime-local" },
            ],
            body: (values) => ({
              ...values,
              validFromAt: toIso(values.validFromAt),
              validToAt: toIso(values.validToAt),
            }),
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["requested"],
            },
            { label: "Revoke", status: "revoked", danger: true, when: ["approved", "requested"] },
          ],
        },
        {
          title: "Visitors",
          path: `${RISK}/visitors`,
          fields: [
            { key: "title", label: "Visitor" },
            { key: "hostId", label: "Host" },
            { key: "visitAt", label: "Visit" },
          ],
          create: {
            label: "Register visitor",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "hostId",
                label: "Host",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "visitAt", label: "Visit at", type: "datetime-local", required: true },
            ],
            body: (values) => ({ ...values, visitAt: toIso(values.visitAt) }),
          },
          actions: [
            { label: "Check in", status: "checked_in", primary: true, when: ["expected"] },
            { label: "Check out", status: "checked_out", when: ["checked_in"] },
          ],
        },
        {
          title: "Board reports",
          path: `${GOV}/board-reports`,
          fields: [
            { key: "title", label: "Report" },
            { key: "periodStart", label: "From" },
            { key: "periodEnd", label: "To" },
          ],
          create: {
            label: "New board report",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "periodStart", label: "Period start", type: "date" },
              { key: "periodEnd", label: "Period end", type: "date" },
              { key: "contentRef", label: "Content reference" },
            ],
          },
          detailComponent: BoardReportViewer,
          actions: [
            { label: "Finalise", status: "final", primary: true, when: ["draft"] },
          ],
        },
        {
          title: "Governance policies",
          path: `${GOV}/policies`,
          fields: [
            { key: "title", label: "Policy" },
            { key: "version", label: "Version" },
            { key: "reviewOn", label: "Review" },
          ],
          create: {
            label: "New policy",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "version", label: "Version" },
              {
                key: "ownerId",
                label: "Owner",
                type: "entity",
                entity: STAFF_ENTITY,
              },
              { key: "reviewOn", label: "Review on", type: "date" },
            ],
          },
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["draft"] },
            { label: "Retire", status: "retired", when: ["active"] },
          ],
        },
        {
          title: "Delegations",
          path: `${GOV}/delegations`,
          fields: [
            { key: "delegatorId", label: "Delegator" },
            { key: "delegateId", label: "Delegate" },
            { key: "scope", label: "Scope" },
            { key: "endsOn", label: "Ends" },
          ],
          create: {
            label: "New delegation",
            fields: [
              {
                key: "delegatorId",
                label: "Delegator",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              {
                key: "delegateId",
                label: "Delegate",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "scope", label: "Scope", required: true },
              { key: "startsOn", label: "Starts on", type: "date" },
              { key: "endsOn", label: "Ends on", type: "date" },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["requested", "draft"],
            },
            { label: "Revoke", status: "revoked", danger: true, when: ["active"] },
          ],
        },
        {
          title: "Governance calendar",
          path: `${GOV}/governance-calendar`,
          fields: [
            { key: "title", label: "Item" },
            { key: "dueOn", label: "Due" },
            { key: "ownerId", label: "Owner" },
          ],
          create: {
            label: "New calendar item",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "dueOn", label: "Due on", type: "date" },
              {
                key: "ownerId",
                label: "Owner",
                type: "entity",
                entity: STAFF_ENTITY,
              },
            ],
          },
          actions: [
            { label: "Mark done", status: "done", primary: true, when: ["upcoming", "overdue"] },
          ],
        },
        {
          title: "Organisation units",
          path: `${GOV}/organisation-units`,
          fields: [
            { key: "name", label: "Unit" },
            { key: "unitType", label: "Type" },
            { key: "parentId", label: "Parent" },
          ],
          create: {
            label: "New unit",
            fields: [
              { key: "name", label: "Name", required: true },
              { key: "unitType", label: "Unit type", required: true },
              {
                key: "parentId",
                label: "Parent",
                type: "entity",
                entity: UNIT_ENTITY,
              },
            ],
          },
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["archived", "inactive", "draft"] },
            { label: "Archive", status: "archived", danger: true, when: ["active"] },
          ],
        },
        {
          title: "Roles",
          path: `${GOV}/roles`,
          fields: [
            { key: "title", label: "Role" },
            { key: "unitId", label: "Unit" },
            { key: "responsibilities", label: "Responsibilities" },
          ],
          create: {
            label: "New role",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "unitId",
                label: "Unit",
                type: "entity",
                entity: UNIT_ENTITY,
              },
              { key: "responsibilities", label: "Responsibilities", type: "textarea" },
            ],
          },
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["retired", "draft"] },
            { label: "Retire", status: "retired", danger: true, when: ["active"] },
          ],
        },
        {
          title: "Role assignments",
          path: `${GOV}/role-assignments`,
          fields: [
            { key: "roleId", label: "Role" },
            { key: "personId", label: "Person" },
            { key: "startsOn", label: "Starts" },
            { key: "endsOn", label: "Ends" },
          ],
          create: {
            label: "New assignment",
            fields: [
              {
                key: "roleId",
                label: "Role",
                type: "entity",
                entity: ROLE_ENTITY,
                required: true,
              },
              {
                key: "personId",
                label: "Person",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "startsOn", label: "Starts on", type: "date" },
              { key: "endsOn", label: "Ends on", type: "date" },
            ],
          },
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["ended", "draft", "pending"] },
            { label: "End", status: "ended", when: ["active"] },
          ],
        },
      ]}
    />
  );
}
