import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/dietary-requirements.schemas.ts";
import { controller } from "../controllers/dietary-requirements.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DietaryRequirementsRead), validateQuery(listQuerySchema), auditAccess({ action: "dietary-requirements.list", resourceType: "dietary-requirements" }), controller.list);
router.post("/", requirePermission(Permission.DietaryRequirementsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "dietary-requirements.create", resourceType: "dietary-requirements" }), controller.create);
router.get("/:id", requirePermission(Permission.DietaryRequirementsRead), validateParams(idParamsSchema), auditAccess({ action: "dietary-requirements.get", resourceType: "dietary-requirements" }), controller.get);
router.patch("/:id", requirePermission(Permission.DietaryRequirementsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "dietary-requirements.update", resourceType: "dietary-requirements" }), controller.update);

export default router;
