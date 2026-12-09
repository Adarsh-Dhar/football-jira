import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/equipment-shipments.schemas.ts";
import { controller } from "../controllers/equipment-shipments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.EquipmentShipmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "equipment-shipments.list", resourceType: "equipment-shipments" }), controller.list);
router.post("/", requirePermission(Permission.EquipmentShipmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "equipment-shipments.create", resourceType: "equipment-shipments" }), controller.create);
router.get("/:id", requirePermission(Permission.EquipmentShipmentsRead), validateParams(idParamsSchema), auditAccess({ action: "equipment-shipments.get", resourceType: "equipment-shipments" }), controller.get);
router.patch("/:id", requirePermission(Permission.EquipmentShipmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "equipment-shipments.update", resourceType: "equipment-shipments" }), controller.update);

export default router;
