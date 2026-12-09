import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/sponsor-obligations.schemas.ts";
import { controller } from "../controllers/sponsor-obligations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SponsorObligationsRead), validateQuery(listQuerySchema), auditAccess({ action: "sponsor-obligations.list", resourceType: "sponsor-obligations" }), controller.list);
router.post("/", requirePermission(Permission.SponsorObligationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "sponsor-obligations.create", resourceType: "sponsor-obligations" }), controller.create);
router.get("/:id", requirePermission(Permission.SponsorObligationsRead), validateParams(idParamsSchema), auditAccess({ action: "sponsor-obligations.get", resourceType: "sponsor-obligations" }), controller.get);
router.patch("/:id", requirePermission(Permission.SponsorObligationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "sponsor-obligations.update", resourceType: "sponsor-obligations" }), controller.update);

export default router;
