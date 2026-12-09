// training-sessions routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /training-sessions
//   POST   /training-sessions
//   GET    /training-sessions/:sessionId
//   PATCH  /training-sessions/:sessionId
//   DELETE /training-sessions/:sessionId
//   GET    /training-sessions/:sessionId/participants
//   POST   /training-sessions/:sessionId/participants
//   GET    /training-sessions/:sessionId/plan
//   PUT    /training-sessions/:sessionId/plan
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
