import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/partners.schemas.ts";
import { controller } from "../controllers/partners.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.PartnersRead), validateQuery(listQuerySchema), auditAccess({ action: "partners.list", resourceType: "partners" }), controller.list);
router.post("/", requirePermission(Permission.PartnersManage), idempotency(), validateBody(createSchema), auditMutation({ action: "partners.create", resourceType: "partners" }), controller.create);
router.get("/:id", requirePermission(Permission.PartnersRead), validateParams(idParamsSchema), auditAccess({ action: "partners.get", resourceType: "partners" }), controller.get);
router.patch("/:id", requirePermission(Permission.PartnersManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "partners.update", resourceType: "partners" }), controller.update);

export default router;
