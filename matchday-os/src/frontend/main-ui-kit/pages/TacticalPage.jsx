import React from "react";
import DomainPage from "../components/domain/DomainPage";

const TACT = "/modules/tactical-strategy-decision-management";

/** Tactical: game plans, formations, lineups, set pieces, decisions. */
export default function TacticalPage(props) {
  return (
    <DomainPage
      pageId="tactical"
      title="Tactical"
      description="Game plans, formations, lineups, set pieces and tactical decisions."
      panels={[
        {
          title: "Game plans",
          path: `${TACT}/game-plans?pageSize=25`,
          columns: [
            { key: "title", label: "Plan" },
            { key: "formation", label: "Formation" },
          ],
        },
        {
          title: "Formations",
          path: `${TACT}/formations?pageSize=25`,
          columns: [{ key: ["name", "title"], label: "Formation" }],
        },
        {
          title: "Lineups",
          path: `${TACT}/lineups?pageSize=25`,
          columns: [{ key: "status", label: "Status" }],
        },
        {
          title: "Set pieces",
          path: `${TACT}/set-pieces?pageSize=25`,
          columns: [
            { key: "name", label: "Set piece" },
            { key: "setPieceType", label: "Type" },
          ],
        },
        {
          title: "Opposition analysis",
          path: `${TACT}/opposition-analyses?pageSize=25`,
          columns: [
            { key: "opponent", label: "Opponent" },
            { key: "summaryRef", label: "Summary" },
          ],
        },
        {
          title: "Decisions",
          path: `${TACT}/decisions?pageSize=25`,
          columns: [
            { key: ["title", "decisionId"], label: "Decision" },
            { key: "rationale", label: "Rationale" },
          ],
        },
      ]}
      {...props}
    />
  );
}
