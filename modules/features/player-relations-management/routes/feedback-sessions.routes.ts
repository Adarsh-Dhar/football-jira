import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/feedback-sessions.schemas.ts";
import { controller } from "../controllers/feedback-sessions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FeedbackSessionsRead), validateQuery(listQuerySchema), auditAccess({ action: "feedback-sessions.list", resourceType: "feedback-sessions" }), controller.list);
router.post("/", requirePermission(Permission.FeedbackSessionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "feedback-sessions.create", resourceType: "feedback-sessions" }), controller.create);
router.get("/:id", requirePermission(Permission.FeedbackSessionsRead), validateParams(idParamsSchema), auditAccess({ action: "feedback-sessions.get", resourceType: "feedback-sessions" }), controller.get);
router.patch("/:id", requirePermission(Permission.FeedbackSessionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "feedback-sessions.update", resourceType: "feedback-sessions" }), controller.update);

export default router;
