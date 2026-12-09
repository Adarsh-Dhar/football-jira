import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/affected-modules.schemas.ts";
import { controller } from "../controllers/affected-modules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AffectedModulesRead), validateQuery(listQuerySchema), auditAccess({ action: "affected-modules.list", resourceType: "affected-modules" }), controller.list);
router.post("/", requirePermission(Permission.AffectedModulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "affected-modules.create", resourceType: "affected-modules" }), controller.create);
router.get("/:id", requirePermission(Permission.AffectedModulesRead), validateParams(idParamsSchema), auditAccess({ action: "affected-modules.get", resourceType: "affected-modules" }), controller.get);
router.patch("/:id", requirePermission(Permission.AffectedModulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "affected-modules.update", resourceType: "affected-modules" }), controller.update);

export default router;
