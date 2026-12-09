import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/trials.schemas.ts";
import { controller } from "../controllers/trials.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TrialsRead), validateQuery(listQuerySchema), auditAccess({ action: "trials.list", resourceType: "trials" }), controller.list);
router.post("/", requirePermission(Permission.TrialsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "trials.create", resourceType: "trials" }), controller.create);
router.get("/:id", requirePermission(Permission.TrialsRead), validateParams(idParamsSchema), auditAccess({ action: "trials.get", resourceType: "trials" }), controller.get);
router.patch("/:id", requirePermission(Permission.TrialsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "trials.update", resourceType: "trials" }), controller.update);

export default router;
