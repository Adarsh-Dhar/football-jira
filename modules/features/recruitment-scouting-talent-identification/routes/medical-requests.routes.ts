import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/medical-requests.schemas.ts";
import { controller } from "../controllers/medical-requests.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MedicalRequestsRead), validateQuery(listQuerySchema), auditAccess({ action: "medical-requests.list", resourceType: "medical-requests" }), controller.list);
router.post("/", requirePermission(Permission.MedicalRequestsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "medical-requests.create", resourceType: "medical-requests" }), controller.create);
router.get("/:id", requirePermission(Permission.MedicalRequestsRead), validateParams(idParamsSchema), auditAccess({ action: "medical-requests.get", resourceType: "medical-requests" }), controller.get);
router.patch("/:id", requirePermission(Permission.MedicalRequestsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "medical-requests.update", resourceType: "medical-requests" }), controller.update);

export default router;
