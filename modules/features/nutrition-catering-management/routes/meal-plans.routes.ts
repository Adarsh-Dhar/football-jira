import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/meal-plans.schemas.ts";
import { controller } from "../controllers/meal-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MealPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "meal-plans.list", resourceType: "meal-plans" }), controller.list);
router.post("/", requirePermission(Permission.MealPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "meal-plans.create", resourceType: "meal-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.MealPlansRead), validateParams(idParamsSchema), auditAccess({ action: "meal-plans.get", resourceType: "meal-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.MealPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "meal-plans.update", resourceType: "meal-plans" }), controller.update);

export default router;
