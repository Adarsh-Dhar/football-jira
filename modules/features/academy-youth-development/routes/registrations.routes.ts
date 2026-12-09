// registrations routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /registrations
//   POST   /registrations
//   GET    /registrations/:registrationId
//   PATCH  /registrations/:registrationId
//   POST   /registrations/:registrationId/submit
//   POST   /registrations/:registrationId/approve
//   POST   /registrations/:registrationId/reject
//   POST   /registrations/:registrationId/renew
//   GET    /players/:playerId/eligibility
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
