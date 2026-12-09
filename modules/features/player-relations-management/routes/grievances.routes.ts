import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/grievances.schemas.ts";
import { controller } from "../controllers/grievances.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.GrievancesRead), validateQuery(listQuerySchema), auditAccess({ action: "grievances.list", resourceType: "grievances" }), controller.list);
router.post("/", requirePermission(Permission.GrievancesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "grievances.create", resourceType: "grievances" }), controller.create);
router.get("/:id", requirePermission(Permission.GrievancesRead), validateParams(idParamsSchema), auditAccess({ action: "grievances.get", resourceType: "grievances" }), controller.get);
router.patch("/:id", requirePermission(Permission.GrievancesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "grievances.update", resourceType: "grievances" }), controller.update);

export default router;
