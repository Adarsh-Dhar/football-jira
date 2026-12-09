import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/expense-reports.schemas.ts";
import { controller } from "../controllers/expense-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ExpenseReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "expense-reports.list", resourceType: "expense-reports" }), controller.list);
router.post("/", requirePermission(Permission.ExpenseReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "expense-reports.create", resourceType: "expense-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.ExpenseReportsRead), validateParams(idParamsSchema), auditAccess({ action: "expense-reports.get", resourceType: "expense-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.ExpenseReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "expense-reports.update", resourceType: "expense-reports" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ExpenseReportsApprove), validateParams(idParamsSchema), auditMutation({ action: "expense-reports.approve", resourceType: "expense-reports" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ExpenseReportsApprove), validateParams(idParamsSchema), auditMutation({ action: "expense-reports.reject", resourceType: "expense-reports" }), controller.reject);

export default router;
