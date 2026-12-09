import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/family-support.schemas.ts";
import { controller } from "../controllers/family-support.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FamilySupportRead), validateQuery(listQuerySchema), auditAccess({ action: "family-support.list", resourceType: "family-support" }), controller.list);
router.post("/", requirePermission(Permission.FamilySupportManage), idempotency(), validateBody(createSchema), auditMutation({ action: "family-support.create", resourceType: "family-support" }), controller.create);
router.get("/:id", requirePermission(Permission.FamilySupportRead), validateParams(idParamsSchema), auditAccess({ action: "family-support.get", resourceType: "family-support" }), controller.get);
router.patch("/:id", requirePermission(Permission.FamilySupportManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "family-support.update", resourceType: "family-support" }), controller.update);

export default router;
