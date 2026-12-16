import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const AI = "/modules/ai-football-operations-intelligence";
const AUTO = "/modules/ai-manager-automation";
const SEASON = "/modules/season-planning-long-term-strategy";

/**
 * IntelligenceWorkspace: AI briefings, suggestions and - most
 * importantly - proposed automation actions. Every proposed action
 * stays pending until a human explicitly approves or rejects it;
 * nothing here executes financial, contractual, medical or
 * disciplinary changes on its own.
 */
export default function IntelligenceWorkspace() {
  return (
    <DepartmentWorkspace
      title="Intelligence"
      subtitle="AI briefings, recommendations and human-approved automation."
      queues={[
        {
          title: "AI briefings",
          path: `${AI}/briefings`,
          fields: [
            { key: "title", label: "Briefing" },
            { key: "briefingDate", label: "Date" },
          ],
          actions: [
            { label: "Mark ready", status: "ready", primary: true, when: ["requested", "draft", "pending"] },
          ],
        },
        {
          title: "Suggestions",
          path: `${AI}/suggestions`,
          fields: [
            { key: "title", label: "Suggestion" },
            { key: "category", label: "Category" },
          ],
          actions: [
            { label: "Accept", status: "accepted", primary: true, when: ["proposed", "received", "new"] },
            { label: "Reject", status: "rejected", when: ["proposed", "received", "new"] },
          ],
        },
        {
          title: "Proposed actions",
          path: `${AUTO}/proposed-actions`,
          subtitle: "Require explicit human approval before anything runs.",
          fields: [
            { key: "title", label: "Action" },
            { key: "actionType", label: "Type" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["proposed", "awaiting_approval", "pending"] },
            { label: "Reject", status: "rejected", when: ["proposed", "awaiting_approval", "pending"] },
          ],
        },
        {
          title: "Automation rules",
          path: `${AUTO}/automation-rules`,
          fields: [
            { key: "name", label: "Rule" },
            { key: "triggerType", label: "Trigger" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["draft", "proposed", "pending"] },
            { label: "Enable", status: "enabled", when: ["approved"] },
            { label: "Disable", status: "disabled", when: ["enabled", "active"] },
          ],
        },
        {
          title: "Season objectives",
          path: `${SEASON}/objectives`,
          fields: [
            { key: "title", label: "Objective" },
            { key: "objectiveType", label: "Type" },
            { key: "targetDate", label: "Target" },
          ],
          actions: [
            { label: "Approve", status: "approved", primary: true, when: ["proposed", "draft", "pending"] },
            { label: "Activate", status: "active", when: ["approved"] },
          ],
        },
      ]}
    />
  );
}
