import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/media-appearances.schemas.ts";
import { controller } from "../controllers/media-appearances.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MediaAppearancesRead), validateQuery(listQuerySchema), auditAccess({ action: "media-appearances.list", resourceType: "media-appearances" }), controller.list);
router.post("/", requirePermission(Permission.MediaAppearancesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "media-appearances.create", resourceType: "media-appearances" }), controller.create);
router.get("/:id", requirePermission(Permission.MediaAppearancesRead), validateParams(idParamsSchema), auditAccess({ action: "media-appearances.get", resourceType: "media-appearances" }), controller.get);
router.patch("/:id", requirePermission(Permission.MediaAppearancesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "media-appearances.update", resourceType: "media-appearances" }), controller.update);

export default router;
