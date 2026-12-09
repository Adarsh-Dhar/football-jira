import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/system-links.schemas.ts";
import { controller } from "../controllers/system-links.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SystemLinksRead), validateQuery(listQuerySchema), auditAccess({ action: "system-links.list", resourceType: "system-links" }), controller.list);
router.post("/", requirePermission(Permission.SystemLinksManage), idempotency(), validateBody(createSchema), auditMutation({ action: "system-links.create", resourceType: "system-links" }), controller.create);
router.get("/:id", requirePermission(Permission.SystemLinksRead), validateParams(idParamsSchema), auditAccess({ action: "system-links.get", resourceType: "system-links" }), controller.get);
router.patch("/:id", requirePermission(Permission.SystemLinksManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "system-links.update", resourceType: "system-links" }), controller.update);

export default router;
