import React from "react";

import DepartmentWorkspacePage from "../components/domain/DepartmentWorkspacePage";
import MediaWorkspace from "../components/media/MediaWorkspace";

/** Media: dedicated operational workspace primary; generic records secondary. */
export default function MediaPage(props) {
  return (
    <DepartmentWorkspacePage
      pageId="media"
      title="Media"
      description="Content calendar, media requests, publications and campaigns."
      workspace={MediaWorkspace}
      {...props}
    />
  );
}
