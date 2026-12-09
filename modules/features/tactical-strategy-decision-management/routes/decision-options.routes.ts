import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/decision-options.schemas.ts";
import { controller } from "../controllers/decision-options.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DecisionOptionsRead), validateQuery(listQuerySchema), auditAccess({ action: "decision-options.list", resourceType: "decision-options" }), controller.list);
router.post("/", requirePermission(Permission.DecisionOptionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "decision-options.create", resourceType: "decision-options" }), controller.create);
router.get("/:id", requirePermission(Permission.DecisionOptionsRead), validateParams(idParamsSchema), auditAccess({ action: "decision-options.get", resourceType: "decision-options" }), controller.get);
router.patch("/:id", requirePermission(Permission.DecisionOptionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "decision-options.update", resourceType: "decision-options" }), controller.update);

export default router;
