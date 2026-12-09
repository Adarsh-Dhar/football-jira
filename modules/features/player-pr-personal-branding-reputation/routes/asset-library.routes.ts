import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/asset-library.schemas.ts";
import { controller } from "../controllers/asset-library.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AssetLibraryRead), validateQuery(listQuerySchema), auditAccess({ action: "asset-library.list", resourceType: "asset-library" }), controller.list);
router.post("/", requirePermission(Permission.AssetLibraryManage), idempotency(), validateBody(createSchema), auditMutation({ action: "asset-library.create", resourceType: "asset-library" }), controller.create);
router.get("/:id", requirePermission(Permission.AssetLibraryRead), validateParams(idParamsSchema), auditAccess({ action: "asset-library.get", resourceType: "asset-library" }), controller.get);
router.patch("/:id", requirePermission(Permission.AssetLibraryManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "asset-library.update", resourceType: "asset-library" }), controller.update);

export default router;
