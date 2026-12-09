import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/escalations.schemas.ts";
import { controller } from "../controllers/escalations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EscalationsRead), validateQuery(listQuerySchema), auditAccess({ action: "escalations.list", resourceType: "escalations" }), controller.list);
router.post("/", requirePermission(Permission.EscalationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "escalations.create", resourceType: "escalations" }), controller.create);
router.get("/:id", requirePermission(Permission.EscalationsRead), validateParams(idParamsSchema), auditAccess({ action: "escalations.get", resourceType: "escalations" }), controller.get);
router.patch("/:id", requirePermission(Permission.EscalationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "escalations.update", resourceType: "escalations" }), controller.update);
router.post("/:id/resolve", strictRateLimit, requirePermission(Permission.EscalationsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "escalations.resolve", resourceType: "escalations" }), controller.resolve);

export default router;
