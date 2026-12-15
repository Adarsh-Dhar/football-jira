import React from "react";
import DepartmentPage from "../components/domain/DepartmentPage";

/** Tactical: game plans, formations, lineups, set pieces, roles and decisions. */
export default function TacticalPage(props) {
  return (
    <DepartmentPage
      pageId="tactical"
      title="Tactical"
      description="Game plans, formations, lineups, set pieces and tactical decisions."
      {...props}
    />
  );
}
