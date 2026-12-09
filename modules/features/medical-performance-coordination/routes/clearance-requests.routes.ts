import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/clearance-requests.schemas.ts";
import { controller } from "../controllers/clearance-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ClearanceRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "clearance-requests.list", resourceType: "clearance-requests" }), controller.list);
router.post("/", requirePermission(Permission.ClearanceRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "clearance-requests.create", resourceType: "clearance-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.ClearanceRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "clearance-requests.get", resourceType: "clearance-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.ClearanceRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "clearance-requests.update", resourceType: "clearance-requests" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.ClearanceRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "clearance-requests.approve", resourceType: "clearance-requests" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.ClearanceRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "clearance-requests.reject", resourceType: "clearance-requests" }), controller.reject);

export default router;
