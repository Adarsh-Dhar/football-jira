import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/squad-plans.schemas.ts";
import { controller } from "../controllers/squad-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SquadPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "squad-plans.list", resourceType: "squad-plans" }), controller.list);
router.post("/", requirePermission(Permission.SquadPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "squad-plans.create", resourceType: "squad-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.SquadPlansRead), validateParams(idParamsSchema), auditAccess({ action: "squad-plans.get", resourceType: "squad-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.SquadPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "squad-plans.update", resourceType: "squad-plans" }), controller.update);
router.post("/:id/approve", strictRateLimit, requirePermission(Permission.SquadPlansApprove), validateParams(idParamsSchema), idempotency(), auditMutation({ action: "squad-plans.approve", resourceType: "squad-plans" }), controller.approve);

export default router;
