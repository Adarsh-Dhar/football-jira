import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/relocation-cases.schemas.ts";
import { controller } from "../controllers/relocation-cases.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RelocationCasesRead), validateQuery(listQuerySchema), auditAccess({ action: "relocation-cases.list", resourceType: "relocation-cases" }), controller.list);
router.post("/", requirePermission(Permission.RelocationCasesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "relocation-cases.create", resourceType: "relocation-cases" }), controller.create);
router.get("/:id", requirePermission(Permission.RelocationCasesRead), validateParams(idParamsSchema), auditAccess({ action: "relocation-cases.get", resourceType: "relocation-cases" }), controller.get);
router.patch("/:id", requirePermission(Permission.RelocationCasesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "relocation-cases.update", resourceType: "relocation-cases" }), controller.update);

export default router;
