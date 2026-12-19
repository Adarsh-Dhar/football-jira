// Prompt helpers for the SCOUT DESK Scout Intelligence entry points.
// Kept free of @forge/bridge and @forge/react imports so the prompt
// shaping can be unit tested outside the Atlassian product runtime.

export const SCOUT_INTELLIGENCE_AGENT = Object.freeze({
  type: "forge",
  agentKey: "scout-intelligence-agent",
  agentName: "Scout Intelligence",
});

function display(value, max = 80) {
  if (value === null || value === undefined || value === "") return "";
  const text = String(value);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function targetName(target = {}) {
  return (
    display(target.playerName, 80) ||
    display(target.name, 80) ||
    display(target.title, 80) ||
    "this player"
  );
}

function shortlistTitle(shortlist = {}) {
  return display(shortlist.title, 80) || "this shortlist";
}

export function dashboardIntelligencePrompts() {
  return [
    {
      key: "department",
      label: "Department insights",
      prompt:
        "What's happening across our scouting department? Summarise pipeline health, overdue assignments, shortlist evidence and what needs the Head Scout's attention.",
    },
    {
      key: "overdue",
      label: "Overdue work",
      prompt:
        "Which scouting assignments are overdue or missing reports? Include the scouts responsible and suggested priorities.",
    },
    {
      key: "briefing",
      label: "Recruitment briefing",
      prompt:
        "Prepare an evidence-based recruitment briefing for the Recruitment Director, covering pipeline health, shortlist candidates, scout disagreements and evidence gaps.",
    },
    {
      key: "coverage",
      label: "Evidence gaps",
      prompt:
        "Which players or positions have insufficient scouting evidence before a recruitment decision? Use submitted reports only.",
    },
    {
      key: "positional",
      label: "Positional gaps",
      prompt:
        "Analyse our positional recruitment coverage: which positions have approved requirements, squad depth, active targets, shortlisted candidates and open shortlists, and where are the gaps?",
    },
  ];
}

export function playerIntelligencePrompt(target) {
  const name = targetName(target);
  const id = target?.id ? ` (target ID ${target.id})` : "";
  return `Summarise all submitted scouting reports for ${name}${id}. Identify strengths, weaknesses, scout disagreements, evidence quality and the overall recruitment assessment.`;
}

export function assignmentIntelligencePrompt(scope = "mine") {
  return scope === "all"
    ? "Which scouting assignments need attention across the department? Include overdue work, missing reports and the scouts responsible."
    : "Which of my scouting assignments need attention? Include overdue work, missing reports and what I should prioritise.";
}

export function reportsIntelligencePrompt() {
  return "Identify the differences between the submitted scouting evaluations visible to me, including conflicting recommendations, rating disagreements and evidence gaps.";
}

export function shortlistIntelligencePrompt(shortlist, targetIds = []) {
  const title = shortlistTitle(shortlist);
  const ids = (Array.isArray(targetIds) ? targetIds : [])
    .map((id) => display(id, 80))
    .filter(Boolean)
    .slice(0, 6);

  if (ids.length === 1) {
    return `Evaluate the player with target ID ${ids[0]} from the "${title}" shortlist: summarise submitted reports, strengths, weaknesses, disagreements and evidence gaps.`;
  }
  if (ids.length >= 2) {
    return `Compare these ${ids.length} players from the "${title}" shortlist and prepare an evidence-based recruitment recommendation. Target IDs: ${ids.join(", ")}.`;
  }
  return `Review the "${title}" shortlist membership, identify which players have enough submitted scouting evidence, and recommend which candidates deserve further attention.`;
}

export function genericShortlistIntelligencePrompt() {
  return "Review our recruitment shortlists, identify which candidates have enough submitted scouting evidence, and recommend which players deserve further attention.";
}

export function positionalIntelligencePrompt(position) {
  const value = display(position, 40);
  if (value) {
    return `Analyse our ${value} recruitment coverage: approved positional requirements, current squad depth, active targets, shortlisted candidates, open shortlists and the clearest gaps or next scouting priorities.`;
  }
  return "Analyse our positional recruitment coverage across all positions: approved requirements, squad depth, active targets, shortlisted candidates, open shortlists and the clearest gaps or next scouting priorities.";
}

export function normaliseAssistantPrompts(prompts) {
  const list = Array.isArray(prompts) && prompts.length > 0 ? prompts : dashboardIntelligencePrompts();
  return list
    .map((item, index) => {
      if (typeof item === "string") {
        return { key: `prompt-${index}`, label: item, prompt: item };
      }
      const prompt = display(item?.prompt ?? item?.label, 500);
      const label = display(item?.label ?? item?.prompt, 120) || prompt;
      return {
        key: item?.key || label || `prompt-${index}`,
        label,
        prompt,
      };
    })
    .filter((item) => item.prompt);
}
