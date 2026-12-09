import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/loans.schemas.ts";
import { controller } from "../controllers/loans.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.LoansRead), validateQuery(listQuerySchema), auditAccess({ action: "loans.list", resourceType: "loans" }), controller.list);
router.post("/", requirePermission(Permission.LoansManage), idempotency(), validateBody(createSchema), auditMutation({ action: "loans.create", resourceType: "loans" }), controller.create);
router.get("/:id", requirePermission(Permission.LoansRead), validateParams(idParamsSchema), auditAccess({ action: "loans.get", resourceType: "loans" }), controller.get);
router.patch("/:id", requirePermission(Permission.LoansManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "loans.update", resourceType: "loans" }), controller.update);

export default router;
