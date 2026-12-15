import React from "react";
import DomainPage from "../components/domain/DomainPage";

const INJ = "/modules/injury-management-rehabilitation";
const MEDP = "/modules/medical-performance-coordination";

/** Medical & Rehabilitation: injury cases, rehab, clearances, coordination. */
export default function MedicalPage(props) {
  return (
    <DomainPage
      pageId="medical"
      title="Medical & Rehabilitation"
      description="Injury cases, treatment and rehab progression, return-to-training and medical clearance."
      panels={[
        {
          title: "Injury cases",
          subtitle: "Open and recent injury records.",
          path: `${INJ}/injuries?pageSize=25`,
          columns: [
            { key: ["classificationRef", "location"], label: "Type/site" },
            { key: "occurredOn", label: "Occurred" },
          ],
        },
        {
          title: "Rehab plans",
          path: `${INJ}/rehab-plans?pageSize=25`,
          columns: [{ key: "title", label: "Plan" }],
        },
        {
          title: "Return-to-training",
          path: `${INJ}/return-to-training?pageSize=25`,
          columns: [
            { key: "plannedOn", label: "Planned" },
            { key: "stage", label: "Stage" },
          ],
        },
        {
          title: "Clearances",
          path: `${INJ}/clearances?pageSize=25`,
          columns: [{ key: "clearedOn", label: "Cleared" }],
        },
        {
          title: "Appointments",
          subtitle: "Scheduled medical appointments.",
          path: `${MEDP}/appointments?pageSize=25`,
          columns: [
            { key: "appointmentType", label: "Type" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
        },
        {
          title: "Coordination tasks",
          path: `${MEDP}/coordination-tasks?pageSize=25`,
          columns: [
            { key: "title", label: "Task" },
            { key: "dueOn", label: "Due" },
          ],
        },
      ]}
      {...props}
    />
  );
}
