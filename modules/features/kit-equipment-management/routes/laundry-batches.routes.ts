import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/laundry-batches.schemas.ts";
import { controller } from "../controllers/laundry-batches.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.LaundryBatchesRead), validateQuery(listQuerySchema), auditAccess({ action: "laundry-batches.list", resourceType: "laundry-batches" }), controller.list);
router.post("/", requirePermission(Permission.LaundryBatchesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "laundry-batches.create", resourceType: "laundry-batches" }), controller.create);
router.get("/:id", requirePermission(Permission.LaundryBatchesRead), validateParams(idParamsSchema), auditAccess({ action: "laundry-batches.get", resourceType: "laundry-batches" }), controller.get);
router.patch("/:id", requirePermission(Permission.LaundryBatchesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "laundry-batches.update", resourceType: "laundry-batches" }), controller.update);

export default router;
