import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  providerPlayerParamsSchema, searchQuerySchema,
  statisticsQuerySchema,
} from "../schemas/external-player-data.schemas.ts";
import { controller } from "../controllers/external-player-data.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/provider-status", requirePermission(Permission.ExternalPlayersRead), auditAccess({ action: "external-players.provider-status", resourceType: "external-players" }), controller.providerStatus);
router.get("/search", strictRateLimit, requirePermission(Permission.ExternalPlayersRead), validateQuery(searchQuerySchema), auditAccess({ action: "external-players.search", resourceType: "external-players" }), controller.search);
router.get("/:providerPlayerId", requirePermission(Permission.ExternalPlayersRead), validateParams(providerPlayerParamsSchema), auditAccess({ action: "external-players.get", resourceType: "external-players" }), controller.get);
router.get("/:providerPlayerId/statistics", requirePermission(Permission.ExternalPlayersRead), validateParams(providerPlayerParamsSchema), validateQuery(statisticsQuerySchema), auditAccess({ action: "external-players.statistics", resourceType: "external-players" }), controller.statistics);

export default router;
