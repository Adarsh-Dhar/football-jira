import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";

const AI = "/modules/ai-football-operations-intelligence";
const AUTO = "/modules/ai-manager-automation";
const SEASON = "/modules/season-planning-long-term-strategy";

/**
 * IntelligenceWorkspace: AI briefings, suggestions and - most
 * importantly - proposed automation actions. Suggestions,
 * proposed actions, automation rules and season objectives are
 * decided through their dedicated approve/reject/accept endpoints
 * so approvals resolve and any permitted execution runs; nothing
 * here executes financial, contractual, medical or disciplinary
 * changes on its own.
 */
export default function IntelligenceWorkspace() {
  return (
    <DepartmentWorkspace
      title="Intelligence"
      subtitle="AI briefings, recommendations and human-approved automation."
      queues={[
        {
          title: "Ask AI",
          subtitle: "Questions are answered with club operational context.",
          path: `${AI}/queries`,
          fields: [
            { key: "question", label: "Question" },
            { key: "answer", label: "Answer" },
          ],
          create: {
            label: "Ask a question",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "question", label: "Question", type: "textarea", required: true },
            ],
          },
        },
        {
          title: "AI briefings",
          path: `${AI}/briefings`,
          fields: [
            { key: "title", label: "Briefing" },
            { key: "periodOn", label: "Period" },
          ],
          create: {
            label: "Generate briefing",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "periodOn", label: "Period", type: "date" },
            ],
            body: (values) => ({ ...values, generate: true }),
          },
          actions: [
            { label: "Mark ready", status: "ready", primary: true, when: ["requested"] },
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
            {
              label: "Accept",
              method: "POST",
              endpoint: "accept",
              primary: true,
              when: ["proposed"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["proposed"],
            },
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
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["proposed"],
            },
            {
              label: "Reject",
              method: "POST",
              endpoint: "reject",
              danger: true,
              when: ["proposed"],
            },
          ],
        },
        {
          title: "Automation rules",
          subtitle: "Enabled rules evaluate every domain event; sensitive actions wait for approval.",
          path: `${AUTO}/automation-rules`,
          fields: [
            { key: "title", label: "Rule" },
            { key: "triggerEvent", label: "Trigger" },
          ],
          create: {
            label: "New rule",
            fields: [
              { key: "title", label: "Title", required: true },
              {
                key: "triggerEvent",
                label: "Trigger event",
                placeholder: "e.g. fin.invoice.paid or squad.*",
              },
              {
                key: "definition",
                label: "Definition (JSON)",
                type: "textarea",
                placeholder:
                  '{"conditions":{"status":"paid"},"action":{"type":"send_notification","params":{"title":"Invoice paid"}}}',
              },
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
            { label: "Enable", status: "enabled", when: ["approved"] },
            { label: "Disable", status: "disabled", danger: true, when: ["enabled"] },
          ],
        },
        {
          title: "Automation runs",
          subtitle: "Execution history for triggered rules.",
          path: `${AUTO}/workflow-runs`,
          fields: [
            { key: "title", label: "Run" },
            { key: "attempts", label: "Attempts" },
            { key: "lastError", label: "Last error" },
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
            {
              label: "Approve",
              method: "POST",
              endpoint: "approve",
              primary: true,
              when: ["draft"],
            },
            { label: "Mark achieved", status: "achieved", when: ["approved"] },
          ],
        },
      ]}
    />
  );
}
