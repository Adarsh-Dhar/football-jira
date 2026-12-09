import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/training-restrictions.schemas.ts";
import { controller } from "../controllers/training-restrictions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrainingRestrictionsRead), validateQuery(listQuerySchema), auditAccess({ action: "training-restrictions.list", resourceType: "training-restrictions" }), controller.list);
router.post("/", requirePermission(Permission.TrainingRestrictionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "training-restrictions.create", resourceType: "training-restrictions" }), controller.create);
router.get("/:id", requirePermission(Permission.TrainingRestrictionsRead), validateParams(idParamsSchema), auditAccess({ action: "training-restrictions.get", resourceType: "training-restrictions" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrainingRestrictionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "training-restrictions.update", resourceType: "training-restrictions" }), controller.update);

export default router;
