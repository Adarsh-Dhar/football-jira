import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/match-summaries.schemas.ts";
import { controller } from "../controllers/match-summaries.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchSummariesRead), validateQuery(listQuerySchema), auditAccess({ action: "match-summaries.list", resourceType: "match-summaries" }), controller.list);
router.post("/", requirePermission(Permission.MatchSummariesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "match-summaries.create", resourceType: "match-summaries" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchSummariesRead), validateParams(idParamsSchema), auditAccess({ action: "match-summaries.get", resourceType: "match-summaries" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchSummariesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "match-summaries.update", resourceType: "match-summaries" }), controller.update);

export default router;
