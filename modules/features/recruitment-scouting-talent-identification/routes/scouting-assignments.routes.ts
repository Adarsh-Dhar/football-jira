import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, issueKeyParamsSchema, jiraLinkSchema, listQuerySchema, updateSchema } from "../schemas/scouting-assignments.schemas.ts";
import { controller } from "../controllers/scouting-assignments.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ScoutingAssignmentsRead), validateQuery(listQuerySchema), auditAccess({ action: "scouting-assignments.list", resourceType: "scouting-assignments" }), controller.list);
router.post("/", requirePermission(Permission.ScoutingAssignmentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "scouting-assignments.create", resourceType: "scouting-assignments" }), controller.create);
router.get("/:id", requirePermission(Permission.ScoutingAssignmentsRead), validateParams(idParamsSchema), auditAccess({ action: "scouting-assignments.get", resourceType: "scouting-assignments" }), controller.get);
router.patch("/:id", requirePermission(Permission.ScoutingAssignmentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "scouting-assignments.update", resourceType: "scouting-assignments" }), controller.update);
router.post("/:id/start", strictRateLimit, requirePermission(Permission.ScoutingAssignmentsRead), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "scouting-assignments.start", resourceType: "scouting-assignments" }), controller.start);
router.post("/:id/complete", strictRateLimit, requirePermission(Permission.ScoutingAssignmentsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "scouting-assignments.complete", resourceType: "scouting-assignments" }), controller.complete);

// Phase 8 Jira integration. The issue itself is created client-side
// through requestJira (as the signed-in user); these endpoints
// resolve the scout's Atlassian account id, persist the link and
// serve the SCOUT Context panel.
router.get("/jira-issues/:issueKey/context", requirePermission(Permission.ScoutingAssignmentsRead), validateParams(issueKeyParamsSchema), auditAccess({ action: "scouting-assignments.jira-context", resourceType: "scouting-assignments" }), controller.issueContext);
router.get("/:id/jira-context", requirePermission(Permission.ScoutingAssignmentsRead), validateParams(idParamsSchema), auditAccess({ action: "scouting-assignments.jira-context", resourceType: "scouting-assignments" }), controller.jiraContext);
router.post("/:id/jira-link", requirePermission(Permission.ScoutingAssignmentsManage), validateParams(idParamsSchema), validateBody(jiraLinkSchema), auditMutation({ action: "scouting-assignments.jira-link", resourceType: "scouting-assignments" }), controller.linkJiraIssue);

export default router;
