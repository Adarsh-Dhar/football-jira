import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/disciplinary-cases.schemas.ts";
import { controller } from "../controllers/disciplinary-cases.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DisciplinaryCasesRead), validateQuery(listQuerySchema), auditAccess({ action: "disciplinary-cases.list", resourceType: "disciplinary-cases" }), controller.list);
router.post("/", requirePermission(Permission.DisciplinaryCasesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "disciplinary-cases.create", resourceType: "disciplinary-cases" }), controller.create);
router.get("/:id", requirePermission(Permission.DisciplinaryCasesRead), validateParams(idParamsSchema), auditAccess({ action: "disciplinary-cases.get", resourceType: "disciplinary-cases" }), controller.get);
router.patch("/:id", requirePermission(Permission.DisciplinaryCasesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "disciplinary-cases.update", resourceType: "disciplinary-cases" }), controller.update);

export default router;
