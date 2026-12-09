import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/due-diligence.schemas.ts";
import { controller } from "../controllers/due-diligence.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DueDiligenceRead), validateQuery(listQuerySchema), auditAccess({ action: "due-diligence.list", resourceType: "due-diligence" }), controller.list);
router.post("/", requirePermission(Permission.DueDiligenceManage), idempotency(), validateBody(createSchema), auditMutation({ action: "due-diligence.create", resourceType: "due-diligence" }), controller.create);
router.get("/:id", requirePermission(Permission.DueDiligenceRead), validateParams(idParamsSchema), auditAccess({ action: "due-diligence.get", resourceType: "due-diligence" }), controller.get);
router.patch("/:id", requirePermission(Permission.DueDiligenceManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "due-diligence.update", resourceType: "due-diligence" }), controller.update);

export default router;
