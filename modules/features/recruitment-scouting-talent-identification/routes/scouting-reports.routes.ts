import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/scouting-reports.schemas.ts";
import { controller } from "../controllers/scouting-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ScoutingReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "scouting-reports.list", resourceType: "scouting-reports" }), controller.list);
router.post("/", requirePermission(Permission.ScoutingReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "scouting-reports.create", resourceType: "scouting-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.ScoutingReportsRead), validateParams(idParamsSchema), auditAccess({ action: "scouting-reports.get", resourceType: "scouting-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.ScoutingReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "scouting-reports.update", resourceType: "scouting-reports" }), controller.update);
// The author submits their own report, so submission is a manage-level
// write (the service still enforces draft-only + ownership rules).
router.post("/:id/submit", strictRateLimit, requirePermission(Permission.ScoutingReportsManage), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "scouting-reports.submit", resourceType: "scouting-reports" }), controller.submit);

export default router;
