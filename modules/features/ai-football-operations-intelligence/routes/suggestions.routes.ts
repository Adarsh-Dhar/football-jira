import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, generateSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/suggestions.schemas.ts";
import { controller } from "../controllers/suggestions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SuggestionsRead), validateQuery(listQuerySchema), auditAccess({ action: "suggestions.list", resourceType: "suggestions" }), controller.list);
router.post("/", requirePermission(Permission.SuggestionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "suggestions.create", resourceType: "suggestions" }), controller.create);
router.post("/generate", strictRateLimit, requirePermission(Permission.SuggestionsManage), idempotency(), validateBody(generateSchema), auditMutation({ action: "suggestions.generate", resourceType: "suggestions" }), controller.generate);
router.get("/:id", requirePermission(Permission.SuggestionsRead), validateParams(idParamsSchema), auditAccess({ action: "suggestions.get", resourceType: "suggestions" }), controller.get);
router.get("/:id/evidence", requirePermission(Permission.SuggestionsRead), validateParams(idParamsSchema), auditAccess({ action: "suggestions.evidence", resourceType: "suggestions" }), controller.evidence);
router.patch("/:id", requirePermission(Permission.SuggestionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "suggestions.update", resourceType: "suggestions" }), controller.update);
router.post("/:id/accept", strictRateLimit, requirePermission(Permission.SuggestionsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "suggestions.accept", resourceType: "suggestions" }), controller.accept);
router.post("/:id/reject", strictRateLimit, requirePermission(Permission.SuggestionsApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "suggestions.reject", resourceType: "suggestions" }), controller.reject);

export default router;
