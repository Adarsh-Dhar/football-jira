import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema, teamSheetSaveSchema, teamSheetFinalizeSchema, teamSheetQuerySchema, teamSheetSlotParamsSchema, teamSheetSlotSchema } from "../schemas/matchday-squads.schemas.ts";
import { controller } from "../controllers/matchday-squads.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

// Team-sheet routes are registered before /:id so the literal
// "team-sheet" segment is never captured as a selection id.
router.get("/team-sheet", requirePermission(Permission.MatchdaySquadsRead), validateQuery(teamSheetQuerySchema), auditAccess({ action: "matchday-squads.team-sheet.get", resourceType: "matchday-squads" }), controller.getTeamSheet);
router.put("/team-sheet", requirePermission(Permission.MatchdaySquadsManage), validateBody(teamSheetSaveSchema), auditMutation({ action: "matchday-squads.team-sheet.save", resourceType: "matchday-squads" }), controller.saveTeamSheet);
router.post("/team-sheet/finalize", requirePermission(Permission.MatchdaySquadsApprove), validateBody(teamSheetFinalizeSchema), auditMutation({ action: "matchday-squads.team-sheet.finalize", resourceType: "matchday-squads" }), controller.finalizeTeamSheet);
// Atomic slot assignment: one transaction locks the sheet, checks
// eligibility, vacates the previous occupant and places the player.
router.put("/team-sheet/slots/:slot", requirePermission(Permission.MatchdaySquadsManage), validateParams(teamSheetSlotParamsSchema), validateBody(teamSheetSlotSchema), auditMutation({ action: "matchday-squads.team-sheet.slot", resourceType: "matchday-squads" }), controller.assignTeamSheetSlot);

router.get("/", requirePermission(Permission.MatchdaySquadsRead), validateQuery(listQuerySchema), auditAccess({ action: "matchday-squads.list", resourceType: "matchday-squads" }), controller.list);
router.post("/", requirePermission(Permission.MatchdaySquadsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "matchday-squads.create", resourceType: "matchday-squads" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchdaySquadsRead), validateParams(idParamsSchema), auditAccess({ action: "matchday-squads.get", resourceType: "matchday-squads" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchdaySquadsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "matchday-squads.update", resourceType: "matchday-squads" }), controller.update);
router.post("/:id/approve", requirePermission(Permission.MatchdaySquadsApprove), validateParams(idParamsSchema), auditMutation({ action: "matchday-squads.approve", resourceType: "matchday-squads" }), controller.approve);
router.post("/:id/reject", requirePermission(Permission.MatchdaySquadsApprove), validateParams(idParamsSchema), auditMutation({ action: "matchday-squads.reject", resourceType: "matchday-squads" }), controller.reject);

export default router;
