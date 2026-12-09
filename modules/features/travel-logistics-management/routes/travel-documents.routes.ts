import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/travel-documents.schemas.ts";
import { controller } from "../controllers/travel-documents.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TravelDocumentsRead), validateQuery(listQuerySchema), auditAccess({ action: "travel-documents.list", resourceType: "travel-documents" }), controller.list);
router.post("/", requirePermission(Permission.TravelDocumentsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "travel-documents.create", resourceType: "travel-documents" }), controller.create);
router.get("/:id", requirePermission(Permission.TravelDocumentsRead), validateParams(idParamsSchema), auditAccess({ action: "travel-documents.get", resourceType: "travel-documents" }), controller.get);
router.patch("/:id", requirePermission(Permission.TravelDocumentsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "travel-documents.update", resourceType: "travel-documents" }), controller.update);

export default router;
