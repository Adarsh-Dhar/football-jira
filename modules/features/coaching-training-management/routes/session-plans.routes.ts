import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/session-plans.schemas.ts";
import { controller } from "../controllers/session-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SessionPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "session-plans.list", resourceType: "session-plans" }), controller.list);
router.post("/", requirePermission(Permission.SessionPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "session-plans.create", resourceType: "session-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.SessionPlansRead), validateParams(idParamsSchema), auditAccess({ action: "session-plans.get", resourceType: "session-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.SessionPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "session-plans.update", resourceType: "session-plans" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.SessionPlansApprove), validateParams(idParamsSchema), auditMutation({ action: "session-plans.approve", resourceType: "session-plans" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.SessionPlansApprove), validateParams(idParamsSchema), auditMutation({ action: "session-plans.reject", resourceType: "session-plans" }), controller.reject);

export default router;
