import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/matchweeks.schemas.ts";
import { controller } from "../controllers/matchweeks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchweeksRead), validateQuery(listQuerySchema), auditAccess({ action: "matchweeks.list", resourceType: "matchweeks" }), controller.list);
router.post("/", requirePermission(Permission.MatchweeksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "matchweeks.create", resourceType: "matchweeks" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchweeksRead), validateParams(idParamsSchema), auditAccess({ action: "matchweeks.get", resourceType: "matchweeks" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchweeksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "matchweeks.update", resourceType: "matchweeks" }), controller.update);

export default router;
