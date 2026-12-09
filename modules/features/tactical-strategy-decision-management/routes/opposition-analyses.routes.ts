import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/opposition-analyses.schemas.ts";
import { controller } from "../controllers/opposition-analyses.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.OppositionAnalysesRead), validateQuery(listQuerySchema), auditAccess({ action: "opposition-analyses.list", resourceType: "opposition-analyses" }), controller.list);
router.post("/", requirePermission(Permission.OppositionAnalysesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "opposition-analyses.create", resourceType: "opposition-analyses" }), controller.create);
router.get("/:id", requirePermission(Permission.OppositionAnalysesRead), validateParams(idParamsSchema), auditAccess({ action: "opposition-analyses.get", resourceType: "opposition-analyses" }), controller.get);
router.patch("/:id", requirePermission(Permission.OppositionAnalysesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "opposition-analyses.update", resourceType: "opposition-analyses" }), controller.update);

export default router;
