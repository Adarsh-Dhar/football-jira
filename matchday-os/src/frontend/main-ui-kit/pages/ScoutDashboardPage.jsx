import React from "react";

import ScoutDashboard from "../components/dashboard/ScoutDashboard";

/** SCOUT DESK Dashboard destination: scouting department overview. */
export default function ScoutDashboardPage({ onNavigate, roles = [] }) {
  return <ScoutDashboard onNavigate={onNavigate} roles={roles} />;
}
