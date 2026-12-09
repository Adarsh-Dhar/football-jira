import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/leave-requests.schemas.ts";
import { controller } from "../controllers/leave-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.LeaveRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "leave-requests.list", resourceType: "leave-requests" }), controller.list);
router.post("/", requirePermission(Permission.LeaveRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "leave-requests.create", resourceType: "leave-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.LeaveRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "leave-requests.get", resourceType: "leave-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.LeaveRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "leave-requests.update", resourceType: "leave-requests" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.LeaveRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "leave-requests.approve", resourceType: "leave-requests" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.LeaveRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "leave-requests.reject", resourceType: "leave-requests" }), controller.reject);

export default router;
