// guardians routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /guardians
//   POST   /guardians
//   GET    /guardians/:guardianId
//   PATCH  /guardians/:guardianId
//   GET    /guardians/:guardianId/players
//   POST   /guardians/:guardianId/players
//   DELETE /guardians/:guardianId/players/:playerId
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
