import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/gps-imports.schemas.ts";
import { controller } from "../controllers/gps-imports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.GpsImportsRead), validateQuery(listQuerySchema), auditAccess({ action: "gps-imports.list", resourceType: "gps-imports" }), controller.list);
router.post("/", requirePermission(Permission.GpsImportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "gps-imports.create", resourceType: "gps-imports" }), controller.create);
router.get("/:id", requirePermission(Permission.GpsImportsRead), validateParams(idParamsSchema), auditAccess({ action: "gps-imports.get", resourceType: "gps-imports" }), controller.get);
router.patch("/:id", requirePermission(Permission.GpsImportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "gps-imports.update", resourceType: "gps-imports" }), controller.update);

export default router;
