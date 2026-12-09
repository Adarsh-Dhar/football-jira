export { PlayerService, getPlayerService } from "./player.service.ts";
export { PLAYER_STATUSES, isValidStatusTransition } from "./player.service.ts";
export type {
  CreatePlayerInput,
  PlayerListQuery,
  PlayerStatus,
} from "./player.service.ts";

export { GuardianService, getGuardianService } from "./guardian.service.ts";

export { ConsentService, getConsentService } from "./consent.service.ts";

export { TeamService, getTeamService } from "./team.service.ts";
export type {
  CreateTeamInput,
  TeamListQuery,
} from "./team.service.ts";

export { CoachService, getCoachService } from "./coach.service.ts";
export type {
  CoachListQuery,
  CreateCoachInput,
} from "./coach.service.ts";

export { TrainingSessionService, getTrainingSessionService } from "./training-session.service.ts";
export type {
  CreateSessionInput,
  SessionListQuery,
} from "./training-session.service.ts";

export { AttendanceService, getAttendanceService } from "./attendance.service.ts";
export type {
  AttendanceListQuery,
  RecordAttendanceInput,
} from "./attendance.service.ts";

export { DevelopmentService, getDevelopmentService } from "./development.service.ts";
export type {
  CreateGoalInput,
  CreatePlanInput,
  PlanListQuery,
} from "./development.service.ts";

export { AssessmentService, getAssessmentService } from "./assessment.service.ts";
export type {
  AssessmentListQuery,
  CreateAssessmentInput,
  UpdateAssessmentInput,
} from "./assessment.service.ts";

export { TrialService, getTrialService } from "./trial.service.ts";
export type {
  CreateTrialApplicationInput,
  ScheduleTrialInput,
  TrialFeedbackInput,
  TrialListQuery,
} from "./trial.service.ts";

export { RegistrationService, getRegistrationService } from "./registration.service.ts";
export type {
  CreateRegistrationInput,
  RegistrationListQuery,
} from "./registration.service.ts";

export { ContractService, getContractService } from "./contract.service.ts";
export type {
  AgreementListQuery,
  CreateAgreementInput,
} from "./contract.service.ts";

export { PathwayService, getPathwayService } from "./pathway.service.ts";
export type {
  CreatePathwayInput,
  CreateStageInput,
  PathwayListQuery,
  RequestTransitionInput,
  TransitionDecisionInput,
} from "./pathway.service.ts";

export { SafeguardingService, getSafeguardingService } from "./safeguarding.service.ts";
export type {
  CaseListQuery,
  CreateReportInput,
  RecordActionInput,
  RecordReviewInput,
  UpdateCaseInput,
} from "./safeguarding.service.ts";

export { DocumentService, getDocumentService } from "./document.service.ts";
export type {
  DocumentListQuery,
  RegisterDocumentInput,
  UploadedFileInput,
  VerifyDocumentInput,
} from "./document.service.ts";

export { AcademyEventService, getAcademyEventService } from "./academy-event.service.ts";
export type {
  CreateEventInput,
  EventListQuery,
  RegisterParticipantInput,
  UpdateEventInput,
} from "./academy-event.service.ts";

export { ReportService, getReportService, REPORT_TYPES } from "./report.service.ts";
export type {
  ReportQuery,
  ReportType,
} from "./report.service.ts";

export {
  EducationService,
  ScholarshipService,
  PlacementService,
  FixtureService,
  getEducationService,
  getScholarshipService,
  getPlacementService,
  getFixtureService,
} from "./feature.service.ts";
export type {
  CommitmentListQuery,
  CreateCommitmentInput,
  ScholarshipListQuery,
  CreateScholarshipInput,
  PlacementListQuery,
  CreatePlacementInput,
  FixtureListQuery,
  CreateFixtureInput,
} from "./feature.service.ts";

export { resolvePlayerScope } from "./player-scope.ts";
export type { PlayerScope } from "./player-scope.ts";

export { configureAcademyAccess } from "./access.providers.ts";
