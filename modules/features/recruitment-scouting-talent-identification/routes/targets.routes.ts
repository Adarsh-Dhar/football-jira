import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/targets.schemas.ts";
import { controller } from "../controllers/targets.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TargetsRead), validateQuery(listQuerySchema), auditAccess({ action: "targets.list", resourceType: "targets" }), controller.list);
router.post("/", requirePermission(Permission.TargetsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "targets.create", resourceType: "targets" }), controller.create);
router.get("/:id", requirePermission(Permission.TargetsRead), validateParams(idParamsSchema), auditAccess({ action: "targets.get", resourceType: "targets" }), controller.get);
router.patch("/:id", requirePermission(Permission.TargetsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "targets.update", resourceType: "targets" }), controller.update);

export default router;
