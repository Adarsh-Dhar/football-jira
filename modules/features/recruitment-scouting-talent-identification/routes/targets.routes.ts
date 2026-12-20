import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requireAnyPermission, requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, linkPlayerSchema, listQuerySchema, updateSchema } from "../schemas/targets.schemas.ts";
import { importExternalSchema } from "../schemas/external-player-data.schemas.ts";
import { controller } from "../controllers/targets.controller.ts";
import { controller as externalPlayersController } from "../controllers/external-player-data.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TargetsRead), validateQuery(listQuerySchema), auditAccess({ action: "targets.list", resourceType: "targets" }), controller.list);
router.post("/", requirePermission(Permission.TargetsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "targets.create", resourceType: "targets" }), controller.create);
router.get("/:id", requirePermission(Permission.TargetsRead), validateParams(idParamsSchema), auditAccess({ action: "targets.get", resourceType: "targets" }), controller.get);
router.patch("/:id", requirePermission(Permission.TargetsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "targets.update", resourceType: "targets" }), controller.update);
// Conversion point: a signed recruit target becomes a squad player
// record so Player 360 can show the recruitment history.
router.post("/:id/link-player", requirePermission(Permission.TargetsManage), validateParams(idParamsSchema), idempotency(), validateBody(linkPlayerSchema), auditMutation({ action: "targets.link-player", resourceType: "targets" }), controller.linkPlayer);
// Scouting evidence attached to the target: timestamped observations
// and library videos. Read permissions mirror the observation/video
// read grants.
router.get("/:id/observations", requireAnyPermission(Permission.ScoutObservationsRead, Permission.ScoutObservationsManage), validateParams(idParamsSchema), auditAccess({ action: "targets.observations", resourceType: "targets" }), controller.observations);
router.get("/:id/videos", requirePermission(Permission.ScoutVideosRead), validateParams(idParamsSchema), auditAccess({ action: "targets.videos", resourceType: "targets" }), controller.videos);
// Normalised provider statistics + GPS performance for the profile
// Statistics panel. Read-scoped like the targets record itself.
router.get("/:id/statistics", requirePermission(Permission.TargetsRead), validateParams(idParamsSchema), auditAccess({ action: "targets.statistics", resourceType: "targets" }), controller.statistics);
// Idempotent external-player import: creates a normal recruit target
// linked to the provider identity, or returns the existing target.
router.post("/import-external", strictRateLimit, requirePermission(Permission.ExternalPlayersManage), idempotency(), validateBody(importExternalSchema), auditMutation({ action: "targets.import-external", resourceType: "targets" }), externalPlayersController.importExternal);

export default router;
