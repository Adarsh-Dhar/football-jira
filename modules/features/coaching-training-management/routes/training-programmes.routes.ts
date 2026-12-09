import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/training-programmes.schemas.ts";
import { controller } from "../controllers/training-programmes.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrainingProgrammesRead), validateQuery(listQuerySchema), auditAccess({ action: "training-programmes.list", resourceType: "training-programmes" }), controller.list);
router.post("/", requirePermission(Permission.TrainingProgrammesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "training-programmes.create", resourceType: "training-programmes" }), controller.create);
router.get("/:id", requirePermission(Permission.TrainingProgrammesRead), validateParams(idParamsSchema), auditAccess({ action: "training-programmes.get", resourceType: "training-programmes" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrainingProgrammesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "training-programmes.update", resourceType: "training-programmes" }), controller.update);

export default router;
