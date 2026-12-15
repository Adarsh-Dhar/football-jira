import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireAnyPermission, requireClubContext,
  requirePermission, validateBody, validateQuery,
} from "../middleware/index.ts";
import { listQuerySchema, upsertSchema } from "../schemas/matchweek-signoffs.schemas.ts";
import { controller } from "../controllers/matchweek-signoffs.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(Permission.MatchweekSignoffsRead),
  validateQuery(listQuerySchema),
  auditAccess({ action: "matchweek-signoffs.list", resourceType: "matchweek-signoffs" }),
  controller.list,
);
router.put(
  "/",
  // Either the matchweek operations manager or the head of the
  // specific department being signed off may attest. The service
  // re-checks that the actor's grant covers the requested
  // department, so a medical grant cannot sign "operations".
  requireAnyPermission(
    Permission.MatchweekSignoffsManage,
    Permission.MatchweekSignoffMedicalManage,
    Permission.MatchweekSignoffTacticalManage,
    Permission.MatchweekSignoffTravelManage,
    Permission.MatchweekSignoffSecurityManage,
    Permission.MatchweekSignoffOperationsManage,
  ),
  idempotency(),
  validateBody(upsertSchema),
  auditMutation({ action: "matchweek-signoffs.upsert", resourceType: "matchweek-signoffs" }),
  controller.upsert,
);

export default router;
