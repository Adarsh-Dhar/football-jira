// guardian-consents routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /players/:playerId/consents
//   POST   /players/:playerId/consents
//   GET    /consents/:consentId
//   PATCH  /consents/:consentId
//   POST   /consents/:consentId/withdraw
//   GET    /players/:playerId/consents/history
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
