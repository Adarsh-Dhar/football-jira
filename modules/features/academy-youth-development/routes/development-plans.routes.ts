// development-plans routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /players/:playerId/development-plans
//   POST   /players/:playerId/development-plans
//   GET    /development-plans/:planId
//   PATCH  /development-plans/:planId
//   POST   /development-plans/:planId/goals
//   PATCH  /development-plans/:planId/goals/:goalId
//   POST   /development-plans/:planId/reviews
//   GET    /development-plans/:planId/reviews
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
