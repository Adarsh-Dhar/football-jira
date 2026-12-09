// coaches routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /coaches
//   POST   /coaches
//   GET    /coaches/:coachId
//   PATCH  /coaches/:coachId
//   GET    /coaches/:coachId/teams
//   GET    /coaches/:coachId/qualifications
//   POST   /coaches/:coachId/qualifications
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
