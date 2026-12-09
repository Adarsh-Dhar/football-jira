import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/programmes.schemas.ts";
import { controller } from "../controllers/programmes.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ProgrammesRead), validateQuery(listQuerySchema), auditAccess({ action: "programmes.list", resourceType: "programmes" }), controller.list);
router.post("/", requirePermission(Permission.ProgrammesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "programmes.create", resourceType: "programmes" }), controller.create);
router.get("/:id", requirePermission(Permission.ProgrammesRead), validateParams(idParamsSchema), auditAccess({ action: "programmes.get", resourceType: "programmes" }), controller.get);
router.patch("/:id", requirePermission(Permission.ProgrammesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "programmes.update", resourceType: "programmes" }), controller.update);

export default router;
