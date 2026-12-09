import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/budgets.schemas.ts";
import { controller } from "../controllers/budgets.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BudgetsRead), validateQuery(listQuerySchema), auditAccess({ action: "budgets.list", resourceType: "budgets" }), controller.list);
router.post("/", requirePermission(Permission.BudgetsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "budgets.create", resourceType: "budgets" }), controller.create);
router.get("/:id", requirePermission(Permission.BudgetsRead), validateParams(idParamsSchema), auditAccess({ action: "budgets.get", resourceType: "budgets" }), controller.get);
router.patch("/:id", requirePermission(Permission.BudgetsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "budgets.update", resourceType: "budgets" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.BudgetsApprove), validateParams(idParamsSchema), auditMutation({ action: "budgets.approve", resourceType: "budgets" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.BudgetsApprove), validateParams(idParamsSchema), auditMutation({ action: "budgets.reject", resourceType: "budgets" }), controller.reject);

export default router;
