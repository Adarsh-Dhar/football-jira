import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import AssetLibrary from "./AssetLibrary";
import PublicationCalendar from "./PublicationCalendar";
import CampaignWorkspace from "./CampaignWorkspace";
import ContentApprovalPanel from "./ContentApprovalPanel";
import MediaRequestBoard from "./MediaRequestBoard";
import PressConferenceWorkspace from "./PressConferenceWorkspace";
import CommercialDeliverables from "./CommercialDeliverables";

const MKT = "/modules/media-marketing-club-communications";
const COMMS = "/modules/media-communications-management";

const CONTENT_ENTITY = {
  module: "media-marketing-club-communications",
  resource: "content-items",
  labelKey: "title",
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
const FIXTURE_ENTITY = {
  module: "fixture-matchweek-manager",
  resource: "fixtures",
  labelTemplate: "{opponent} · {venue}",
};

// datetime-local inputs produce "YYYY-MM-DDTHH:mm"; the API expects
// an ISO datetime, so convert before submit.
const toIso = (value) => (value ? new Date(value).toISOString() : undefined);

/**
 * MediaWorkspace: the content asset library, publication
 * scheduling, distribution and commercial deliverables - content
 * items, the publishing calendar, campaigns, interviews,
 * production requests, approvals, performance reports, crisis
 * cases, media requests, press conferences, statements and
 * accreditations.
 */
export default function MediaWorkspace() {
  return (
    <DepartmentWorkspace
      title="Media"
      subtitle="Content library, publication schedule, distribution and commercial deliverables."
      panels={[
        <AssetLibrary key="assets" />,
        <PublicationCalendar key="calendar" />,
        <CampaignWorkspace key="campaigns" />,
        <ContentApprovalPanel key="approvals" />,
        <MediaRequestBoard key="requests" />,
        <PressConferenceWorkspace key="press" />,
        <CommercialDeliverables key="commercial" />,
      ]}
      queues={[
        {
          title: "Content library",
          path: `${MKT}/content-items`,
          fields: [
            { key: "title", label: "Content" },
            { key: "contentType", label: "Type" },
            { key: "publishAt", label: "Publish at" },
          ],
          create: {
            label: "New content item",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "contentType", label: "Content type", required: true },
              { key: "body", label: "Body", type: "textarea" },
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
              },
              { key: "publishAt", label: "Publish at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, publishAt: toIso(values.publishAt) }),
          },
          attachments: { category: "media-assets" },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
            {
              label: "Publish",
              method: "POST",
              endpoint: "publish",
              when: ["approved"],
            },
          ],
        },
        {
          title: "Publication calendar",
          path: `${MKT}/calendar-entries`,
          fields: [
            { key: "title", label: "Entry" },
            { key: "contentId", label: "Content" },
            { key: "startsAt", label: "Scheduled" },
          ],
          create: {
            label: "Schedule publication",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "contentId",
                label: "Content",
                type: "entity",
                entity: CONTENT_ENTITY,
                required: true,
              },
              { key: "startsAt", label: "Starts at", type: "datetime-local", required: true },
            ],
            body: (values) => ({ ...values, startsAt: toIso(values.startsAt) }),
          },
          actions: [
            { label: "Mark done", status: "done", primary: true, when: ["planned"] },
            { label: "Cancel", status: "cancelled", when: ["planned"] },
          ],
        },
        {
          title: "Campaigns",
          path: `${MKT}/campaigns`,
          fields: [
            { key: "title", label: "Campaign" },
            { key: "sponsorId", label: "Sponsor" },
            { key: "startsOn", label: "Starts" },
            { key: "endsOn", label: "Ends" },
          ],
          create: {
            label: "New campaign",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "sponsorId", label: "Sponsor ID" },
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
              when: ["draft"],
            },
            { label: "Activate", status: "active", when: ["approved"] },
            { label: "End", status: "ended", when: ["active"] },
          ],
        },
        {
          title: "Content approvals",
          path: `${MKT}/approvals`,
          fields: [
            { key: "title", label: "Approval" },
            { key: "contentId", label: "Content" },
            { key: "approverId", label: "Approver" },
          ],
          create: {
            label: "Request approval",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "contentId",
                label: "Content",
                type: "entity",
                entity: CONTENT_ENTITY,
                required: true,
              },
              {
                key: "approverId",
                label: "Approver",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["pending"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["pending"],
            },
          ],
        },
        {
          title: "Interviews",
          path: `${MKT}/interviews`,
          fields: [
            { key: "title", label: "Interview" },
            { key: "outlet", label: "Outlet" },
            { key: "startsAt", label: "Scheduled" },
          ],
          create: {
            label: "Schedule interview",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
              },
              { key: "outlet", label: "Outlet", required: true },
              { key: "startsAt", label: "Starts at", type: "datetime-local", required: true },
            ],
            body: (values) => ({ ...values, startsAt: toIso(values.startsAt) }),
          },
          actions: [
            { label: "Confirm", status: "confirmed", primary: true, when: ["requested"] },
            { label: "Mark completed", status: "completed", when: ["confirmed", "requested"] },
          ],
        },
        {
          title: "Production requests",
          path: `${MKT}/production-requests`,
          subtitle: "Commercial deliverables owed to partners and sponsors.",
          fields: [
            { key: "title", label: "Deliverable" },
            { key: "requestType", label: "Type" },
            { key: "dueOn", label: "Due" },
          ],
          create: {
            label: "New production request",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "requestType", label: "Request type", required: true },
              { key: "dueOn", label: "Due on", type: "date" },
            ],
          },
          actions: [
            { label: "Assign", status: "assigned", primary: true, when: ["requested"] },
            { label: "Mark delivered", status: "delivered", when: ["assigned", "requested"] },
          ],
        },
        {
          title: "Performance reports",
          path: `${MKT}/performance-reports`,
          fields: [
            { key: "title", label: "Report" },
            { key: "period", label: "Period" },
          ],
          create: {
            label: "Request report",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "period", label: "Period", required: true },
              { key: "storageKey", label: "Storage key" },
            ],
          },
          actions: [
            { label: "Mark ready", status: "ready", primary: true, when: ["requested"] },
          ],
        },
        {
          title: "Crisis cases",
          path: `${MKT}/crisis-cases`,
          fields: [
            { key: "title", label: "Case" },
            { key: "severity", label: "Severity" },
            { key: "plan", label: "Plan" },
          ],
          create: {
            label: "Open crisis case",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "severity", label: "Severity", required: true },
              { key: "plan", label: "Response plan", type: "textarea" },
              {
                key: "ownerId",
                label: "Owner",
                type: "entity",
                entity: STAFF_ENTITY,
              },
            ],
          },
          actions: [
            { label: "Contain", status: "contained", primary: true, when: ["open"] },
            {
              label: "Resolve",
              method: "POST",
              endpoint: "resolve",
              when: ["contained", "open"],
            },
          ],
        },
        {
          title: "Media requests",
          path: `${COMMS}/media-requests`,
          fields: [
            { key: "title", label: "Request" },
            { key: "outlet", label: "Outlet" },
            { key: "requestedBy", label: "Requested by" },
            { key: "dueAt", label: "Due" },
          ],
          create: {
            label: "New media request",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "outlet", label: "Outlet", required: true },
              { key: "requestedBy", label: "Requested by", required: true },
              { key: "dueAt", label: "Due at", type: "datetime-local" },
            ],
            body: (values) => ({ ...values, dueAt: toIso(values.dueAt) }),
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["received"],
            },
            {
              label: "Decline",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["received"],
            },
          ],
        },
        {
          title: "Press conferences",
          path: `${COMMS}/press-conferences`,
          fields: [
            { key: "title", label: "Press conference" },
            { key: "fixtureId", label: "Fixture" },
            { key: "startsAt", label: "Scheduled" },
          ],
          create: {
            label: "Schedule press conference",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
              },
              {
                key: "spokespersonId",
                label: "Spokesperson",
                type: "entity",
                entity: STAFF_ENTITY,
              },
              { key: "startsAt", label: "Starts at", type: "datetime-local", required: true },
            ],
            body: (values) => ({ ...values, startsAt: toIso(values.startsAt) }),
          },
          actions: [
            { label: "Mark held", status: "held", primary: true, when: ["scheduled"] },
            { label: "Cancel", status: "cancelled", when: ["scheduled"] },
          ],
        },
        {
          title: "Statements",
          path: `${COMMS}/statements`,
          fields: [
            { key: "title", label: "Statement" },
            { key: "spokespersonId", label: "Spokesperson" },
          ],
          create: {
            label: "Draft statement",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "body", label: "Body", type: "textarea", required: true },
              {
                key: "spokespersonId",
                label: "Spokesperson",
                type: "entity",
                entity: STAFF_ENTITY,
              },
            ],
          },
          edit: {
            label: "Edit statement",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "body", label: "Body", type: "textarea", required: true },
              {
                key: "spokespersonId",
                label: "Spokesperson",
                type: "entity",
                entity: STAFF_ENTITY,
              },
            ],
          },
          actions: [
            { label: "Submit for legal review", status: "legal_review", when: ["draft"] },
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["legal_review", "draft"],
            },
            { label: "Release", status: "released", when: ["approved"] },
          ],
        },
        {
          title: "Accreditations",
          path: `${COMMS}/accreditations`,
          fields: [
            { key: "title", label: "Accreditation" },
            { key: "outlet", label: "Outlet" },
            { key: "applicant", label: "Applicant" },
            { key: "fixtureId", label: "Fixture" },
          ],
          create: {
            label: "New accreditation",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "outlet", label: "Outlet", required: true },
              { key: "applicant", label: "Applicant", required: true },
              {
                key: "fixtureId",
                label: "Fixture",
                type: "entity",
                entity: FIXTURE_ENTITY,
              },
            ],
          },
          actions: [
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["applied"],
            },
            {
              label: "Decline",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["applied"],
            },
          ],
        },
      ]}
    />
  );
}
