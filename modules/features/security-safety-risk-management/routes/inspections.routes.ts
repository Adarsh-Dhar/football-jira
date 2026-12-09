import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/inspections.schemas.ts";
import { controller } from "../controllers/inspections.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.InspectionsRead), validateQuery(listQuerySchema), auditAccess({ action: "inspections.list", resourceType: "inspections" }), controller.list);
router.post("/", requirePermission(Permission.InspectionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "inspections.create", resourceType: "inspections" }), controller.create);
router.get("/:id", requirePermission(Permission.InspectionsRead), validateParams(idParamsSchema), auditAccess({ action: "inspections.get", resourceType: "inspections" }), controller.get);
router.patch("/:id", requirePermission(Permission.InspectionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "inspections.update", resourceType: "inspections" }), controller.update);

export default router;
