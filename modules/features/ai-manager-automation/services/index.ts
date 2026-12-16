export {
  AutomationRulesService,
  getAutomationRulesService,
} from "./automation-rules.service.ts";
export type {
  AutomationRulesListQuery,
  CreateAutomationRulesInput,
  UpdateAutomationRulesInput,
} from "./automation-rules.service.ts";

export {
  ProposedActionsService,
  getProposedActionsService,
} from "./proposed-actions.service.ts";
export type {
  ProposedActionsListQuery,
  CreateProposedActionsInput,
  UpdateProposedActionsInput,
} from "./proposed-actions.service.ts";

export {
  WorkflowRunsService,
  getWorkflowRunsService,
} from "./workflow-runs.service.ts";
export type {
  WorkflowRunsListQuery,
  CreateWorkflowRunsInput,
  UpdateWorkflowRunsInput,
} from "./workflow-runs.service.ts";

export { configureAutomAccess } from "./access.providers.ts";

export {
  evaluateDomainEvent,
  executeRunAction,
  triggerMatches,
} from "./rule-engine.ts";
export type { EngineResult, RuleDefinition } from "./rule-engine.ts";

export {
  AUTOMATION_ACTION_TYPES,
  AUTO_EXECUTABLE_ACTIONS,
  getActionHandler,
  isAutoExecutable,
  isRegisteredAction,
} from "./action-handlers.ts";