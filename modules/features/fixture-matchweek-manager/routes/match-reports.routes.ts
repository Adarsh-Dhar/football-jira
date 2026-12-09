import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/match-reports.schemas.ts";
import { controller } from "../controllers/match-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "match-reports.list", resourceType: "match-reports" }), controller.list);
router.post("/", requirePermission(Permission.MatchReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "match-reports.create", resourceType: "match-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchReportsRead), validateParams(idParamsSchema), auditAccess({ action: "match-reports.get", resourceType: "match-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "match-reports.update", resourceType: "match-reports" }), controller.update);

export default router;
