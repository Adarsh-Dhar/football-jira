import React from "react";
import { Lozenge } from "@forge/react";

/**
 * StatusBadge renders a record status as a coloured Lozenge. The
 * appearance mapping mirrors the command-centre dashboard so statuses
 * look consistent across every dedicated screen.
 */
export function statusAppearance(status) {
  const value = String(status || "").toLowerCase();
  if (["active", "approved", "completed", "published", "paid", "clear", "eligible", "resolved", "present", "served", "returned"].includes(value)) {
    return "success";
  }
  if (["pending", "requested", "in_progress", "in-progress", "draft", "scheduled", "awaiting_review", "submitted"].includes(value)) {
    return "warning";
  }
  if (["rejected", "failed", "blocked", "cancelled", "expired", "ineligible", "critical", "absent", "severe"].includes(value)) {
    return "danger";
  }
  if (["warning", "overdue", "restricted", "doubtful", "high", "very_high"].includes(value)) {
    return "warning";
  }
  if (["open", "assessing", "rehabilitating", "modified_training"].includes(value)) {
    return "inprogress";
  }
  return "neutral";
}

export default function StatusBadge({ status, appearance }) {
  if (status === null || status === undefined || status === "") return null;
  return (
    <Lozenge appearance={appearance || statusAppearance(status)}>
      {String(status).replace(/_/g, " ")}
    </Lozenge>
  );
}
