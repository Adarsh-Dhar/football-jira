import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/support-requests.schemas.ts";
import { controller } from "../controllers/support-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SupportRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "support-requests.list", resourceType: "support-requests" }), controller.list);
router.post("/", requirePermission(Permission.SupportRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "support-requests.create", resourceType: "support-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.SupportRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "support-requests.get", resourceType: "support-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.SupportRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "support-requests.update", resourceType: "support-requests" }), controller.update);

export default router;
