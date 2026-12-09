// attendance routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /sessions/:sessionId/attendance
//   PUT    /sessions/:sessionId/attendance
//   PATCH  /sessions/:sessionId/players/:playerId
//   GET    /players/:playerId/history
//   GET    /teams/:teamId/summary
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
