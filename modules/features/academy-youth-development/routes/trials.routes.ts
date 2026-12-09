// trials routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /trials
//   POST   /trials
//   GET    /trials/:trialId
//   PATCH  /trials/:trialId
//   POST   /trials/:trialId/schedule
//   POST   /trials/:trialId/feedback
//   POST   /trials/:trialId/decision
//   POST   /trials/:trialId/convert-to-player
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
