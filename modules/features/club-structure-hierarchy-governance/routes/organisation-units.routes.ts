import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/organisation-units.schemas.ts";
import { controller } from "../controllers/organisation-units.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.OrganisationUnitsRead), validateQuery(listQuerySchema), auditAccess({ action: "organisation-units.list", resourceType: "organisation-units" }), controller.list);
router.post("/", requirePermission(Permission.OrganisationUnitsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "organisation-units.create", resourceType: "organisation-units" }), controller.create);
router.get("/:id", requirePermission(Permission.OrganisationUnitsRead), validateParams(idParamsSchema), auditAccess({ action: "organisation-units.get", resourceType: "organisation-units" }), controller.get);
router.patch("/:id", requirePermission(Permission.OrganisationUnitsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "organisation-units.update", resourceType: "organisation-units" }), controller.update);

export default router;
