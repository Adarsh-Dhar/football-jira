import React from "react";
import DomainPage from "../components/domain/DomainPage";

const MKTG = "/modules/media-marketing-club-communications";
const MEDCOMMS = "/modules/media-communications-management";

/** Media: content, campaigns, media requests and press work. */
export default function MediaPage(props) {
  return (
    <DomainPage
      pageId="media"
      title="Media & Communications"
      description="Content pipeline, campaigns, media requests and press activity."
      panels={[
        {
          title: "Content items",
          path: `${MKTG}/content-items?pageSize=25`,
          columns: [
            { key: "title", label: "Content" },
            { key: "contentType", label: "Type" },
            { key: "publishAt", label: "Publish" },
          ],
        },
        {
          title: "Calendar entries",
          path: `${MKTG}/calendar-entries?pageSize=25`,
          columns: [
            { key: "title", label: "Entry" },
            { key: "startsAt", label: "When" },
          ],
        },
        {
          title: "Campaigns",
          path: `${MKTG}/campaigns?pageSize=25`,
          columns: [
            { key: "title", label: "Campaign" },
            { key: "endsOn", label: "Ends" },
          ],
        },
        {
          title: "Media requests",
          path: `${MEDCOMMS}/media-requests?pageSize=25`,
          columns: [
            { key: "title", label: "Request" },
            { key: "outlet", label: "Outlet" },
            { key: "requestedBy", label: "Requested by" },
            { key: "dueAt", label: "Due" },
          ],
        },
        {
          title: "Press conferences",
          path: `${MEDCOMMS}/press-conferences?pageSize=25`,
          columns: [
            { key: "title", label: "Conference" },
            { key: "startsAt", label: "When" },
          ],
        },
        {
          title: "Performance reports",
          path: `${MKTG}/performance-reports?pageSize=25`,
          columns: [{ key: ["title", "name", "period"], label: "Report" }],
        },
      ]}
      {...props}
    />
  );
}
