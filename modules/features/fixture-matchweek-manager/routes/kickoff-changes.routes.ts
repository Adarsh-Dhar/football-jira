import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/kickoff-changes.schemas.ts";
import { controller } from "../controllers/kickoff-changes.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.KickoffChangesRead), validateQuery(listQuerySchema), auditAccess({ action: "kickoff-changes.list", resourceType: "kickoff-changes" }), controller.list);
router.post("/", requirePermission(Permission.KickoffChangesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "kickoff-changes.create", resourceType: "kickoff-changes" }), controller.create);
router.get("/:id", requirePermission(Permission.KickoffChangesRead), validateParams(idParamsSchema), auditAccess({ action: "kickoff-changes.get", resourceType: "kickoff-changes" }), controller.get);
router.patch("/:id", requirePermission(Permission.KickoffChangesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "kickoff-changes.update", resourceType: "kickoff-changes" }), controller.update);

export default router;
