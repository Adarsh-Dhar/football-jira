import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/accommodations.schemas.ts";
import { controller } from "../controllers/accommodations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AccommodationsRead), validateQuery(listQuerySchema), auditAccess({ action: "accommodations.list", resourceType: "accommodations" }), controller.list);
router.post("/", requirePermission(Permission.AccommodationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "accommodations.create", resourceType: "accommodations" }), controller.create);
router.get("/:id", requirePermission(Permission.AccommodationsRead), validateParams(idParamsSchema), auditAccess({ action: "accommodations.get", resourceType: "accommodations" }), controller.get);
router.patch("/:id", requirePermission(Permission.AccommodationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "accommodations.update", resourceType: "accommodations" }), controller.update);

export default router;
