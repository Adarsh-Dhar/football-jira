import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/family-travel.schemas.ts";
import { controller } from "../controllers/family-travel.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FamilyTravelRead), validateQuery(listQuerySchema), auditAccess({ action: "family-travel.list", resourceType: "family-travel" }), controller.list);
router.post("/", requirePermission(Permission.FamilyTravelManage), idempotency(), validateBody(createSchema), auditMutation({ action: "family-travel.create", resourceType: "family-travel" }), controller.create);
router.get("/:id", requirePermission(Permission.FamilyTravelRead), validateParams(idParamsSchema), auditAccess({ action: "family-travel.get", resourceType: "family-travel" }), controller.get);
router.patch("/:id", requirePermission(Permission.FamilyTravelManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "family-travel.update", resourceType: "family-travel" }), controller.update);

export default router;
