import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/media-training.schemas.ts";
import { controller } from "../controllers/media-training.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MediaTrainingRead), validateQuery(listQuerySchema), auditAccess({ action: "media-training.list", resourceType: "media-training" }), controller.list);
router.post("/", requirePermission(Permission.MediaTrainingManage), idempotency(), validateBody(createSchema), auditMutation({ action: "media-training.create", resourceType: "media-training" }), controller.create);
router.get("/:id", requirePermission(Permission.MediaTrainingRead), validateParams(idParamsSchema), auditAccess({ action: "media-training.get", resourceType: "media-training" }), controller.get);
router.patch("/:id", requirePermission(Permission.MediaTrainingManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "media-training.update", resourceType: "media-training" }), controller.update);

export default router;
