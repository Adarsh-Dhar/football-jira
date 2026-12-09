import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/feedback.schemas.ts";
import { controller } from "../controllers/feedback.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FeedbackRead), validateQuery(listQuerySchema), auditAccess({ action: "feedback.list", resourceType: "feedback" }), controller.list);
router.post("/", requirePermission(Permission.FeedbackManage), idempotency(), validateBody(createSchema), auditMutation({ action: "feedback.create", resourceType: "feedback" }), controller.create);
router.get("/:id", requirePermission(Permission.FeedbackRead), validateParams(idParamsSchema), auditAccess({ action: "feedback.get", resourceType: "feedback" }), controller.get);
router.patch("/:id", requirePermission(Permission.FeedbackManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "feedback.update", resourceType: "feedback" }), controller.update);

export default router;
