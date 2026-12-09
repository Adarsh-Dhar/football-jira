import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/suspension-matches.schemas.ts";
import { controller } from "../controllers/suspension-matches.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SuspensionMatchesRead), validateQuery(listQuerySchema), auditAccess({ action: "suspension-matches.list", resourceType: "suspension-matches" }), controller.list);
router.post("/", requirePermission(Permission.SuspensionMatchesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "suspension-matches.create", resourceType: "suspension-matches" }), controller.create);
router.get("/:id", requirePermission(Permission.SuspensionMatchesRead), validateParams(idParamsSchema), auditAccess({ action: "suspension-matches.get", resourceType: "suspension-matches" }), controller.get);
router.patch("/:id", requirePermission(Permission.SuspensionMatchesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "suspension-matches.update", resourceType: "suspension-matches" }), controller.update);

export default router;
