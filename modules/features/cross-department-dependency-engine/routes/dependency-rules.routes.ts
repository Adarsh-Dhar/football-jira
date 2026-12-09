import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/dependency-rules.schemas.ts";
import { controller } from "../controllers/dependency-rules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DependencyRulesRead), validateQuery(listQuerySchema), auditAccess({ action: "dependency-rules.list", resourceType: "dependency-rules" }), controller.list);
router.post("/", requirePermission(Permission.DependencyRulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "dependency-rules.create", resourceType: "dependency-rules" }), controller.create);
router.get("/:id", requirePermission(Permission.DependencyRulesRead), validateParams(idParamsSchema), auditAccess({ action: "dependency-rules.get", resourceType: "dependency-rules" }), controller.get);
router.patch("/:id", requirePermission(Permission.DependencyRulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "dependency-rules.update", resourceType: "dependency-rules" }), controller.update);

export default router;
