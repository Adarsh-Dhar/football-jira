import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/investigations.schemas.ts";
import { controller } from "../controllers/investigations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.InvestigationsRead), validateQuery(listQuerySchema), auditAccess({ action: "investigations.list", resourceType: "investigations" }), controller.list);
router.post("/", requirePermission(Permission.InvestigationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "investigations.create", resourceType: "investigations" }), controller.create);
router.get("/:id", requirePermission(Permission.InvestigationsRead), validateParams(idParamsSchema), auditAccess({ action: "investigations.get", resourceType: "investigations" }), controller.get);
router.patch("/:id", requirePermission(Permission.InvestigationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "investigations.update", resourceType: "investigations" }), controller.update);

export default router;
