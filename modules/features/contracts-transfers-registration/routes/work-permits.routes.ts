import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/work-permits.schemas.ts";
import { controller } from "../controllers/work-permits.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.WorkPermitsRead), validateQuery(listQuerySchema), auditAccess({ action: "work-permits.list", resourceType: "work-permits" }), controller.list);
router.post("/", requirePermission(Permission.WorkPermitsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "work-permits.create", resourceType: "work-permits" }), controller.create);
router.get("/:id", requirePermission(Permission.WorkPermitsRead), validateParams(idParamsSchema), auditAccess({ action: "work-permits.get", resourceType: "work-permits" }), controller.get);
router.patch("/:id", requirePermission(Permission.WorkPermitsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "work-permits.update", resourceType: "work-permits" }), controller.update);

export default router;
