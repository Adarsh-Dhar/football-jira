export const Permission = {
  AutomationRulesRead: "autom.automation-rules.read",
  AutomationRulesManage: "autom.automation-rules.manage",
  AutomationRulesApprove: "autom.automation-rules.approve",
  WorkflowRunsRead: "autom.workflow-runs.read",
  WorkflowRunsManage: "autom.workflow-runs.manage",
  ProposedActionsRead: "autom.restricted.proposed-actions.read",
  ProposedActionsManage: "autom.restricted.proposed-actions.manage",
  ProposedActionsApprove: "autom.restricted.proposed-actions.approve",
} as const;
