import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/image-rights-consents.schemas.ts";
import { controller } from "../controllers/image-rights-consents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ImageRightsConsentsRead), validateQuery(listQuerySchema), auditAccess({ action: "image-rights-consents.list", resourceType: "image-rights-consents" }), controller.list);
router.post("/", requirePermission(Permission.ImageRightsConsentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "image-rights-consents.create", resourceType: "image-rights-consents" }), controller.create);
router.get("/:id", requirePermission(Permission.ImageRightsConsentsRead), validateParams(idParamsSchema), auditAccess({ action: "image-rights-consents.get", resourceType: "image-rights-consents" }), controller.get);
router.patch("/:id", requirePermission(Permission.ImageRightsConsentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "image-rights-consents.update", resourceType: "image-rights-consents" }), controller.update);

export default router;
