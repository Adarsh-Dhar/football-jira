export {
  ContractService,
  getContractService,
} from "./contract.service.ts";
export type {
  ContractListQuery,
  CreateContractInput,
  UpdateContractInput,
} from "./contract.service.ts";

export {
  RenewalService,
  getRenewalService,
} from "./renewal.service.ts";
export type {
  RenewalListQuery,
  CreateRenewalInput,
  UpdateRenewalInput,
} from "./renewal.service.ts";

export {
  LoanService,
  getLoanService,
} from "./loan.service.ts";
export type {
  LoanListQuery,
  CreateLoanInput,
  UpdateLoanInput,
} from "./loan.service.ts";

export {
  TransferService,
  getTransferService,
} from "./transfer.service.ts";
export type {
  TransferListQuery,
  CreateTransferInput,
  UpdateTransferInput,
} from "./transfer.service.ts";

export {
  RegistrationService,
  getRegistrationService,
} from "./registration.service.ts";
export type {
  RegistrationListQuery,
  CreateRegistrationInput,
  UpdateRegistrationInput,
} from "./registration.service.ts";

export {
  TransferWindowService,
  getTransferWindowService,
} from "./transfer-window.service.ts";
export type {
  TransferWindowListQuery,
  CreateTransferWindowInput,
  UpdateTransferWindowInput,
} from "./transfer-window.service.ts";

export {
  AgentService,
  getAgentService,
} from "./agent.service.ts";
export type {
  AgentListQuery,
  CreateAgentInput,
  UpdateAgentInput,
} from "./agent.service.ts";

export {
  ObligationService,
  getObligationService,
} from "./obligation.service.ts";
export type {
  ObligationListQuery,
  CreateObligationInput,
  UpdateObligationInput,
} from "./obligation.service.ts";

export {
  WorkPermitService,
  getWorkPermitService,
} from "./work-permit.service.ts";
export type {
  WorkPermitListQuery,
  CreateWorkPermitInput,
  UpdateWorkPermitInput,
} from "./work-permit.service.ts";

export { ContractsPromotionService } from "./promotion.service.ts";
export type { PromotionApplication } from "./promotion.service.ts";

export { configureCtrAccess } from "./access.providers.ts";
