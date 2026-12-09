import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/screening-schedules.schemas.ts";
import { controller } from "../controllers/screening-schedules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ScreeningSchedulesRead), validateQuery(listQuerySchema), auditAccess({ action: "screening-schedules.list", resourceType: "screening-schedules" }), controller.list);
router.post("/", requirePermission(Permission.ScreeningSchedulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "screening-schedules.create", resourceType: "screening-schedules" }), controller.create);
router.get("/:id", requirePermission(Permission.ScreeningSchedulesRead), validateParams(idParamsSchema), auditAccess({ action: "screening-schedules.get", resourceType: "screening-schedules" }), controller.get);
router.patch("/:id", requirePermission(Permission.ScreeningSchedulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "screening-schedules.update", resourceType: "screening-schedules" }), controller.update);

export default router;
