import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  createSchema, expenseReportParamsSchema, listQuerySchema,
} from "../schemas/reimbursements.schemas.ts";
import { controller } from "../controllers/reimbursements.controller.ts";

/**
 * Reimbursement ledger routes. Mounted under /expense-reports so the
 * report id is the path parameter:
 * GET/POST /expense-reports/:id/reimbursements.
 */
const router = Router();
router.use(authenticate(), requireClubContext());

router.get(
  "/:id/reimbursements",
  requirePermission(Permission.ExpenseReportsRead),
  validateParams(expenseReportParamsSchema),
  validateQuery(listQuerySchema),
  auditAccess({ action: "reimbursements.list", resourceType: "reimbursements" }),
  controller.list,
);
router.post(
  "/:id/reimbursements",
  requirePermission(Permission.ExpenseReportsApprove),
  validateParams(expenseReportParamsSchema),
  idempotency(),
  validateBody(createSchema),
  auditMutation({ action: "reimbursements.record", resourceType: "reimbursements" }),
  controller.create,
);

export default router;
