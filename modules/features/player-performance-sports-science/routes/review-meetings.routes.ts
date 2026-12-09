import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/review-meetings.schemas.ts";
import { controller } from "../controllers/review-meetings.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ReviewMeetingsRead), validateQuery(listQuerySchema), auditAccess({ action: "review-meetings.list", resourceType: "review-meetings" }), controller.list);
router.post("/", requirePermission(Permission.ReviewMeetingsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "review-meetings.create", resourceType: "review-meetings" }), controller.create);
router.get("/:id", requirePermission(Permission.ReviewMeetingsRead), validateParams(idParamsSchema), auditAccess({ action: "review-meetings.get", resourceType: "review-meetings" }), controller.get);
router.patch("/:id", requirePermission(Permission.ReviewMeetingsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "review-meetings.update", resourceType: "review-meetings" }), controller.update);

export default router;
