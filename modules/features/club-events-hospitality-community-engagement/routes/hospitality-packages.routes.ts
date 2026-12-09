import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/hospitality-packages.schemas.ts";
import { controller } from "../controllers/hospitality-packages.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.HospitalityPackagesRead), validateQuery(listQuerySchema), auditAccess({ action: "hospitality-packages.list", resourceType: "hospitality-packages" }), controller.list);
router.post("/", requirePermission(Permission.HospitalityPackagesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "hospitality-packages.create", resourceType: "hospitality-packages" }), controller.create);
router.get("/:id", requirePermission(Permission.HospitalityPackagesRead), validateParams(idParamsSchema), auditAccess({ action: "hospitality-packages.get", resourceType: "hospitality-packages" }), controller.get);
router.patch("/:id", requirePermission(Permission.HospitalityPackagesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "hospitality-packages.update", resourceType: "hospitality-packages" }), controller.update);

export default router;
