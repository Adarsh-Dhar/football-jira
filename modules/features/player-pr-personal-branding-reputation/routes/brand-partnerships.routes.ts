import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/brand-partnerships.schemas.ts";
import { controller } from "../controllers/brand-partnerships.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BrandPartnershipsRead), validateQuery(listQuerySchema), auditAccess({ action: "brand-partnerships.list", resourceType: "brand-partnerships" }), controller.list);
router.post("/", requirePermission(Permission.BrandPartnershipsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "brand-partnerships.create", resourceType: "brand-partnerships" }), controller.create);
router.get("/:id", requirePermission(Permission.BrandPartnershipsRead), validateParams(idParamsSchema), auditAccess({ action: "brand-partnerships.get", resourceType: "brand-partnerships" }), controller.get);
router.patch("/:id", requirePermission(Permission.BrandPartnershipsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "brand-partnerships.update", resourceType: "brand-partnerships" }), controller.update);

export default router;
