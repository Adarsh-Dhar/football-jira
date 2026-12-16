import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const TRAVEL = "/modules/travel-logistics-management";
const FACIL = "/modules/facilities-infrastructure-maintenance";
const MATCHDAY = "/modules/matchday-operations-incident-centre";
const NUTRITION = "/modules/nutrition-catering-management";
const KIT = "/modules/kit-equipment-management";

/**
 * ClubOperationsWorkspace: the day-to-day operations queues -
 * travel trips, facility repairs, matchday incidents and plans,
 * catering and kit readiness. These are the existing feature
 * modules' own resources; no parallel task or calendar service is
 * created here.
 */
export default function ClubOperationsWorkspace() {
  return (
    <DepartmentWorkspace
      title="Club Operations"
      subtitle="Travel, facilities, kit, matchday operations and catering."
      queues={[
        {
          title: "Travel trips",
          path: `${TRAVEL}/trips`,
          fields: [
            { key: "title", label: "Trip" },
            { key: "destination", label: "Destination" },
            { key: "departureDate", label: "Departs" },
          ],
          actions: [
            { label: "Confirm", status: "confirmed", primary: true, when: ["requested", "planned", "draft"] },
            { label: "Cancel", status: "cancelled", when: ["requested", "planned", "confirmed"] },
          ],
        },
        {
          title: "Facility repairs",
          path: `${FACIL}/repair-requests`,
          fields: [
            { key: "description", label: "Repair" },
            { key: "priority", label: "Priority" },
          ],
          actions: [
            { label: "Assign", status: "assigned", primary: true, when: ["reported", "open", "new"] },
            { label: "In progress", status: "in_progress", when: ["assigned"] },
            { label: "Resolve", status: "resolved", when: ["in_progress", "assigned"] },
          ],
        },
        {
          title: "Matchday incidents",
          path: `${MATCHDAY}/incidents`,
          fields: [
            { key: "title", label: "Incident" },
            { key: "severity", label: "Severity" },
            { key: "occurredAt", label: "Occurred" },
          ],
          actions: [
            { label: "Triage", status: "triaged", primary: true, when: ["reported", "open", "new"] },
            { label: "Resolve", status: "resolved", when: ["triaged", "in_progress", "open"] },
          ],
        },
        {
          title: "Matchday plans",
          path: `${MATCHDAY}/matchday-plans`,
          fields: [
            { key: "title", label: "Plan" },
            { key: "kickoffAt", label: "Kickoff" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft", "planned"] },
            { label: "Go live", status: "live", when: ["approved"] },
            { label: "Close", status: "closed", when: ["live", "approved"] },
          ],
        },
        {
          title: "Matchday catering",
          path: `${NUTRITION}/matchday-catering`,
          fields: [
            { key: "title", label: "Catering" },
            { key: "headcount", label: "Headcount" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["requested", "planned", "draft"] },
            { label: "Serve", status: "served", when: ["confirmed", "approved"] },
          ],
        },
        {
          title: "Kit plans",
          path: `${KIT}/matchday-kit-plans`,
          fields: [
            { key: "title", label: "Kit plan" },
          ],
          actions: [
            { label: "Confirm", status: "confirmed", primary: true, when: ["draft", "requested", "planned"] },
            { label: "Packed", status: "packed", when: ["confirmed"] },
          ],
        },
      ]}
    />
  );
}
