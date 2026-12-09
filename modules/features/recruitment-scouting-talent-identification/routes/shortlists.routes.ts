import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/shortlists.schemas.ts";
import { controller } from "../controllers/shortlists.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ShortlistsRead), validateQuery(listQuerySchema), auditAccess({ action: "shortlists.list", resourceType: "shortlists" }), controller.list);
router.post("/", requirePermission(Permission.ShortlistsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "shortlists.create", resourceType: "shortlists" }), controller.create);
router.get("/:id", requirePermission(Permission.ShortlistsRead), validateParams(idParamsSchema), auditAccess({ action: "shortlists.get", resourceType: "shortlists" }), controller.get);
router.patch("/:id", requirePermission(Permission.ShortlistsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "shortlists.update", resourceType: "shortlists" }), controller.update);

export default router;
