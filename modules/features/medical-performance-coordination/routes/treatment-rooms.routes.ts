import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/treatment-rooms.schemas.ts";
import { controller } from "../controllers/treatment-rooms.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TreatmentRoomsRead), validateQuery(listQuerySchema), auditAccess({ action: "treatment-rooms.list", resourceType: "treatment-rooms" }), controller.list);
router.post("/", requirePermission(Permission.TreatmentRoomsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "treatment-rooms.create", resourceType: "treatment-rooms" }), controller.create);
router.get("/:id", requirePermission(Permission.TreatmentRoomsRead), validateParams(idParamsSchema), auditAccess({ action: "treatment-rooms.get", resourceType: "treatment-rooms" }), controller.get);
router.patch("/:id", requirePermission(Permission.TreatmentRoomsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "treatment-rooms.update", resourceType: "treatment-rooms" }), controller.update);

export default router;
