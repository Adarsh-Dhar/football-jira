import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/facilities.schemas.ts";
import { controller } from "../controllers/facilities.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FacilitiesRead), validateQuery(listQuerySchema), auditAccess({ action: "facilities.list", resourceType: "facilities" }), controller.list);
router.post("/", requirePermission(Permission.FacilitiesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "facilities.create", resourceType: "facilities" }), controller.create);
router.get("/:id", requirePermission(Permission.FacilitiesRead), validateParams(idParamsSchema), auditAccess({ action: "facilities.get", resourceType: "facilities" }), controller.get);
router.patch("/:id", requirePermission(Permission.FacilitiesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "facilities.update", resourceType: "facilities" }), controller.update);

export default router;
