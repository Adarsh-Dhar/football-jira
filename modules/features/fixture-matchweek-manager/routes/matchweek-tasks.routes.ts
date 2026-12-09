import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/matchweek-tasks.schemas.ts";
import { controller } from "../controllers/matchweek-tasks.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MatchweekTasksRead), validateQuery(listQuerySchema), auditAccess({ action: "matchweek-tasks.list", resourceType: "matchweek-tasks" }), controller.list);
router.post("/", requirePermission(Permission.MatchweekTasksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "matchweek-tasks.create", resourceType: "matchweek-tasks" }), controller.create);
router.get("/:id", requirePermission(Permission.MatchweekTasksRead), validateParams(idParamsSchema), auditAccess({ action: "matchweek-tasks.get", resourceType: "matchweek-tasks" }), controller.get);
router.patch("/:id", requirePermission(Permission.MatchweekTasksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "matchweek-tasks.update", resourceType: "matchweek-tasks" }), controller.update);

export default router;
