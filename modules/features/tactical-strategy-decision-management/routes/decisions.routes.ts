import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/decisions.schemas.ts";
import { controller } from "../controllers/decisions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DecisionsRead), validateQuery(listQuerySchema), auditAccess({ action: "decisions.list", resourceType: "decisions" }), controller.list);
router.post("/", requirePermission(Permission.DecisionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "decisions.create", resourceType: "decisions" }), controller.create);
router.get("/:id", requirePermission(Permission.DecisionsRead), validateParams(idParamsSchema), auditAccess({ action: "decisions.get", resourceType: "decisions" }), controller.get);
router.patch("/:id", requirePermission(Permission.DecisionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "decisions.update", resourceType: "decisions" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.DecisionsApprove), validateParams(idParamsSchema), auditMutation({ action: "decisions.approve", resourceType: "decisions" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.DecisionsApprove), validateParams(idParamsSchema), auditMutation({ action: "decisions.reject", resourceType: "decisions" }), controller.reject);

export default router;
