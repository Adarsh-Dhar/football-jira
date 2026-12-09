import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/dependencies.schemas.ts";
import { controller } from "../controllers/dependencies.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DependenciesRead), validateQuery(listQuerySchema), auditAccess({ action: "dependencies.list", resourceType: "dependencies" }), controller.list);
router.post("/", requirePermission(Permission.DependenciesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "dependencies.create", resourceType: "dependencies" }), controller.create);
router.get("/:id", requirePermission(Permission.DependenciesRead), validateParams(idParamsSchema), auditAccess({ action: "dependencies.get", resourceType: "dependencies" }), controller.get);
router.patch("/:id", requirePermission(Permission.DependenciesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "dependencies.update", resourceType: "dependencies" }), controller.update);
router.post("/:id/resolve", strictRateLimit, requirePermission(Permission.DependenciesApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "dependencies.resolve", resourceType: "dependencies" }), controller.resolve);

export default router;
