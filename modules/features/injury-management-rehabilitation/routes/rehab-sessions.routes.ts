import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/rehab-sessions.schemas.ts";
import { controller } from "../controllers/rehab-sessions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RehabSessionsRead), validateQuery(listQuerySchema), auditAccess({ action: "rehab-sessions.list", resourceType: "rehab-sessions" }), controller.list);
router.post("/", requirePermission(Permission.RehabSessionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "rehab-sessions.create", resourceType: "rehab-sessions" }), controller.create);
router.get("/:id", requirePermission(Permission.RehabSessionsRead), validateParams(idParamsSchema), auditAccess({ action: "rehab-sessions.get", resourceType: "rehab-sessions" }), controller.get);
router.patch("/:id", requirePermission(Permission.RehabSessionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "rehab-sessions.update", resourceType: "rehab-sessions" }), controller.update);

export default router;
