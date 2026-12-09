import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/media-requests.schemas.ts";
import { controller } from "../controllers/media-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MediaRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "media-requests.list", resourceType: "media-requests" }), controller.list);
router.post("/", requirePermission(Permission.MediaRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "media-requests.create", resourceType: "media-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.MediaRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "media-requests.get", resourceType: "media-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.MediaRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "media-requests.update", resourceType: "media-requests" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.MediaRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "media-requests.approve", resourceType: "media-requests" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.MediaRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "media-requests.reject", resourceType: "media-requests" }), controller.reject);

export default router;
