import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/relocation-assistance.schemas.ts";
import { controller } from "../controllers/relocation-assistance.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RelocationAssistanceRead), validateQuery(listQuerySchema), auditAccess({ action: "relocation-assistance.list", resourceType: "relocation-assistance" }), controller.list);
router.post("/", requirePermission(Permission.RelocationAssistanceManage), idempotency(), validateBody(createSchema), auditMutation({ action: "relocation-assistance.create", resourceType: "relocation-assistance" }), controller.create);
router.get("/:id", requirePermission(Permission.RelocationAssistanceRead), validateParams(idParamsSchema), auditAccess({ action: "relocation-assistance.get", resourceType: "relocation-assistance" }), controller.get);
router.patch("/:id", requirePermission(Permission.RelocationAssistanceManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "relocation-assistance.update", resourceType: "relocation-assistance" }), controller.update);

export default router;
