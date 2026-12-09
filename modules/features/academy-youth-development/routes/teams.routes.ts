// teams routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /teams
//   POST   /teams
//   GET    /teams/:teamId
//   PATCH  /teams/:teamId
//   GET    /teams/:teamId/players
//   POST   /teams/:teamId/players
//   DELETE /teams/:teamId/players/:playerId
//   POST   /teams/:teamId/coaches
//   DELETE /teams/:teamId/coaches/:coachId
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
