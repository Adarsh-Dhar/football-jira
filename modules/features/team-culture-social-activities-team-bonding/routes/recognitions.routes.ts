import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/recognitions.schemas.ts";
import { controller } from "../controllers/recognitions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RecognitionsRead), validateQuery(listQuerySchema), auditAccess({ action: "recognitions.list", resourceType: "recognitions" }), controller.list);
router.post("/", requirePermission(Permission.RecognitionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "recognitions.create", resourceType: "recognitions" }), controller.create);
router.get("/:id", requirePermission(Permission.RecognitionsRead), validateParams(idParamsSchema), auditAccess({ action: "recognitions.get", resourceType: "recognitions" }), controller.get);
router.patch("/:id", requirePermission(Permission.RecognitionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "recognitions.update", resourceType: "recognitions" }), controller.update);

export default router;
