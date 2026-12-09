import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/decision-rights.schemas.ts";
import { controller } from "../controllers/decision-rights.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DecisionRightsRead), validateQuery(listQuerySchema), auditAccess({ action: "decision-rights.list", resourceType: "decision-rights" }), controller.list);
router.post("/", requirePermission(Permission.DecisionRightsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "decision-rights.create", resourceType: "decision-rights" }), controller.create);
router.get("/:id", requirePermission(Permission.DecisionRightsRead), validateParams(idParamsSchema), auditAccess({ action: "decision-rights.get", resourceType: "decision-rights" }), controller.get);
router.patch("/:id", requirePermission(Permission.DecisionRightsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "decision-rights.update", resourceType: "decision-rights" }), controller.update);

export default router;
