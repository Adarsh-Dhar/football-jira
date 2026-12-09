import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/audits.schemas.ts";
import { controller } from "../controllers/audits.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.AuditsRead), validateQuery(listQuerySchema), auditAccess({ action: "audits.list", resourceType: "audits" }), controller.list);
router.post("/", requirePermission(Permission.AuditsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "audits.create", resourceType: "audits" }), controller.create);
router.get("/:id", requirePermission(Permission.AuditsRead), validateParams(idParamsSchema), auditAccess({ action: "audits.get", resourceType: "audits" }), controller.get);
router.patch("/:id", requirePermission(Permission.AuditsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "audits.update", resourceType: "audits" }), controller.update);

export default router;
