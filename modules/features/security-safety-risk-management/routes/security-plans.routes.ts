import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/security-plans.schemas.ts";
import { controller } from "../controllers/security-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SecurityPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "security-plans.list", resourceType: "security-plans" }), controller.list);
router.post("/", requirePermission(Permission.SecurityPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "security-plans.create", resourceType: "security-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.SecurityPlansRead), validateParams(idParamsSchema), auditAccess({ action: "security-plans.get", resourceType: "security-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.SecurityPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "security-plans.update", resourceType: "security-plans" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.SecurityPlansApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "security-plans.approve", resourceType: "security-plans" }), controller.approve);

export default router;
