import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/renewals.schemas.ts";
import { controller } from "../controllers/renewals.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.RenewalsRead), validateQuery(listQuerySchema), auditAccess({ action: "renewals.list", resourceType: "renewals" }), controller.list);
router.post("/", requirePermission(Permission.RenewalsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "renewals.create", resourceType: "renewals" }), controller.create);
router.get("/:id", requirePermission(Permission.RenewalsRead), validateParams(idParamsSchema), auditAccess({ action: "renewals.get", resourceType: "renewals" }), controller.get);
router.patch("/:id", requirePermission(Permission.RenewalsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "renewals.update", resourceType: "renewals" }), controller.update);

export default router;
