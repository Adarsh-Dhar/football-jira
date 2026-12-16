import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, authenticate, requireAnyPermission, requireClubContext,
  validateQuery,
} from "../middleware/index.ts";
import { overviewQuerySchema } from "../schemas/financial-overview.schemas.ts";
import { controller } from "../controllers/financial-overview.controller.ts";

/**
 * Club-wide financial overview aggregate. Any principal holding at
 * least one finance read permission may call it; the response is
 * still filtered by confidentialFieldFilter for restricted fields.
 */
const router = Router();
router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requireAnyPermission(
    Permission.BudgetsRead,
    Permission.InvoicesRead,
    Permission.PurchaseRequestsRead,
    Permission.ExpenseReportsRead,
  ),
  validateQuery(overviewQuerySchema),
  auditAccess({ action: "financial-overview.get", resourceType: "financial-overview" }),
  controller.overview,
);

export default router;
