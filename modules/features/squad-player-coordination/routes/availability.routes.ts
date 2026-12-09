import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/availability.schemas.ts";
import { controller } from "../controllers/availability.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AvailabilityRead), validateQuery(listQuerySchema), auditAccess({ action: "availability.list", resourceType: "availability" }), controller.list);
router.post("/", requirePermission(Permission.AvailabilityManage), idempotency(), validateBody(createSchema), auditMutation({ action: "availability.create", resourceType: "availability" }), controller.create);
router.get("/:id", requirePermission(Permission.AvailabilityRead), validateParams(idParamsSchema), auditAccess({ action: "availability.get", resourceType: "availability" }), controller.get);
router.patch("/:id", requirePermission(Permission.AvailabilityManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "availability.update", resourceType: "availability" }), controller.update);

export default router;
