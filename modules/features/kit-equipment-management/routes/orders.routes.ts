import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/orders.schemas.ts";
import { controller } from "../controllers/orders.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.OrdersRead), validateQuery(listQuerySchema), auditAccess({ action: "orders.list", resourceType: "orders" }), controller.list);
router.post("/", requirePermission(Permission.OrdersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "orders.create", resourceType: "orders" }), controller.create);
router.get("/:id", requirePermission(Permission.OrdersRead), validateParams(idParamsSchema), auditAccess({ action: "orders.get", resourceType: "orders" }), controller.get);
router.patch("/:id", requirePermission(Permission.OrdersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "orders.update", resourceType: "orders" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.OrdersApprove), validateParams(idParamsSchema), auditMutation({ action: "orders.approve", resourceType: "orders" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.OrdersApprove), validateParams(idParamsSchema), auditMutation({ action: "orders.reject", resourceType: "orders" }), controller.reject);

export default router;
