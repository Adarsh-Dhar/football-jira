import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/purchase-requests.schemas.ts";
import { controller } from "../controllers/purchase-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PurchaseRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "purchase-requests.list", resourceType: "purchase-requests" }), controller.list);
router.post("/", requirePermission(Permission.PurchaseRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "purchase-requests.create", resourceType: "purchase-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.PurchaseRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "purchase-requests.get", resourceType: "purchase-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.PurchaseRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "purchase-requests.update", resourceType: "purchase-requests" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.PurchaseRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "purchase-requests.approve", resourceType: "purchase-requests" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.PurchaseRequestsApprove), validateParams(idParamsSchema), auditMutation({ action: "purchase-requests.reject", resourceType: "purchase-requests" }), controller.reject);

export default router;
