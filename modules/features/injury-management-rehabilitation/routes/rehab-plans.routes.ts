import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/rehab-plans.schemas.ts";
import { controller } from "../controllers/rehab-plans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RehabPlansRead), validateQuery(listQuerySchema), auditAccess({ action: "rehab-plans.list", resourceType: "rehab-plans" }), controller.list);
router.post("/", requirePermission(Permission.RehabPlansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "rehab-plans.create", resourceType: "rehab-plans" }), controller.create);
router.get("/:id", requirePermission(Permission.RehabPlansRead), validateParams(idParamsSchema), auditAccess({ action: "rehab-plans.get", resourceType: "rehab-plans" }), controller.get);
router.patch("/:id", requirePermission(Permission.RehabPlansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "rehab-plans.update", resourceType: "rehab-plans" }), controller.update);

export default router;
