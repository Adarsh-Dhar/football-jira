import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/correspondence.schemas.ts";
import { controller } from "../controllers/correspondence.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CorrespondenceRead), validateQuery(listQuerySchema), auditAccess({ action: "correspondence.list", resourceType: "correspondence" }), controller.list);
router.post("/", requirePermission(Permission.CorrespondenceManage), idempotency(), validateBody(createSchema), auditMutation({ action: "correspondence.create", resourceType: "correspondence" }), controller.create);
router.get("/:id", requirePermission(Permission.CorrespondenceRead), validateParams(idParamsSchema), auditAccess({ action: "correspondence.get", resourceType: "correspondence" }), controller.get);
router.patch("/:id", requirePermission(Permission.CorrespondenceManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "correspondence.update", resourceType: "correspondence" }), controller.update);

export default router;
