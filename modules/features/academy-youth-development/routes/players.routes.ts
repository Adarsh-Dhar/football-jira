// players routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /players
//   POST   /players
//   GET    /players/:playerId
//   PATCH  /players/:playerId
//   PATCH  /players/:playerId/status
//   GET    /players/:playerId/history
//   GET    /players/:playerId/teams
//   GET    /players/:playerId/development
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
