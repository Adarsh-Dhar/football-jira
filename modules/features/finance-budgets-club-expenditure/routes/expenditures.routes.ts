import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/expenditures.schemas.ts";
import { controller } from "../controllers/expenditures.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ExpendituresRead), validateQuery(listQuerySchema), auditAccess({ action: "expenditures.list", resourceType: "expenditures" }), controller.list);
router.post("/", requirePermission(Permission.ExpendituresManage), idempotency(), validateBody(createSchema), auditMutation({ action: "expenditures.create", resourceType: "expenditures" }), controller.create);
router.get("/:id", requirePermission(Permission.ExpendituresRead), validateParams(idParamsSchema), auditAccess({ action: "expenditures.get", resourceType: "expenditures" }), controller.get);
router.patch("/:id", requirePermission(Permission.ExpendituresManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "expenditures.update", resourceType: "expenditures" }), controller.update);

export default router;
