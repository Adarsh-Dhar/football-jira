import { pending } from "./pending.ts";

export const safeguardingController = {
  listCases: pending("GET /safeguarding/cases"),
  createReport: pending("POST /safeguarding/reports"),
  getCase: pending("GET /safeguarding/cases/:caseId"),
  assignCase: pending(
    "POST /safeguarding/cases/:caseId/assign",
  ),
  updateCase: pending(
    "PATCH /safeguarding/cases/:caseId",
  ),
  recordAction: pending(
    "POST /safeguarding/cases/:caseId/actions",
  ),
  recordReview: pending(
    "POST /safeguarding/cases/:caseId/reviews",
  ),
  getAuditHistory: pending(
    "GET /safeguarding/cases/:caseId/audit",
  ),
};
