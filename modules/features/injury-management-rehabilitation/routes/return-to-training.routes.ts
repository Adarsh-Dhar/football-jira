import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/return-to-training.schemas.ts";
import { controller } from "../controllers/return-to-training.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ReturnToTrainingRead), validateQuery(listQuerySchema), auditAccess({ action: "return-to-training.list", resourceType: "return-to-training" }), controller.list);
router.post("/", requirePermission(Permission.ReturnToTrainingManage), idempotency(), validateBody(createSchema), auditMutation({ action: "return-to-training.create", resourceType: "return-to-training" }), controller.create);
router.get("/:id", requirePermission(Permission.ReturnToTrainingRead), validateParams(idParamsSchema), auditAccess({ action: "return-to-training.get", resourceType: "return-to-training" }), controller.get);
router.patch("/:id", requirePermission(Permission.ReturnToTrainingManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "return-to-training.update", resourceType: "return-to-training" }), controller.update);

export default router;
