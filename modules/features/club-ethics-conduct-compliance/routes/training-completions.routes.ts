import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/training-completions.schemas.ts";
import { controller } from "../controllers/training-completions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrainingCompletionsRead), validateQuery(listQuerySchema), auditAccess({ action: "training-completions.list", resourceType: "training-completions" }), controller.list);
router.post("/", requirePermission(Permission.TrainingCompletionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "training-completions.create", resourceType: "training-completions" }), controller.create);
router.get("/:id", requirePermission(Permission.TrainingCompletionsRead), validateParams(idParamsSchema), auditAccess({ action: "training-completions.get", resourceType: "training-completions" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrainingCompletionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "training-completions.update", resourceType: "training-completions" }), controller.update);

export default router;
