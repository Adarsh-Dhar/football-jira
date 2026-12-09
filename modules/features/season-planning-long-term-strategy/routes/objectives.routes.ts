import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/objectives.schemas.ts";
import { controller } from "../controllers/objectives.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ObjectivesRead), validateQuery(listQuerySchema), auditAccess({ action: "objectives.list", resourceType: "objectives" }), controller.list);
router.post("/", requirePermission(Permission.ObjectivesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "objectives.create", resourceType: "objectives" }), controller.create);
router.get("/:id", requirePermission(Permission.ObjectivesRead), validateParams(idParamsSchema), auditAccess({ action: "objectives.get", resourceType: "objectives" }), controller.get);
router.patch("/:id", requirePermission(Permission.ObjectivesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "objectives.update", resourceType: "objectives" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.ObjectivesApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "objectives.approve", resourceType: "objectives" }), controller.approve);

export default router;
