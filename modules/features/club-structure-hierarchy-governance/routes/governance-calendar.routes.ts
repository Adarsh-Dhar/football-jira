import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/governance-calendar.schemas.ts";
import { controller } from "../controllers/governance-calendar.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.GovernanceCalendarRead), validateQuery(listQuerySchema), auditAccess({ action: "governance-calendar.list", resourceType: "governance-calendar" }), controller.list);
router.post("/", requirePermission(Permission.GovernanceCalendarManage), idempotency(), validateBody(createSchema), auditMutation({ action: "governance-calendar.create", resourceType: "governance-calendar" }), controller.create);
router.get("/:id", requirePermission(Permission.GovernanceCalendarRead), validateParams(idParamsSchema), auditAccess({ action: "governance-calendar.get", resourceType: "governance-calendar" }), controller.get);
router.patch("/:id", requirePermission(Permission.GovernanceCalendarManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "governance-calendar.update", resourceType: "governance-calendar" }), controller.update);

export default router;
