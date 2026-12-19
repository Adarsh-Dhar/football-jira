import { Router } from "express";
import { z } from "zod";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/action-plans.schemas.ts";
import { controller } from "../controllers/action-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ActionPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "action-plans.list", resourceType: "action-plans" }), controller.list);
router.post("/", requirePermission(Permission.ActionPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "action-plans.create", resourceType: "action-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.ActionPlansRead), validateParams(idParamsSchema), auditAccess({ action: "action-plans.get", resourceType: "action-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.ActionPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "action-plans.update", resourceType: "action-plans" }), controller.update);
// Jira approval reservation: begin must run before the client
// creates the Jira issue so concurrent approvers cannot both
// create one; release frees the slot when creation fails.
// Atomic rejection: cannot race with a live Jira approval.
router.post("/:id/reject", requirePermission(Permission.ActionPlansManage), validateParams(idParamsSchema), auditMutation({ action: "action-plans.reject", resourceType: "action-plans" }), controller.reject);
router.post("/:id/jira-approval", requirePermission(Permission.ActionPlansManage), validateParams(idParamsSchema), validateBody(z.object({ token: z.uuid().optional() }).optional()), auditMutation({ action: "action-plans.jira-approval.begin", resourceType: "action-plans" }), controller.beginJiraApproval);
router.post("/:id/jira-approval/release", requirePermission(Permission.ActionPlansManage), validateParams(idParamsSchema), validateBody(z.object({ token: z.uuid() })), auditMutation({ action: "action-plans.jira-approval.release", resourceType: "action-plans" }), controller.releaseJiraApproval);

export default router;
