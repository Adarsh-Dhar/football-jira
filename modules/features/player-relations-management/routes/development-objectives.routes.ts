import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/development-objectives.schemas.ts";
import { controller } from "../controllers/development-objectives.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DevelopmentObjectivesRead), validateQuery(listQuerySchema), auditAccess({ action: "development-objectives.list", resourceType: "development-objectives" }), controller.list);
router.post("/", requirePermission(Permission.DevelopmentObjectivesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "development-objectives.create", resourceType: "development-objectives" }), controller.create);
router.get("/:id", requirePermission(Permission.DevelopmentObjectivesRead), validateParams(idParamsSchema), auditAccess({ action: "development-objectives.get", resourceType: "development-objectives" }), controller.get);
router.patch("/:id", requirePermission(Permission.DevelopmentObjectivesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "development-objectives.update", resourceType: "development-objectives" }), controller.update);

export default router;
