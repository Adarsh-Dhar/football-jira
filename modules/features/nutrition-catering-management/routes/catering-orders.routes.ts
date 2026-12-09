import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/catering-orders.schemas.ts";
import { controller } from "../controllers/catering-orders.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CateringOrdersRead), validateQuery(listQuerySchema), auditAccess({ action: "catering-orders.list", resourceType: "catering-orders" }), controller.list);
router.post("/", requirePermission(Permission.CateringOrdersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "catering-orders.create", resourceType: "catering-orders" }), controller.create);
router.get("/:id", requirePermission(Permission.CateringOrdersRead), validateParams(idParamsSchema), auditAccess({ action: "catering-orders.get", resourceType: "catering-orders" }), controller.get);
router.patch("/:id", requirePermission(Permission.CateringOrdersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "catering-orders.update", resourceType: "catering-orders" }), controller.update);

export default router;
