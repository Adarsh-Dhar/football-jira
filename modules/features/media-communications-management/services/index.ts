export {
  AccreditationsService,
  getAccreditationsService,
} from "./accreditations.service.ts";
export type {
  AccreditationsListQuery,
  CreateAccreditationsInput,
  UpdateAccreditationsInput,
} from "./accreditations.service.ts";

export {
  MediaRequestsService,
  getMediaRequestsService,
} from "./media-requests.service.ts";
export type {
  MediaRequestsListQuery,
  CreateMediaRequestsInput,
  UpdateMediaRequestsInput,
} from "./media-requests.service.ts";

export {
  PressConferencesService,
  getPressConferencesService,
} from "./press-conferences.service.ts";
export type {
  PressConferencesListQuery,
  CreatePressConferencesInput,
  UpdatePressConferencesInput,
} from "./press-conferences.service.ts";

export {
  StatementsService,
  getStatementsService,
} from "./statements.service.ts";
export type {
  StatementsListQuery,
  CreateStatementsInput,
  UpdateStatementsInput,
} from "./statements.service.ts";

export { configureMediaAccess } from "./access.providers.ts";