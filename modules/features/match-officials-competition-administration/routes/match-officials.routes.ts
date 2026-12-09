import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/match-officials.schemas.ts";
import { controller } from "../controllers/match-officials.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchOfficialsRead), validateQuery(listQuerySchema), auditAccess({ action: "match-officials.list", resourceType: "match-officials" }), controller.list);
router.post("/", requirePermission(Permission.MatchOfficialsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "match-officials.create", resourceType: "match-officials" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchOfficialsRead), validateParams(idParamsSchema), auditAccess({ action: "match-officials.get", resourceType: "match-officials" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchOfficialsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "match-officials.update", resourceType: "match-officials" }), controller.update);

export default router;
