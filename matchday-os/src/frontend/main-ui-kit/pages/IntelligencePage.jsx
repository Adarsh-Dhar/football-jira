import React from "react";
import DomainPage from "../components/domain/DomainPage";

const AIOPS = "/modules/ai-football-operations-intelligence";
const AUTOMATION = "/modules/ai-manager-automation";
const ELIG = "/modules/suspension-player-eligibility-management";

/** Intelligence: AI briefings, agents, automation rules, eligibility. */
export default function IntelligencePage(props) {
  return (
    <DomainPage
      pageId="intelligence"
      title="Intelligence & Automation"
      description="AI operations briefings, agents, automation rules and eligibility oversight."
      panels={[
        {
          title: "AI briefings",
          path: `${AIOPS}/briefings?pageSize=25`,
          columns: [
            { key: "title", label: "Briefing" },
            { key: "periodOn", label: "Period" },
          ],
        },
        {
          title: "AI agents",
          path: `${AIOPS}/agents?pageSize=25`,
          columns: [
            { key: "title", label: "Agent" },
            { key: "agentType", label: "Type" },
          ],
        },
        {
          title: "Queries",
          path: `${AIOPS}/queries?pageSize=25`,
          columns: [{ key: ["title", "question"], label: "Query" }],
        },
        {
          title: "Automation rules",
          path: `${AUTOMATION}/automation-rules?pageSize=25`,
          columns: [{ key: ["name", "title"], label: "Rule" }],
        },
        {
          title: "Workflow runs",
          path: `${AUTOMATION}/workflow-runs?pageSize=25`,
          columns: [{ key: ["name", "title", "status"], label: "Run" }],
        },
        {
          title: "Eligibility checks",
          path: `${ELIG}/eligibility-checks?pageSize=25`,
          columns: [
            { key: "result", label: "Result" },
            { key: "status", label: "Status" },
          ],
        },
      ]}
      {...props}
    />
  );
}
