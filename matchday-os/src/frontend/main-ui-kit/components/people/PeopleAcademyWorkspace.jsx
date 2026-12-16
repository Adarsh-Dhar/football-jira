import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import StaffProfilePanel from "./StaffProfilePanel";
import EmploymentWorkspace from "./EmploymentWorkspace";
import LeaveCalendar from "./LeaveCalendar";
import AcademyPlayerDetail from "./AcademyPlayerDetail";
import DevelopmentPlanPanel from "./DevelopmentPlanPanel";
import GuardianConsentPanel from "./GuardianConsentPanel";

const HR = "/modules/staff-management-human-resources";
const ACAD = "/modules/academy-youth-development";

const STAFF_ENTITY = {
  module: "staff-management-human-resources",
  resource: "staff",
  labelKey: "fullName",
};
const DEPARTMENT_ENTITY = {
  module: "department-management",
  resource: "departments",
  labelKey: "name",
};
const ACADEMY_PLAYER_ENTITY = {
  module: "academy-youth-development",
  resource: "players",
  labelKey: "fullName",
  labelTemplate: "{firstName} {lastName}",
};
const GUARDIAN_ENTITY = {
  module: "academy-youth-development",
  resource: "guardians",
  labelKey: "fullName",
  labelTemplate: "{firstName} {lastName}",
};

/**
 * PeopleAcademyWorkspace: staff lifecycle queues (employment,
 * leave, onboarding/offboarding, reviews, grievances, transfers)
 * alongside academy progression (players, teams, coaches,
 * development plans, pathways, guardian consents). Safeguarding
 * cases stay behind their own restricted permissions; the backend
 * enforces confidential reads. Approvals go through dedicated
 * endpoints where they exist so shared approvals resolve.
 */
