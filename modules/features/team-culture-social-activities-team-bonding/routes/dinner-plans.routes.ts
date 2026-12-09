import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/dinner-plans.schemas.ts";
import { controller } from "../controllers/dinner-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DinnerPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "dinner-plans.list", resourceType: "dinner-plans" }), controller.list);
router.post("/", requirePermission(Permission.DinnerPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "dinner-plans.create", resourceType: "dinner-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.DinnerPlansRead), validateParams(idParamsSchema), auditAccess({ action: "dinner-plans.get", resourceType: "dinner-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.DinnerPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "dinner-plans.update", resourceType: "dinner-plans" }), controller.update);

export default router;
