import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/fine-fund-entries.schemas.ts";
import { controller } from "../controllers/fine-fund-entries.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.FineFundEntriesRead), validateQuery(listQuerySchema), auditAccess({ action: "fine-fund-entries.list", resourceType: "fine-fund-entries" }), controller.list);
router.post("/", requirePermission(Permission.FineFundEntriesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "fine-fund-entries.create", resourceType: "fine-fund-entries" }), controller.create);
router.get("/:id", requirePermission(Permission.FineFundEntriesRead), validateParams(idParamsSchema), auditAccess({ action: "fine-fund-entries.get", resourceType: "fine-fund-entries" }), controller.get);
router.patch("/:id", requirePermission(Permission.FineFundEntriesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "fine-fund-entries.update", resourceType: "fine-fund-entries" }), controller.update);

export default router;
