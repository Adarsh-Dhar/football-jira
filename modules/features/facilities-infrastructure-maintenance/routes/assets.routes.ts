import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/assets.schemas.ts";
import { controller } from "../controllers/assets.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AssetsRead), validateQuery(listQuerySchema), auditAccess({ action: "assets.list", resourceType: "assets" }), controller.list);
router.post("/", requirePermission(Permission.AssetsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "assets.create", resourceType: "assets" }), controller.create);
router.get("/:id", requirePermission(Permission.AssetsRead), validateParams(idParamsSchema), auditAccess({ action: "assets.get", resourceType: "assets" }), controller.get);
router.patch("/:id", requirePermission(Permission.AssetsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "assets.update", resourceType: "assets" }), controller.update);

export default router;
