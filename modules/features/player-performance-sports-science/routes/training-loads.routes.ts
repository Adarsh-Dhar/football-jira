import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/training-loads.schemas.ts";
import { controller } from "../controllers/training-loads.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrainingLoadsRead), validateQuery(listQuerySchema), auditAccess({ action: "training-loads.list", resourceType: "training-loads" }), controller.list);
router.post("/", requirePermission(Permission.TrainingLoadsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "training-loads.create", resourceType: "training-loads" }), controller.create);
router.get("/:id", requirePermission(Permission.TrainingLoadsRead), validateParams(idParamsSchema), auditAccess({ action: "training-loads.get", resourceType: "training-loads" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrainingLoadsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "training-loads.update", resourceType: "training-loads" }), controller.update);

export default router;
