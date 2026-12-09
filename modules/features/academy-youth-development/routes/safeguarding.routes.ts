// safeguarding routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   POST   /safeguarding/reports
//   GET    /safeguarding/cases
//   GET    /safeguarding/cases/:caseId
//   PATCH  /safeguarding/cases/:caseId
//   POST   /safeguarding/cases/:caseId/assign
//   PATCH  /safeguarding/cases/:caseId/status
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
