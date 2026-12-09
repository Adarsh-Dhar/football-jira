import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/injuries.schemas.ts";
import { controller } from "../controllers/injuries.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.InjuriesRead), validateQuery(listQuerySchema), auditAccess({ action: "injuries.list", resourceType: "injuries" }), controller.list);
router.post("/", requirePermission(Permission.InjuriesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "injuries.create", resourceType: "injuries" }), controller.create);
router.get("/:id", requirePermission(Permission.InjuriesRead), validateParams(idParamsSchema), auditAccess({ action: "injuries.get", resourceType: "injuries" }), controller.get);
router.patch("/:id", requirePermission(Permission.InjuriesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "injuries.update", resourceType: "injuries" }), controller.update);

export default router;
