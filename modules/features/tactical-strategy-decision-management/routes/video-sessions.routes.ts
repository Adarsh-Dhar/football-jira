import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/video-sessions.schemas.ts";
import { controller } from "../controllers/video-sessions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.VideoSessionsRead), validateQuery(listQuerySchema), auditAccess({ action: "video-sessions.list", resourceType: "video-sessions" }), controller.list);
router.post("/", requirePermission(Permission.VideoSessionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "video-sessions.create", resourceType: "video-sessions" }), controller.create);
router.get("/:id", requirePermission(Permission.VideoSessionsRead), validateParams(idParamsSchema), auditAccess({ action: "video-sessions.get", resourceType: "video-sessions" }), controller.get);
router.patch("/:id", requirePermission(Permission.VideoSessionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "video-sessions.update", resourceType: "video-sessions" }), controller.update);

export default router;
