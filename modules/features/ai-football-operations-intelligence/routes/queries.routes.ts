import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/queries.schemas.ts";
import { controller } from "../controllers/queries.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.QueriesRead), validateQuery(listQuerySchema), auditAccess({ action: "queries.list", resourceType: "queries" }), controller.list);
router.post("/", requirePermission(Permission.QueriesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "queries.create", resourceType: "queries" }), controller.create);
router.get("/:id", requirePermission(Permission.QueriesRead), validateParams(idParamsSchema), auditAccess({ action: "queries.get", resourceType: "queries" }), controller.get);
router.patch("/:id", requirePermission(Permission.QueriesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "queries.update", resourceType: "queries" }), controller.update);

export default router;
