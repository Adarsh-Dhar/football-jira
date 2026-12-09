import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/squad-alerts.schemas.ts";
import { controller } from "../controllers/squad-alerts.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SquadAlertsRead), validateQuery(listQuerySchema), auditAccess({ action: "squad-alerts.list", resourceType: "squad-alerts" }), controller.list);
router.post("/", requirePermission(Permission.SquadAlertsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "squad-alerts.create", resourceType: "squad-alerts" }), controller.create);
router.get("/:id", requirePermission(Permission.SquadAlertsRead), validateParams(idParamsSchema), auditAccess({ action: "squad-alerts.get", resourceType: "squad-alerts" }), controller.get);
router.patch("/:id", requirePermission(Permission.SquadAlertsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "squad-alerts.update", resourceType: "squad-alerts" }), controller.update);

export default router;
