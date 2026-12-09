import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/training-records.schemas.ts";
import { controller } from "../controllers/training-records.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrainingRecordsRead), validateQuery(listQuerySchema), auditAccess({ action: "training-records.list", resourceType: "training-records" }), controller.list);
router.post("/", requirePermission(Permission.TrainingRecordsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "training-records.create", resourceType: "training-records" }), controller.create);
router.get("/:id", requirePermission(Permission.TrainingRecordsRead), validateParams(idParamsSchema), auditAccess({ action: "training-records.get", resourceType: "training-records" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrainingRecordsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "training-records.update", resourceType: "training-records" }), controller.update);

export default router;
