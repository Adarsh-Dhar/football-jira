// assessments routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /players/:playerId/assessments
//   POST   /players/:playerId/assessments
//   GET    /assessments/:assessmentId
//   PATCH  /assessments/:assessmentId
//   GET    /assessment-templates
//   POST   /assessment-templates
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
