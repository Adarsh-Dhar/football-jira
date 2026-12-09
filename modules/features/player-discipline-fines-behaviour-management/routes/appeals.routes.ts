import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/appeals.schemas.ts";
import { controller } from "../controllers/appeals.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AppealsRead), validateQuery(listQuerySchema), auditAccess({ action: "appeals.list", resourceType: "appeals" }), controller.list);
router.post("/", requirePermission(Permission.AppealsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "appeals.create", resourceType: "appeals" }), controller.create);
router.get("/:id", requirePermission(Permission.AppealsRead), validateParams(idParamsSchema), auditAccess({ action: "appeals.get", resourceType: "appeals" }), controller.get);
router.patch("/:id", requirePermission(Permission.AppealsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "appeals.update", resourceType: "appeals" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.AppealsApprove), validateParams(idParamsSchema), auditMutation({ action: "appeals.approve", resourceType: "appeals" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.AppealsApprove), validateParams(idParamsSchema), auditMutation({ action: "appeals.reject", resourceType: "appeals" }), controller.reject);

export default router;
