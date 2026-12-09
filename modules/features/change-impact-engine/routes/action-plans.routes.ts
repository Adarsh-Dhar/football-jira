import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/action-plans.schemas.ts";
import { controller } from "../controllers/action-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ActionPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "action-plans.list", resourceType: "action-plans" }), controller.list);
router.post("/", requirePermission(Permission.ActionPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "action-plans.create", resourceType: "action-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.ActionPlansRead), validateParams(idParamsSchema), auditAccess({ action: "action-plans.get", resourceType: "action-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.ActionPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "action-plans.update", resourceType: "action-plans" }), controller.update);

export default router;
