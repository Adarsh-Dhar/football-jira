import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import AskAIChat from "./AskAIChat";
import BriefingDetail from "./BriefingDetail";
import RecommendationDetail from "./RecommendationDetail";
import AutomationRuleEditor from "./AutomationRuleEditor";
import AutomationRunDetail from "./AutomationRunDetail";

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
      panels={[
        <AskAIChat key="ask-ai" />,
        <AutomationRuleEditor key="rule-editor" />,
      ]}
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
          detailComponent: BriefingDetail,
        },
        {
          title: "AI recommendations",
          subtitle: "Generated from live club context; accept or reject each proposal.",
          path: `${AI}/suggestions`,
          fields: [
            { key: "title", label: "Recommendation" },
            { key: "category", label: "Category" },
            { key: "explanation", label: "Explanation" },
          ],
          create: {
            label: "Generate recommendations",
            endpoint: `${AI}/suggestions/generate`,
            fields: [
              {
                key: "count",
                label: "How many",
                type: "number",
                placeholder: "3",
              },
              {
                key: "focus",
                label: "Focus area (optional)",
                placeholder: "e.g. finance, recruitment, matchday",
              },
            ],
            body: (values) => ({
              count: values.count ? Number(values.count) : undefined,
              focus: values.focus || undefined,
            }),
          },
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
          detailComponent: RecommendationDetail,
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
                required: true,
                placeholder: "e.g. fin.invoice.paid or squad.*",
              },
              {
                key: "definition",
                label: "Definition (JSON)",
                type: "textarea",
                placeholder:
                  '{"conditions":{"status":"paid"},"action":{"type":"send_notification","params":{"title":"Invoice paid"}}} — action types: create_task, send_notification, request_approval',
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
          detailComponent: AutomationRunDetail,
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
