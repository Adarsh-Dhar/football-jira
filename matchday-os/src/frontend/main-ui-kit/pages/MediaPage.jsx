import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Media & Communications: content pipeline, campaigns, requests and press. */
export default function MediaPage(props) {
  return (
    <DepartmentPage
      pageId="media"
      title="Media & Communications"
      description="Content pipeline, campaigns, media requests and press activity."
      {...props}
    />
  );
}
