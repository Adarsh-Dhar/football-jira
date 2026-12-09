import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/cleaning-schedules.schemas.ts";
import { controller } from "../controllers/cleaning-schedules.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CleaningSchedulesRead), validateQuery(listQuerySchema), auditAccess({ action: "cleaning-schedules.list", resourceType: "cleaning-schedules" }), controller.list);
router.post("/", requirePermission(Permission.CleaningSchedulesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "cleaning-schedules.create", resourceType: "cleaning-schedules" }), controller.create);
router.get("/:id", requirePermission(Permission.CleaningSchedulesRead), validateParams(idParamsSchema), auditAccess({ action: "cleaning-schedules.get", resourceType: "cleaning-schedules" }), controller.get);
router.patch("/:id", requirePermission(Permission.CleaningSchedulesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "cleaning-schedules.update", resourceType: "cleaning-schedules" }), controller.update);

export default router;
