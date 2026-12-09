import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/room-allocations.schemas.ts";
import { controller } from "../controllers/room-allocations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RoomAllocationsRead), validateQuery(listQuerySchema), auditAccess({ action: "room-allocations.list", resourceType: "room-allocations" }), controller.list);
router.post("/", requirePermission(Permission.RoomAllocationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "room-allocations.create", resourceType: "room-allocations" }), controller.create);
router.get("/:id", requirePermission(Permission.RoomAllocationsRead), validateParams(idParamsSchema), auditAccess({ action: "room-allocations.get", resourceType: "room-allocations" }), controller.get);
router.patch("/:id", requirePermission(Permission.RoomAllocationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "room-allocations.update", resourceType: "room-allocations" }), controller.update);

export default router;
