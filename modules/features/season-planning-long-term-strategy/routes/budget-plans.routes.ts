import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/budget-plans.schemas.ts";
import { controller } from "../controllers/budget-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BudgetPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "budget-plans.list", resourceType: "budget-plans" }), controller.list);
router.post("/", requirePermission(Permission.BudgetPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "budget-plans.create", resourceType: "budget-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.BudgetPlansRead), validateParams(idParamsSchema), auditAccess({ action: "budget-plans.get", resourceType: "budget-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.BudgetPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "budget-plans.update", resourceType: "budget-plans" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.BudgetPlansApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "budget-plans.approve", resourceType: "budget-plans" }), controller.approve);

export default router;