export default function PeopleAcademyWorkspace() {
  return (
    <DepartmentWorkspace
      title="People & Academy"
      subtitle="Staff lifecycle, leave, onboarding, reviews and academy development."
      panels={[<LeaveCalendar key="leave" />, <EmploymentWorkspace key="employment" />]}
      queues={[
        {
          title: "Staff",
          path: `${HR}/staff`,
          fields: [
            { key: "fullName", label: "Name" },
            { key: "jobTitle", label: "Role" },
            { key: "startOn", label: "Started" },
          ],
          search: { placeholder: "Search staff…" },
          detailComponent: StaffProfilePanel,
          create: {
            label: "New staff member",
            fields: [
              { key: "fullName", label: "Full name", required: true },
              { key: "jobTitle", label: "Job title", required: true },
              {
                key: "departmentId",
                label: "Department",
                type: "entity",
                entity: DEPARTMENT_ENTITY,
              },
              { key: "startOn", label: "Start date", type: "date" },
            ],
          },
          edit: {
            label: "Edit staff member",
            fields: [
              { key: "fullName", label: "Full name", required: true },
              { key: "jobTitle", label: "Job title", required: true },
              {
                key: "departmentId",
                label: "Department",
                type: "entity",
                entity: DEPARTMENT_ENTITY,
              },
              { key: "startOn", label: "Start date", type: "date" },
            ],
          },
          actions: [
            { label: "Mark on leave", status: "on_leave", primary: true, when: ["active"] },
            { label: "Reactivate", status: "active", when: ["on_leave"] },
            { label: "Mark left", status: "left", danger: true, when: ["active", "on_leave"] },
          ],
        },
        {
          title: "Employment contracts",
          path: `${HR}/contracts`,
          fields: [
            { key: "contractType", label: "Type" },
            { key: "startsOn", label: "Starts" },
            { key: "endsOn", label: "Ends" },
          ],
          create: {
            label: "New contract",
            fields: [
              {
                key: "staffId",
                label: "Staff",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              {
                key: "contractType",
                label: "Contract type",
                type: "select",
                required: true,
                options: [
                  { label: "Full-time", value: "full_time" },
                  { label: "Part-time", value: "part_time" },
                  { label: "Fixed-term", value: "fixed_term" },
                  { label: "Consultancy", value: "consultancy" },
                ],
              },
              { key: "startsOn", label: "Starts on", type: "date" },
              { key: "endsOn", label: "Ends on", type: "date" },
            ],
          },
          actions: [
            { label: "Activate", status: "active", primary: true, when: ["draft"] },
            { label: "End", status: "ended", when: ["active", "draft"] },
          ],
        },
        {
          title: "Leave requests",
          path: `${HR}/leave-requests`,
          fields: [
            { key: "staffId", label: "Staff" },
            { key: "startsOn", label: "From" },
            { key: "endsOn", label: "To" },
          ],
          create: {
            label: "New leave request",
            fields: [
              {
                key: "staffId",
                label: "Staff",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "startsOn", label: "Starts on", type: "date", required: true },
              { key: "endsOn", label: "Ends on", type: "date", required: true },
            ],
          },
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
            { label: "Cancel", status: "cancelled", when: ["requested", "approved"] },
          ],
        },
        {
          title: "Onboarding",
          path: `${HR}/onboarding-tasks`,
          fields: [
            { key: "title", label: "Task" },
            { key: "dueOn", label: "Due" },
          ],
          create: {
            label: "New onboarding task",
            fields: [
              {
                key: "staffId",
                label: "Staff",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
          actions: [
            { label: "Done", status: "done", primary: true, when: ["open"] },
            { label: "Reopen", status: "open", when: ["done"] },
          ],
        },
        {
          title: "Offboarding",
          path: `${HR}/offboarding-tasks`,
          fields: [
            { key: "title", label: "Task" },
            { key: "dueOn", label: "Due" },
          ],
          create: {
            label: "New offboarding task",
            fields: [
              {
                key: "staffId",
                label: "Staff",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
          actions: [
            { label: "Done", status: "done", primary: true, when: ["open"] },
          ],
        },
        {
          title: "Performance reviews",
          path: `${HR}/performance-reviews`,
          fields: [
            { key: "staffId", label: "Staff" },
            { key: "reviewOn", label: "Review date" },
          ],
          create: {
            label: "Schedule review",
            fields: [
              {
                key: "staffId",
                label: "Staff",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "reviewOn", label: "Review date", type: "date" },
              { key: "summaryRef", label: "Summary reference" },
            ],
          },
          actions: [
            { label: "Mark held", status: "held", primary: true, when: ["scheduled"] },
          ],
        },
        {
          title: "Grievances",
          path: `${HR}/grievances`,
          fields: [
            { key: "summary", label: "Grievance" },
            { key: "staffId", label: "Staff" },
          ],
          create: {
            label: "Raise grievance",
            fields: [
              {
                key: "staffId",
                label: "Staff",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              { key: "summary", label: "Summary", type: "textarea", required: true },
            ],
          },
          actions: [
            { label: "Start review", status: "under_review", primary: true, when: ["received"] },
            { label: "Resolve", status: "resolved", when: ["under_review"] },
            { label: "Close", status: "closed", when: ["resolved", "under_review"] },
          ],
        },
        {
          title: "Department transfers",
          path: `${HR}/department-transfers`,
          fields: [
            { key: "staffId", label: "Staff" },
            { key: "toDepartmentId", label: "To department" },
            { key: "effectiveOn", label: "Effective" },
          ],
          create: {
            label: "New transfer",
            fields: [
              {
                key: "staffId",
                label: "Staff",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              {
                key: "toDepartmentId",
                label: "To department",
                type: "entity",
                entity: DEPARTMENT_ENTITY,
                required: true,
              },
              {
                key: "fromDepartmentId",
                label: "From department",
                type: "entity",
                entity: DEPARTMENT_ENTITY,
              },
              { key: "effectiveOn", label: "Effective on", type: "date" },
            ],
          },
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
            { label: "Complete", status: "completed", when: ["approved"] },
          ],
        },
        {
          title: "Academy players",
          path: `${ACAD}/players`,
          fields: [
            { key: "firstName", label: "First name" },
            { key: "lastName", label: "Last name" },
            { key: "position", label: "Position" },
          ],
          search: { placeholder: "Search academy players…" },
          detailComponent: AcademyPlayerDetail,
          actions: [
            {
              label: "Activate",
              method: "PATCH",
              endpoint: "status",
              body: { status: "active" },
              primary: true,
              when: ["trial", "inactive"],
            },
            {
              label: "Graduate",
              method: "PATCH",
              endpoint: "status",
              body: { status: "graduated" },
              when: ["active"],
            },
            {
              label: "Withdraw",
              method: "PATCH",
              endpoint: "status",
              body: { status: "withdrawn" },
              danger: true,
              when: ["active", "trial", "inactive"],
            },
          ],
        },
        {
          title: "Academy teams",
          path: `${ACAD}/teams`,
          fields: [
            { key: "name", label: "Team" },
            { key: "ageGroup", label: "Age group" },
            { key: "season", label: "Season" },
          ],
          create: {
            label: "New team",
            fields: [
              { key: "name", label: "Name", required: true },
              { key: "ageGroup", label: "Age group", required: true },
              { key: "season", label: "Season" },
            ],
          },
        },
        {
          title: "Academy coaches",
          path: `${ACAD}/coaches`,
          fields: [
            { key: "firstName", label: "First name" },
            { key: "lastName", label: "Last name" },
            { key: "role", label: "Role" },
          ],
          create: {
            label: "New coach",
            fields: [
              { key: "firstName", label: "First name", required: true },
              { key: "lastName", label: "Last name", required: true },
              { key: "role", label: "Role" },
              { key: "email", label: "Email" },
              { key: "phone", label: "Phone" },
            ],
          },
        },
        {
          title: "Development plans",
          path: `${ACAD}/development-plans`,
          fields: [
            { key: "title", label: "Plan" },
            { key: "playerId", label: "Player" },
            { key: "periodEnd", label: "Period end" },
          ],
          detailComponent: DevelopmentPlanPanel,
          create: {
            label: "New development plan",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: ACADEMY_PLAYER_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              { key: "periodStart", label: "Period start", type: "date" },
              { key: "periodEnd", label: "Period end", type: "date" },
            ],
          },
        },
        {
          title: "Academy pathways",
          path: `${ACAD}/pathways`,
          fields: [
            { key: "name", label: "Pathway" },
            { key: "description", label: "Description" },
          ],
          create: {
            label: "New pathway",
            fields: [
              { key: "name", label: "Name", required: true },
              { key: "description", label: "Description", type: "textarea" },
            ],
          },
        },
        {
          title: "Guardian consents",
          path: `${ACAD}/guardian-consents`,
          subtitle: "Consent requests and their review state.",
          fields: [
            { key: "consentType", label: "Type" },
            { key: "purpose", label: "Purpose" },
            { key: "validUntil", label: "Valid until" },
          ],
          detailComponent: GuardianConsentPanel,
          create: {
            label: "New consent request",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: ACADEMY_PLAYER_ENTITY,
                required: true,
              },
              {
                key: "guardianId",
                label: "Guardian",
                type: "entity",
                entity: GUARDIAN_ENTITY,
                required: true,
              },
              {
                key: "consentType",
                label: "Consent type",
                type: "select",
                required: true,
                options: [
                  { label: "Photography", value: "photography" },
                  { label: "Medical treatment", value: "medical_treatment" },
                  { label: "Activity participation", value: "activity_participation" },
                  { label: "Data processing", value: "data_processing" },
                  { label: "Event attendance", value: "event_attendance" },
                  { label: "Travel", value: "travel" },
                  { label: "Other", value: "other" },
                ],
              },
              { key: "purpose", label: "Purpose", type: "textarea", required: true },
              { key: "validUntil", label: "Valid until", type: "date" },
            ],
          },
        },
      ]}
    />
  );
}
