import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/workload-concerns.schemas.ts";
import { controller } from "../controllers/workload-concerns.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.WorkloadConcernsRead), validateQuery(listQuerySchema), auditAccess({ action: "workload-concerns.list", resourceType: "workload-concerns" }), controller.list);
router.post("/", requirePermission(Permission.WorkloadConcernsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "workload-concerns.create", resourceType: "workload-concerns" }), controller.create);
router.get("/:id", requirePermission(Permission.WorkloadConcernsRead), validateParams(idParamsSchema), auditAccess({ action: "workload-concerns.get", resourceType: "workload-concerns" }), controller.get);
router.patch("/:id", requirePermission(Permission.WorkloadConcernsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "workload-concerns.update", resourceType: "workload-concerns" }), controller.update);

export default router;
