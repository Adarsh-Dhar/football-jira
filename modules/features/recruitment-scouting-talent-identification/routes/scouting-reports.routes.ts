import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requireAnyPermission, requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/scouting-reports.schemas.ts";
import { controller } from "../controllers/scouting-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ScoutingReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "scouting-reports.list", resourceType: "scouting-reports" }), controller.list);
router.post("/", requireAnyPermission(Permission.ScoutingReportsSubmit, Permission.ScoutingReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "scouting-reports.create", resourceType: "scouting-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.ScoutingReportsRead), validateParams(idParamsSchema), auditAccess({ action: "scouting-reports.get", resourceType: "scouting-reports" }), controller.get);
router.patch("/:id", requireAnyPermission(Permission.ScoutingReportsSubmit, Permission.ScoutingReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "scouting-reports.update", resourceType: "scouting-reports" }), controller.update);
// Authors submit their own report with the author-level submit
// permission; reviewers keep manage. The service still enforces
// draft-only and ownership rules.
router.post("/:id/submit", strictRateLimit, requireAnyPermission(Permission.ScoutingReportsSubmit, Permission.ScoutingReportsManage), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "scouting-reports.submit", resourceType: "scouting-reports" }), controller.submit);

export default router;
