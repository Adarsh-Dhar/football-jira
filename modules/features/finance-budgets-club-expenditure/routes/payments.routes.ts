import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  createSchema, invoiceParamsSchema, listQuerySchema,
} from "../schemas/payments.schemas.ts";
import { controller } from "../controllers/payments.controller.ts";

/**
 * Payment ledger routes. Mounted under /invoices so the invoice id
 * is the path parameter: GET/POST /invoices/:id/payments.
 */
const router = Router();
router.use(authenticate(), requireClubContext());

router.get(
  "/:id/payments",
  requirePermission(Permission.InvoicesRead),
  validateParams(invoiceParamsSchema),
  validateQuery(listQuerySchema),
  auditAccess({ action: "payments.list", resourceType: "payments" }),
  controller.list,
);
router.post(
  "/:id/payments",
  requirePermission(Permission.InvoicesApprove),
  validateParams(invoiceParamsSchema),
  idempotency(),
  validateBody(createSchema),
  auditMutation({ action: "payments.record", resourceType: "payments" }),
  controller.create,
);

export default router;
