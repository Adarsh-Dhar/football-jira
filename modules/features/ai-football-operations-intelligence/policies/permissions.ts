export const Permission = {
  AgentsRead: "aiops.agents.read",
  AgentsManage: "aiops.agents.manage",
  QueriesRead: "aiops.restricted.queries.read",
  QueriesManage: "aiops.restricted.queries.manage",
  SuggestionsRead: "aiops.restricted.suggestions.read",
  SuggestionsManage: "aiops.restricted.suggestions.manage",
  SuggestionsApprove: "aiops.restricted.suggestions.approve",
  BriefingsRead: "aiops.restricted.briefings.read",
  BriefingsManage: "aiops.restricted.briefings.manage",
} as const;
