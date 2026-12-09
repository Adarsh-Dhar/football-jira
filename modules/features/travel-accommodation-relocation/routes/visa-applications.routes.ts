import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/visa-applications.schemas.ts";
import { controller } from "../controllers/visa-applications.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.VisaApplicationsRead), validateQuery(listQuerySchema), auditAccess({ action: "visa-applications.list", resourceType: "visa-applications" }), controller.list);
router.post("/", requirePermission(Permission.VisaApplicationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "visa-applications.create", resourceType: "visa-applications" }), controller.create);
router.get("/:id", requirePermission(Permission.VisaApplicationsRead), validateParams(idParamsSchema), auditAccess({ action: "visa-applications.get", resourceType: "visa-applications" }), controller.get);
router.patch("/:id", requirePermission(Permission.VisaApplicationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "visa-applications.update", resourceType: "visa-applications" }), controller.update);

export default router;
