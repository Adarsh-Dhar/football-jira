import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/sessions.schemas.ts";
import { controller } from "../controllers/sessions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SessionsRead), validateQuery(listQuerySchema), auditAccess({ action: "sessions.list", resourceType: "sessions" }), controller.list);
router.post("/", requirePermission(Permission.SessionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "sessions.create", resourceType: "sessions" }), controller.create);
router.get("/:id", requirePermission(Permission.SessionsRead), validateParams(idParamsSchema), auditAccess({ action: "sessions.get", resourceType: "sessions" }), controller.get);
router.patch("/:id", requirePermission(Permission.SessionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "sessions.update", resourceType: "sessions" }), controller.update);

export default router;
