import { describe, expect, it } from "vitest";

import {
  assignmentIntelligencePrompt,
  dashboardIntelligencePrompts,
  genericShortlistIntelligencePrompt,
  normaliseAssistantPrompts,
  playerIntelligencePrompt,
  positionalIntelligencePrompt,
  reportsIntelligencePrompt,
  SCOUT_INTELLIGENCE_AGENT,
  shortlistIntelligencePrompt,
} from "../components/recruitment/scout-intelligence-prompts";

describe("scout intelligence prompts", () => {
  it("targets the Forge Scout Intelligence agent", () => {
    expect(SCOUT_INTELLIGENCE_AGENT).toEqual({
      type: "forge",
      agentKey: "scout-intelligence-agent",
      agentName: "Scout Intelligence",
    });
  });

  it("builds a player prompt with name and target id", () => {
    const prompt = playerIntelligencePrompt({
      id: "t-1",
      title: "Player One",
      position: "CM",
    });
    expect(prompt).toContain("Player One");
    expect(prompt).toContain("target ID t-1");
    expect(prompt).toContain("submitted scouting reports");
  });

  it("builds assignment prompts for mine and all scopes", () => {
    expect(assignmentIntelligencePrompt("mine")).toContain("my scouting assignments");
    expect(assignmentIntelligencePrompt("all")).toContain("across the department");
  });

  it("keeps report prompts limited to submitted evaluations", () => {
    expect(reportsIntelligencePrompt()).toContain("submitted scouting evaluations");
  });

  it("builds shortlist prompts for review, one player and comparisons", () => {
    const shortlist = { id: "sl-1", title: "Summer shortlist" };
    expect(shortlistIntelligencePrompt(shortlist)).toContain("Summer shortlist");
    expect(shortlistIntelligencePrompt(shortlist)).toContain("membership");

    const single = shortlistIntelligencePrompt(shortlist, ["t-1"]);
    expect(single).toContain("target ID t-1");
    expect(single).not.toContain("Compare these");

    const compare = shortlistIntelligencePrompt(shortlist, ["t-1", "t-2", "t-3"]);
    expect(compare).toContain("Compare these 3 players");
    expect(compare).toContain("t-1, t-2, t-3");
  });

  it("builds positional prompts for one position or all positions", () => {
    expect(positionalIntelligencePrompt("CB")).toContain("CB recruitment coverage");
    expect(positionalIntelligencePrompt("CB")).toContain("open shortlists");
    expect(positionalIntelligencePrompt()).toContain("all positions");
  });

  it("normalises string and object prompts for the assistant", () => {
    const prompts = normaliseAssistantPrompts([
      "Plain question",
      { label: "Short label", prompt: "Full prompt" },
      { prompt: "" },
    ]);
    expect(prompts).toHaveLength(2);
    expect(prompts[0]).toMatchObject({ label: "Plain question", prompt: "Plain question" });
    expect(prompts[1]).toMatchObject({ label: "Short label", prompt: "Full prompt" });
  });

  it("falls back to dashboard prompts when none are supplied", () => {
    expect(normaliseAssistantPrompts([])).toEqual(dashboardIntelligencePrompts());
    expect(genericShortlistIntelligencePrompt()).toContain("shortlists");
  });
});
