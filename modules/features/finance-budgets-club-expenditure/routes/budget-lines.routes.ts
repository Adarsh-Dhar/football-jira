import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/budget-lines.schemas.ts";
import { controller } from "../controllers/budget-lines.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BudgetLinesRead), validateQuery(listQuerySchema), auditAccess({ action: "budget-lines.list", resourceType: "budget-lines" }), controller.list);
router.post("/", requirePermission(Permission.BudgetLinesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "budget-lines.create", resourceType: "budget-lines" }), controller.create);
router.get("/:id", requirePermission(Permission.BudgetLinesRead), validateParams(idParamsSchema), auditAccess({ action: "budget-lines.get", resourceType: "budget-lines" }), controller.get);
router.patch("/:id", requirePermission(Permission.BudgetLinesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "budget-lines.update", resourceType: "budget-lines" }), controller.update);

export default router;
