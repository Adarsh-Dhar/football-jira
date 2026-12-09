// pathways routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /pathways
//   POST   /pathways
//   GET    /pathways/:pathwayId
//   PATCH  /pathways/:pathwayId
//   GET    /players/:playerId/progression
//   POST   /players/:playerId/transitions
//   POST   /transitions/:transitionId/approve
//   POST   /transitions/:transitionId/reject
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
