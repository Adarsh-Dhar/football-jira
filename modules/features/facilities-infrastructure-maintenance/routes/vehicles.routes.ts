import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/vehicles.schemas.ts";
import { controller } from "../controllers/vehicles.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.VehiclesRead), validateQuery(listQuerySchema), auditAccess({ action: "vehicles.list", resourceType: "vehicles" }), controller.list);
router.post("/", requirePermission(Permission.VehiclesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "vehicles.create", resourceType: "vehicles" }), controller.create);
router.get("/:id", requirePermission(Permission.VehiclesRead), validateParams(idParamsSchema), auditAccess({ action: "vehicles.get", resourceType: "vehicles" }), controller.get);
router.patch("/:id", requirePermission(Permission.VehiclesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "vehicles.update", resourceType: "vehicles" }), controller.update);

export default router;
