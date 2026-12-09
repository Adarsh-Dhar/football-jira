import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/occurrences.schemas.ts";
import { controller } from "../controllers/occurrences.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.OccurrencesRead), validateQuery(listQuerySchema), auditAccess({ action: "occurrences.list", resourceType: "occurrences" }), controller.list);
router.post("/", requirePermission(Permission.OccurrencesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "occurrences.create", resourceType: "occurrences" }), controller.create);
router.get("/:id", requirePermission(Permission.OccurrencesRead), validateParams(idParamsSchema), auditAccess({ action: "occurrences.get", resourceType: "occurrences" }), controller.get);
router.patch("/:id", requirePermission(Permission.OccurrencesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "occurrences.update", resourceType: "occurrences" }), controller.update);

export default router;
