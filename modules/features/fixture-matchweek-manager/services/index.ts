export {
  CompetitionService,
  getCompetitionService,
} from "./competition.service.ts";
export type {
  CompetitionListQuery,
  CreateCompetitionInput,
  UpdateCompetitionInput,
} from "./competition.service.ts";

export {
  FixtureService,
  getFixtureService,
} from "./fixture.service.ts";
export type {
  FixtureListQuery,
  CreateFixtureInput,
  UpdateFixtureInput,
} from "./fixture.service.ts";

export {
  MatchweekService,
  getMatchweekService,
} from "./matchweek.service.ts";
export type {
  MatchweekListQuery,
  CreateMatchweekInput,
  UpdateMatchweekInput,
} from "./matchweek.service.ts";

export {
  MatchweekTaskService,
  getMatchweekTaskService,
} from "./matchweek-task.service.ts";
export type {
  MatchweekTaskListQuery,
  CreateMatchweekTaskInput,
  UpdateMatchweekTaskInput,
} from "./matchweek-task.service.ts";

export {
  MatchweekSignoffService,
  getMatchweekSignoffService,
} from "./matchweek-signoff.service.ts";
export type {
  MatchweekSignoffListQuery,
  UpsertMatchweekSignoffInput,
} from "./matchweek-signoff.service.ts";

export {
  KickoffChangeService,
  getKickoffChangeService,
} from "./kickoff-change.service.ts";
export type {
  KickoffChangeListQuery,
  CreateKickoffChangeInput,
  UpdateKickoffChangeInput,
} from "./kickoff-change.service.ts";

export {
  MatchdaySquadService,
  getMatchdaySquadService,
} from "./matchday-squad.service.ts";
export type {
  MatchdaySquadListQuery,
  CreateMatchdaySquadInput,
  UpdateMatchdaySquadInput,
  SaveTeamSheetInput,
  AssignTeamSheetSlotInput,
} from "./matchday-squad.service.ts";

export {
  MatchReportService,
  getMatchReportService,
} from "./match-report.service.ts";
export type {
  MatchReportListQuery,
  CreateMatchReportInput,
  UpdateMatchReportInput,
} from "./match-report.service.ts";

export { configureFixtureMatchweekAccess } from "./access.providers.ts";
