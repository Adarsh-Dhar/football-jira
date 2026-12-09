import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/expenses.schemas.ts";
import { controller } from "../controllers/expenses.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ExpensesRead), validateQuery(listQuerySchema), auditAccess({ action: "expenses.list", resourceType: "expenses" }), controller.list);
router.post("/", requirePermission(Permission.ExpensesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "expenses.create", resourceType: "expenses" }), controller.create);
router.get("/:id", requirePermission(Permission.ExpensesRead), validateParams(idParamsSchema), auditAccess({ action: "expenses.get", resourceType: "expenses" }), controller.get);
router.patch("/:id", requirePermission(Permission.ExpensesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "expenses.update", resourceType: "expenses" }), controller.update);

export default router;
