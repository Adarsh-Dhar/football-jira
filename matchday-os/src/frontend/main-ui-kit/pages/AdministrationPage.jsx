import React from "react";
import DomainPage from "../components/domain/DomainPage";

const COMMS = "/modules/communication-internal-collaboration";
const SOP = "/modules/club-knowledge-standard-operating-procedures";

/** Administration: announcements, meetings, documents, procedures. */
export default function AdministrationPage(props) {
  return (
    <DomainPage
      pageId="administration"
      title="Administration"
      description="Club communications, meetings, shared documents and SOPs."
      panels={[
        {
          title: "Announcements",
          path: `${COMMS}/announcements?pageSize=25`,
          columns: [{ key: ["title", "body"], label: "Announcement" }],
        },
        {
          title: "Message threads",
          path: `${COMMS}/message-threads?pageSize=25`,
          columns: [{ key: "title", label: "Thread" }],
        },
        {
          title: "Meetings",
          path: `${COMMS}/meetings?pageSize=25`,
          columns: [
            { key: "title", label: "Meeting" },
            { key: "startsAt", label: "When" },
          ],
        },
        {
          title: "Action items",
          path: `${COMMS}/action-items?pageSize=25`,
          columns: [
            { key: "title", label: "Action" },
            { key: "dueOn", label: "Due" },
          ],
        },
        {
          title: "SOP documents",
          path: `${SOP}/documents?pageSize=25`,
          columns: [
            { key: "title", label: "Document" },
            { key: "docType", label: "Type" },
          ],
        },
        {
          title: "Procedures",
          path: `${SOP}/procedures?pageSize=25`,
          columns: [
            { key: "title", label: "Procedure" },
            { key: "category", label: "Category" },
          ],
        },
      ]}
      {...props}
    />
  );
}
