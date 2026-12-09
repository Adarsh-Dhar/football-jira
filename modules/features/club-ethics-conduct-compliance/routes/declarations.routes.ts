import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/declarations.schemas.ts";
import { controller } from "../controllers/declarations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DeclarationsRead), validateQuery(listQuerySchema), auditAccess({ action: "declarations.list", resourceType: "declarations" }), controller.list);
router.post("/", requirePermission(Permission.DeclarationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "declarations.create", resourceType: "declarations" }), controller.create);
router.get("/:id", requirePermission(Permission.DeclarationsRead), validateParams(idParamsSchema), auditAccess({ action: "declarations.get", resourceType: "declarations" }), controller.get);
router.patch("/:id", requirePermission(Permission.DeclarationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "declarations.update", resourceType: "declarations" }), controller.update);

export default router;
