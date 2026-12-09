import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/brand-profiles.schemas.ts";
import { controller } from "../controllers/brand-profiles.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BrandProfilesRead), validateQuery(listQuerySchema), auditAccess({ action: "brand-profiles.list", resourceType: "brand-profiles" }), controller.list);
router.post("/", requirePermission(Permission.BrandProfilesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "brand-profiles.create", resourceType: "brand-profiles" }), controller.create);
router.get("/:id", requirePermission(Permission.BrandProfilesRead), validateParams(idParamsSchema), auditAccess({ action: "brand-profiles.get", resourceType: "brand-profiles" }), controller.get);
router.patch("/:id", requirePermission(Permission.BrandProfilesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "brand-profiles.update", resourceType: "brand-profiles" }), controller.update);

export default router;
