import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/training-groups.schemas.ts";
import { controller } from "../controllers/training-groups.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrainingGroupsRead), validateQuery(listQuerySchema), auditAccess({ action: "training-groups.list", resourceType: "training-groups" }), controller.list);
router.post("/", requirePermission(Permission.TrainingGroupsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "training-groups.create", resourceType: "training-groups" }), controller.create);
router.get("/:id", requirePermission(Permission.TrainingGroupsRead), validateParams(idParamsSchema), auditAccess({ action: "training-groups.get", resourceType: "training-groups" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrainingGroupsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "training-groups.update", resourceType: "training-groups" }), controller.update);

export default router;
