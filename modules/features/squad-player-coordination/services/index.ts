export {
  SquadPlayerService,
  getSquadPlayerService,
} from "./player.service.ts";
export type {
  SquadPlayerListQuery,
  CreateSquadPlayerInput,
  UpdateSquadPlayerInput,
} from "./player.service.ts";

export {
  PlayerProfileService,
  getPlayerProfileService,
} from "./player-profile.service.ts";

export {
  SquadService,
  getSquadService,
} from "./squad.service.ts";
export type {
  SquadListQuery,
  CreateSquadInput,
  UpdateSquadInput,
} from "./squad.service.ts";

export {
  SquadMembershipService,
  getSquadMembershipService,
} from "./membership.service.ts";
export type {
  SquadMembershipListQuery,
  CreateSquadMembershipInput,
  UpdateSquadMembershipInput,
} from "./membership.service.ts";

export {
  SquadAvailabilityService,
  getSquadAvailabilityService,
} from "./availability.service.ts";
export type {
  SquadAvailabilityListQuery,
  CreateSquadAvailabilityInput,
  UpdateSquadAvailabilityInput,
} from "./availability.service.ts";

export {
  SquadSelectionService,
  getSquadSelectionService,
} from "./selection.service.ts";
export type {
  SquadSelectionListQuery,
  CreateSquadSelectionInput,
  UpdateSquadSelectionInput,
} from "./selection.service.ts";

export {
  OnboardingTaskService,
  getOnboardingTaskService,
} from "./onboarding-task.service.ts";
export type {
  OnboardingTaskListQuery,
  CreateOnboardingTaskInput,
  UpdateOnboardingTaskInput,
} from "./onboarding-task.service.ts";

export {
  SquadCalendarService,
  getSquadCalendarService,
} from "./calendar.service.ts";
export type {
  SquadCalendarListQuery,
  CreateSquadCalendarInput,
  UpdateSquadCalendarInput,
} from "./calendar.service.ts";

export {
  EmergencyContactService,
  getEmergencyContactService,
} from "./emergency-contact.service.ts";
export type {
  EmergencyContactListQuery,
  CreateEmergencyContactInput,
  UpdateEmergencyContactInput,
} from "./emergency-contact.service.ts";

export {
  SquadPromotionService,
} from "./promotion.service.ts";
export type { PromotionApplication } from "./promotion.service.ts";

export { configureSquadPlayerCoordinationAccess } from "./access.providers.ts";
