import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/match-documents.schemas.ts";
import { controller } from "../controllers/match-documents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchDocumentsRead), validateQuery(listQuerySchema), auditAccess({ action: "match-documents.list", resourceType: "match-documents" }), controller.list);
router.post("/", requirePermission(Permission.MatchDocumentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "match-documents.create", resourceType: "match-documents" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchDocumentsRead), validateParams(idParamsSchema), auditAccess({ action: "match-documents.get", resourceType: "match-documents" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchDocumentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "match-documents.update", resourceType: "match-documents" }), controller.update);

export default router;
