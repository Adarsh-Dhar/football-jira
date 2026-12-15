// player-pr-personal-branding-reputation backend module.
//
// This file is the module's entry point. The main server
// mounts the exported router. All module-specific routes,
// middleware, controllers, services, repositories, schemas,
// policies, jobs, events, migrations and tests live inside
// this directory so the module can be built and tested
// independently.
import { Router } from "express";
import routes from "./routes/index.ts";
import {
  errorHandler,
  notFound,
} from "./middleware/index.ts";

import {
  confidentialFieldFilter,
  registerSensitiveFields,
} from "../../shared/permissions/index.ts";

// Confidential field policy for this module. Registered field
// names require "<domain>.restricted.<class>.read" on top of the
// resource read permission; writes are rejected earlier inside
// authenticate() when the principal lacks the grant.
registerSensitiveFields("ppr", [
  { field: "incident_details", cls: "personal" },
  { field: "personal_statement", cls: "personal" },
  { field: "reputation_details", cls: "personal" },
  { field: "private_notes", cls: "personal" },
  { field: "notes", cls: "personal" },
  { field: "positioning", cls: "personal" },
  { field: "date_of_birth", cls: "personal" },
  { field: "address", cls: "personal" },
  { field: "phone", cls: "personal" },
  { field: "email", cls: "personal" },
  { field: "social_handles", cls: "personal" },
]);

const router = Router();

router.use(confidentialFieldFilter("ppr"));
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export {
  createPprJobSystem,
  pprJobHandlers,
} from "./jobs/index.ts";
export * from "./events/index.ts";
export * from "./utils/index.ts";
export {
  configurePprAccess,
  AssetLibraryService,
  BrandPartnershipsService,
  BrandProfilesService,
  BriefingsService,
  ContentCalendarService,
  ImageRightsConsentsService,
  MediaAppearancesService,
  MediaRequestsService,
  MediaTrainingService,
  ReputationIncidentsService,
  SponsorObligationsService,
  StatementsService,
} from "./services/index.ts";

export default router;
