import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const MKT = "/modules/media-marketing-club-communications";
const COMMS = "/modules/media-communications-management";

/**
 * MediaWorkspace: the content and media-operations queues -
 * content calendar items, campaigns, interviews, media requests,
 * press conferences, statements and accreditations.
 */
export default function MediaWorkspace() {
  return (
    <DepartmentWorkspace
      title="Media"
      subtitle="Content calendar, media requests, publications and campaigns."
      queues={[
        {
          title: "Content calendar",
          path: `${MKT}/content-items`,
          fields: [
            { key: "title", label: "Content" },
            { key: "contentType", label: "Type" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["pending", "draft", "planned"] },
            { label: "Publish", status: "published", when: ["approved"] },
          ],
        },
        {
          title: "Campaigns",
          path: `${MKT}/campaigns`,
          fields: [
            { key: "title", label: "Campaign" },
            { key: "startsOn", label: "Starts" },
            { key: "endsOn", label: "Ends" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft", "pending"] },
            { label: "Activate", status: "active", when: ["approved"] },
            { label: "End", status: "ended", when: ["active"] },
          ],
        },
        {
          title: "Media requests",
          path: `${COMMS}/media-requests`,
          fields: [
            { key: "title", label: "Request" },
            { key: "requestType", label: "Type" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["received", "pending", "new"] },
            { label: "Decline", status: "declined", when: ["received", "pending", "new"] },
          ],
        },
        {
          title: "Press conferences",
          path: `${COMMS}/press-conferences`,
          fields: [
            { key: "title", label: "Press conference" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
          actions: [
            { label: "Hold", status: "held", primary: true, when: ["scheduled", "approved"] },
            { label: "Cancel", status: "cancelled", when: ["scheduled"] },
          ],
        },
        {
          title: "Statements",
          path: `${COMMS}/statements`,
          fields: [
            { key: "title", label: "Statement" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft", "legal_review", "pending"] },
            { label: "Release", status: "released", when: ["approved"] },
          ],
        },
        {
          title: "Accreditations",
          path: `${COMMS}/accreditations`,
          fields: [
            { key: "name", label: "Accreditation" },
            { key: "organisation", label: "Organisation" },
            { key: "expiresOn", label: "Expires" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["applied", "pending", "received"] },
            { label: "Decline", status: "declined", when: ["applied", "pending", "received"] },
          ],
        },
      ]}
    />
  );
}
