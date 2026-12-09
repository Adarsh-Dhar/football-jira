import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/internal-restrictions.schemas.ts";
import { controller } from "../controllers/internal-restrictions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.InternalRestrictionsRead), validateQuery(listQuerySchema), auditAccess({ action: "internal-restrictions.list", resourceType: "internal-restrictions" }), controller.list);
router.post("/", requirePermission(Permission.InternalRestrictionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "internal-restrictions.create", resourceType: "internal-restrictions" }), controller.create);
router.get("/:id", requirePermission(Permission.InternalRestrictionsRead), validateParams(idParamsSchema), auditAccess({ action: "internal-restrictions.get", resourceType: "internal-restrictions" }), controller.get);
router.patch("/:id", requirePermission(Permission.InternalRestrictionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "internal-restrictions.update", resourceType: "internal-restrictions" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.InternalRestrictionsApprove), validateParams(idParamsSchema), auditMutation({ action: "internal-restrictions.approve", resourceType: "internal-restrictions" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.InternalRestrictionsApprove), validateParams(idParamsSchema), auditMutation({ action: "internal-restrictions.reject", resourceType: "internal-restrictions" }), controller.reject);

export default router;
