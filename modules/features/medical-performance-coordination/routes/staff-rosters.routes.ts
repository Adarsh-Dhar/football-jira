import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/staff-rosters.schemas.ts";
import { controller } from "../controllers/staff-rosters.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.StaffRostersRead), validateQuery(listQuerySchema), auditAccess({ action: "staff-rosters.list", resourceType: "staff-rosters" }), controller.list);
router.post("/", requirePermission(Permission.StaffRostersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "staff-rosters.create", resourceType: "staff-rosters" }), controller.create);
router.get("/:id", requirePermission(Permission.StaffRostersRead), validateParams(idParamsSchema), auditAccess({ action: "staff-rosters.get", resourceType: "staff-rosters" }), controller.get);
router.patch("/:id", requirePermission(Permission.StaffRostersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "staff-rosters.update", resourceType: "staff-rosters" }), controller.update);

export default router;
