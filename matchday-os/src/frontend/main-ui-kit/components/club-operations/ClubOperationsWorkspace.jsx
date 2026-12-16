import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import TravelPlanner from "./TravelPlanner";
import ItineraryBoard from "./ItineraryBoard";
import FacilitiesBoard from "./FacilitiesBoard";
import MaintenanceScheduler from "./MaintenanceScheduler";
import MatchdayOperationsBoard from "./MatchdayOperationsBoard";
import CateringWorkspace from "./CateringWorkspace";
import KitInventoryBoard from "./KitInventoryBoard";

const TRAVEL = "/modules/travel-logistics-management";
const FACIL = "/modules/facilities-infrastructure-maintenance";
const MATCHDAY = "/modules/matchday-operations-incident-centre";
const NUTRITION = "/modules/nutrition-catering-management";
const KIT = "/modules/kit-equipment-management";

const TRIP_ENTITY = {
  module: "travel-logistics-management",
  resource: "trips",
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
const PLAN_ENTITY = {
  module: "matchday-operations-incident-centre",
  resource: "matchday-plans",
  labelKey: "title",
};
const DEPARTMENT_ENTITY = {
  module: "department-management",
  resource: "departments",
  labelKey: "name",
};
const STAFF_ENTITY = {
  module: "staff-management-human-resources",
  resource: "staff",
  labelKey: "fullName",
};
const PLAYER_ENTITY = {
  module: "squad-player-coordination",
  resource: "players",
  labelKey: "fullName",
};
const SUPPLIER_ENTITY = {
  module: "finance-budgets-club-expenditure",
  resource: "suppliers",
  labelKey: "name",
};

// datetime-local inputs produce "YYYY-MM-DDTHH:mm"; the API expects
// an ISO datetime, so convert before submit.
const toIso = (value) => (value ? new Date(value).toISOString() : undefined);

/**
 * ClubOperationsWorkspace: travel itineraries and logistics,
 * facility management, equipment/kit inventory, matchday
 * operations and catering fulfilment. These are the existing
 * feature modules' own resources; no parallel task or calendar
 * service is created here.
 */
export default function ClubOperationsWorkspace() {
  return (
    <DepartmentWorkspace
      title="Club Operations"
      subtitle="Travel, facilities, kit, matchday operations and catering."
      panels={[
        <TravelPlanner key="travel" />,
        <ItineraryBoard key="itineraries" />,
        <MatchdayOperationsBoard key="matchday" />,
        <FacilitiesBoard key="facilities" />,
        <MaintenanceScheduler key="maintenance" />,
        <CateringWorkspace key="catering" />,
        <KitInventoryBoard key="kit" />,
      ]}
      queues={[
        {
          title: "Travel trips",
          path: `${TRAVEL}/trips`,
          fields: [
            { key: "title", label: "Trip" },
            { key: "destination", label: "Destination" },
            { key: "tripType", label: "Type" },
            { key: "departsAt", label: "Departs" },
          ],
          create: {
            label: "New trip",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "tripType", label: "Trip type", required: true },
              { key: "destination", label: "Destination", required: true },
              { key: "departsAt", label: "Departs at", type: "datetime-local", required: true },
              { key: "returnsAt", label: "Returns at", type: "datetime-local" },
            ],
            body: (values) => ({
              ...values,
              departsAt: toIso(values.departsAt),
              returnsAt: toIso(values.returnsAt),
            }),
          },
          actions: [
            { label: "Confirm", status: "confirmed", primary: true, when: ["planning", "draft", "requested"] },
            { label: "Start", status: "in_progress", when: ["confirmed"] },
            { label: "Complete", status: "completed", when: ["in_progress", "confirmed"] },
            { label: "Cancel", status: "cancelled", danger: true, when: ["planning", "confirmed", "in_progress"] },
          ],
        },
        {
          title: "Itineraries",
          path: `${TRAVEL}/itineraries`,
          fields: [
            { key: "title", label: "Itinerary" },
            { key: "tripId", label: "Trip" },
          ],
          create: {
            label: "New itinerary",
            fields: [
              {
                key: "tripId",
                label: "Trip",
                type: "entity",
                entity: TRIP_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              { key: "items", label: "Items", type: "textarea" },
            ],
          },
          actions: [
            { label: "Publish", status: "published", primary: true, when: ["draft"] },
          ],
        },
        {
          title: "Travel documents",
          path: `${TRAVEL}/travel-documents`,
          fields: [
            { key: "docType", label: "Document" },
            { key: "personId", label: "Person" },
            { key: "expiresOn", label: "Expires" },
          ],
          create: {
            label: "New travel document",
            fields: [
              {
                key: "tripId",
                label: "Trip",
                type: "entity",
                entity: TRIP_ENTITY,
                required: true,
              },
              {
                key: "personId",
                label: "Person",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "docType", label: "Document type", required: true },
              { key: "expiresOn", label: "Expires on", type: "date" },
            ],
          },
          actions: [
            { label: "Verify", status: "verified", primary: true, when: ["pending"] },
            { label: "Mark missing", status: "missing", danger: true, when: ["pending"] },
          ],
        },
        {
          title: "Travel disruptions",
          path: `${TRAVEL}/disruptions`,
          fields: [
            { key: "description", label: "Disruption" },
            { key: "tripId", label: "Trip" },
            { key: "reportedAt", label: "Reported" },
          ],
          create: {
            label: "Report disruption",
            fields: [
              {
                key: "tripId",
                label: "Trip",
                type: "entity",
                entity: TRIP_ENTITY,
                required: true,
              },
              { key: "description", label: "Description", type: "textarea", required: true },
              { key: "reportedAt", label: "Reported at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, reportedAt: toIso(values.reportedAt) }),
          },
          actions: [
            { label: "Start mitigating", status: "mitigating", primary: true, when: ["open"] },
            { label: "Resolve", status: "resolved", when: ["mitigating", "open"] },
          ],
        },
        {
          title: "Equipment shipments",
          path: `${TRAVEL}/equipment-shipments`,
          fields: [
            { key: "description", label: "Shipment" },
            { key: "tripId", label: "Trip" },
          ],
          create: {
            label: "New shipment",
            fields: [
              {
                key: "tripId",
                label: "Trip",
                type: "entity",
                entity: TRIP_ENTITY,
                required: true,
              },
              { key: "description", label: "Description", type: "textarea", required: true },
            ],
          },
          actions: [
            { label: "In transit", status: "in_transit", primary: true, when: ["packed"] },
            { label: "Delivered", status: "delivered", when: ["in_transit", "packed"] },
          ],
        },
        {
          title: "Facilities",
          path: `${FACIL}/facilities`,
          fields: [
            { key: "name", label: "Facility" },
            { key: "facilityType", label: "Type" },
            { key: "location", label: "Location" },
          ],
          create: {
            label: "New facility",
            fields: [
              { key: "name", label: "Name", required: true },
              { key: "facilityType", label: "Type", required: true },
              { key: "location", label: "Location" },
            ],
          },
          actions: [
            { label: "Mark limited", status: "limited", when: ["operational"] },
            { label: "Reopen", status: "operational", primary: true, when: ["limited", "closed"] },
            { label: "Close", status: "closed", danger: true, when: ["operational", "limited"] },
          ],
        },
        {
          title: "Facility repairs",
          path: `${FACIL}/repair-requests`,
          fields: [
            { key: "title", label: "Repair" },
            { key: "priority", label: "Priority" },
            { key: "facilityId", label: "Facility" },
          ],
          create: {
            label: "New repair request",
            fields: [
              {
                key: "facilityId",
                label: "Facility",
                type: "entity",
                entity: FACILITY_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              { key: "description", label: "Description", type: "textarea" },
              { key: "priority", label: "Priority" },
            ],
          },
          actions: [
            { label: "Assign", status: "assigned", primary: true, when: ["open", "reported", "new"] },
            { label: "In progress", status: "in_progress", when: ["assigned"] },
            { label: "Resolve", status: "resolved", when: ["in_progress", "assigned"] },
          ],
        },
        {
          title: "Facility assets",
          path: `${FACIL}/assets`,
          fields: [
            { key: "name", label: "Asset" },
            { key: "assetTag", label: "Tag" },
            { key: "location", label: "Location" },
          ],
          create: {
            label: "New asset",
            fields: [
              { key: "name", label: "Name", required: true },
              { key: "assetTag", label: "Asset tag" },
              { key: "category", label: "Category" },
              { key: "location", label: "Location" },
            ],
          },
          actions: [
            { label: "Send to repair", status: "repair", when: ["in_service"] },
            { label: "Return to service", status: "in_service", primary: true, when: ["repair"] },
            { label: "Retire", status: "retired", danger: true, when: ["in_service", "repair"] },
          ],
        },
        {
          title: "Maintenance schedule",
          path: `${FACIL}/maintenance-schedules`,
          fields: [
            { key: "task", label: "Task" },
            { key: "facilityId", label: "Facility" },
            { key: "nextDueOn", label: "Next due" },
          ],
          create: {
            label: "Schedule maintenance",
            fields: [
              {
                key: "facilityId",
                label: "Facility",
                type: "entity",
                entity: FACILITY_ENTITY,
                required: true,
              },
              { key: "task", label: "Task", required: true },
              { key: "nextDueOn", label: "Next due on", type: "date" },
            ],
          },
          actions: [
            { label: "Mark done", status: "done", primary: true, when: ["scheduled", "overdue"] },
          ],
        },
        {
          title: "Facility inspections",
          path: `${FACIL}/inspections`,
          fields: [
            { key: "inspectionType", label: "Inspection" },
            { key: "facilityId", label: "Facility" },
            { key: "inspectedOn", label: "Inspected" },
          ],
          create: {
            label: "New inspection",
            fields: [
              {
                key: "facilityId",
                label: "Facility",
                type: "entity",
                entity: FACILITY_ENTITY,
                required: true,
              },
              { key: "inspectionType", label: "Inspection type", required: true },
              { key: "inspectedOn", label: "Inspected on", type: "date" },
              { key: "result", label: "Result" },
            ],
          },
          actions: [
            { label: "Pass", status: "passed", primary: true, when: ["scheduled"] },
            { label: "Fail", status: "failed", danger: true, when: ["scheduled"] },
          ],
        },
        {
          title: "Vehicles",
          path: `${FACIL}/vehicles`,
          fields: [
            { key: "registration", label: "Registration" },
            { key: "vehicleType", label: "Type" },
            { key: "nextServiceOn", label: "Next service" },
          ],
          create: {
            label: "New vehicle",
            fields: [
              { key: "registration", label: "Registration", required: true },
              { key: "vehicleType", label: "Vehicle type", required: true },
              { key: "nextServiceOn", label: "Next service on", type: "date" },
            ],
          },
          actions: [
            { label: "Check out", status: "in_use", primary: true, when: ["available"] },
            { label: "Return", status: "available", when: ["in_use"] },
            { label: "Maintenance", status: "maintenance", when: ["available", "in_use"] },
          ],
        },
        {
          title: "Matchday plans",
          path: `${MATCHDAY}/matchday-plans`,
          fields: [
            { key: "title", label: "Plan" },
            { key: "fixtureId", label: "Fixture" },
            { key: "startsAt", label: "Starts" },
          ],
          create: {
            label: "New matchday plan",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
              },
              { key: "startsAt", label: "Starts at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, startsAt: toIso(values.startsAt) }),
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
            { label: "Go live", status: "live", when: ["approved"] },
            { label: "Close", status: "closed", when: ["live", "approved"] },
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
          create: {
            label: "Report incident",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "severity", label: "Severity", required: true },
              { key: "location", label: "Location" },
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
              },
              { key: "occurredAt", label: "Occurred at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, occurredAt: toIso(values.occurredAt) }),
          },
          actions: [
            { label: "Triage", status: "triaged", primary: true, when: ["reported"] },
            {
              label: "Resolve",
              method: "POST",
              endpoint: "resolve",
              when: ["triaged", "reported"],
            },
          ],
        },
        {
          title: "Matchday checklist",
          path: `${MATCHDAY}/checklist-items`,
          fields: [
            { key: "title", label: "Item" },
            { key: "departmentId", label: "Department" },
            { key: "dueAt", label: "Due" },
          ],
          create: {
            label: "New checklist item",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "planId",
                label: "Plan",
                type: "entity",
                entity: PLAN_ENTITY,
              },
              {
                key: "departmentId",
                label: "Department",
                type: "entity",
                entity: DEPARTMENT_ENTITY,
              },
              {
                key: "ownerId",
                label: "Owner",
                type: "entity",
                entity: STAFF_ENTITY,
              },
              { key: "dueAt", label: "Due at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, dueAt: toIso(values.dueAt) }),
          },
          actions: [
            {
              label: "Complete",
              method: "POST",
              endpoint: "complete",
              primary: true,
              when: ["open"],
            },
            { label: "Block", status: "blocked", danger: true, when: ["open"] },
          ],
        },
        {
          title: "Matchday catering",
          path: `${NUTRITION}/matchday-catering`,
          fields: [
            { key: "mealType", label: "Meal" },
            { key: "servingTime", label: "Serving" },
            { key: "fixtureId", label: "Fixture" },
          ],
          create: {
            label: "New catering order",
            fields: [
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
                required: true,
              },
              { key: "mealType", label: "Meal type", required: true },
              { key: "servingTime", label: "Serving time", type: "time" },
            ],
          },
          actions: [
            { label: "Confirm", status: "confirmed", primary: true, when: ["planned"] },
            { label: "Mark served", status: "served", when: ["confirmed", "planned"] },
          ],
        },
        {
          title: "Catering orders",
          path: `${NUTRITION}/catering-orders`,
          fields: [
            { key: "orderDate", label: "Order date" },
            { key: "supplierId", label: "Supplier" },
            { key: "eventRef", label: "Event" },
          ],
          create: {
            label: "New catering order",
            fields: [
              {
                key: "supplierId",
                label: "Supplier",
                type: "entity",
                entity: SUPPLIER_ENTITY,
              },
              { key: "eventRef", label: "Event ref" },
              { key: "orderDate", label: "Order date", type: "date" },
            ],
          },
          actions: [
            { label: "Confirm", status: "confirmed", primary: true, when: ["requested"] },
            { label: "Mark delivered", status: "delivered", when: ["confirmed"] },
          ],
        },
        {
          title: "Menus",
          path: `${NUTRITION}/menus`,
          fields: [
            { key: "name", label: "Menu" },
            { key: "mealType", label: "Meal type" },
          ],
          create: {
            label: "New menu",
            fields: [
              { key: "name", label: "Name", required: true },
              { key: "mealType", label: "Meal type", required: true },
              { key: "items", label: "Items", type: "textarea" },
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
          title: "Kit inventory",
          path: `${KIT}/items`,
          fields: [
            { key: "name", label: "Item" },
            { key: "category", label: "Category" },
            { key: "sku", label: "SKU" },
          ],
          create: {
            label: "New kit item",
            fields: [
              { key: "name", label: "Name", required: true },
              { key: "category", label: "Category", required: true },
              { key: "sku", label: "SKU" },
              { key: "size", label: "Size" },
            ],
          },
          actions: [
            { label: "Send to repair", status: "repair", when: ["in_stock", "issued"] },
            { label: "Return to stock", status: "in_stock", primary: true, when: ["repair", "issued"] },
            { label: "Retire", status: "retired", danger: true, when: ["in_stock", "repair"] },
          ],
        },
        {
          title: "Kit orders",
          path: `${KIT}/orders`,
          fields: [
            { key: "description", label: "Order" },
            { key: "supplier", label: "Supplier" },
            { key: "orderedOn", label: "Ordered" },
          ],
          create: {
            label: "New kit order",
            fields: [
              { key: "supplier", label: "Supplier", required: true },
              { key: "description", label: "Description", type: "textarea", required: true },
              { key: "orderedOn", label: "Ordered on", type: "date" },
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
            { label: "Mark ordered", status: "ordered", when: ["requested", "approved"] },
            { label: "Mark delivered", status: "delivered", when: ["ordered"] },
          ],
        },
        {
          title: "Matchday kit plans",
          path: `${KIT}/matchday-kit-plans`,
          fields: [
            { key: "kitType", label: "Kit" },
            { key: "fixtureId", label: "Fixture" },
            { key: "notes", label: "Notes" },
          ],
          create: {
            label: "New kit plan",
            fields: [
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
                required: true,
              },
              { key: "kitType", label: "Kit type", required: true },
              { key: "notes", label: "Notes", type: "textarea" },
            ],
          },
          actions: [
            { label: "Confirm", status: "confirmed", primary: true, when: ["draft"] },
            { label: "Mark packed", status: "packed", when: ["confirmed"] },
          ],
        },
        {
          title: "Kit readiness",
          path: `${KIT}/readiness-checklists`,
          fields: [
            { key: "title", label: "Checklist" },
            { key: "fixtureId", label: "Fixture" },
          ],
          create: {
            label: "New readiness checklist",
            fields: [
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              { key: "items", label: "Items", type: "textarea" },
            ],
          },
          actions: [
            { label: "Mark complete", status: "complete", primary: true, when: ["open"] },
          ],
        },
      ]}
    />
  );
}
