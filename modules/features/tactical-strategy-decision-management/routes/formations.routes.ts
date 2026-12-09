import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/formations.schemas.ts";
import { controller } from "../controllers/formations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FormationsRead), validateQuery(listQuerySchema), auditAccess({ action: "formations.list", resourceType: "formations" }), controller.list);
router.post("/", requirePermission(Permission.FormationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "formations.create", resourceType: "formations" }), controller.create);
router.get("/:id", requirePermission(Permission.FormationsRead), validateParams(idParamsSchema), auditAccess({ action: "formations.get", resourceType: "formations" }), controller.get);
router.patch("/:id", requirePermission(Permission.FormationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "formations.update", resourceType: "formations" }), controller.update);

export default router;
