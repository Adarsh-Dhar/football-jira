export {
  ApprovalsService,
  getApprovalsService,
} from "./approvals.service.ts";
export type {
  ApprovalsListQuery,
  CreateApprovalsInput,
  UpdateApprovalsInput,
} from "./approvals.service.ts";

export {
  DueDiligenceService,
  getDueDiligenceService,
} from "./due-diligence.service.ts";
export type {
  DueDiligenceListQuery,
  CreateDueDiligenceInput,
  UpdateDueDiligenceInput,
} from "./due-diligence.service.ts";

export {
  MedicalRequestsService,
  getMedicalRequestsService,
} from "./medical-requests.service.ts";
export type {
  MedicalRequestsListQuery,
  CreateMedicalRequestsInput,
  UpdateMedicalRequestsInput,
} from "./medical-requests.service.ts";

export {
  MeetingsService,
  getMeetingsService,
} from "./meetings.service.ts";
export type {
  MeetingsListQuery,
  CreateMeetingsInput,
  UpdateMeetingsInput,
} from "./meetings.service.ts";

export {
  ReportsService,
  getReportsService,
} from "./reports.service.ts";
export type {
  ReportsListQuery,
  CreateReportsInput,
  UpdateReportsInput,
} from "./reports.service.ts";

export {
  ScoutingAssignmentsService,
  getScoutingAssignmentsService,
} from "./scouting-assignments.service.ts";
export type {
  ScoutingAssignmentsListQuery,
  CreateScoutingAssignmentsInput,
  UpdateScoutingAssignmentsInput,
} from "./scouting-assignments.service.ts";

export {
  ScoutingReportsService,
  getScoutingReportsService,
} from "./scouting-reports.service.ts";
export type {
  ScoutingReportsListQuery,
  CreateScoutingReportsInput,
  UpdateScoutingReportsInput,
} from "./scouting-reports.service.ts";

export {
  ShortlistsService,
  getShortlistsService,
} from "./shortlists.service.ts";
export type {
  ShortlistsListQuery,
  CreateShortlistsInput,
  UpdateShortlistsInput,
} from "./shortlists.service.ts";

export {
  TargetsService,
  getTargetsService,
} from "./targets.service.ts";
export type {
  TargetsListQuery,
  CreateTargetsInput,
  UpdateTargetsInput,
} from "./targets.service.ts";

export {
  TrialsService,
  getTrialsService,
} from "./trials.service.ts";
export type {
  TrialsListQuery,
  CreateTrialsInput,
  UpdateTrialsInput,
} from "./trials.service.ts";

export { configureRecruitAccess } from "./access.providers.ts";