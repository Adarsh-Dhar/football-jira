import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/initiatives.schemas.ts";
import { controller } from "../controllers/initiatives.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.InitiativesRead), validateQuery(listQuerySchema), auditAccess({ action: "initiatives.list", resourceType: "initiatives" }), controller.list);
router.post("/", requirePermission(Permission.InitiativesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "initiatives.create", resourceType: "initiatives" }), controller.create);
router.get("/:id", requirePermission(Permission.InitiativesRead), validateParams(idParamsSchema), auditAccess({ action: "initiatives.get", resourceType: "initiatives" }), controller.get);
router.patch("/:id", requirePermission(Permission.InitiativesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "initiatives.update", resourceType: "initiatives" }), controller.update);

export default router;
