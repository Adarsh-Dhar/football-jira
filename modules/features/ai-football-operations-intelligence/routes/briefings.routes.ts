import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/briefings.schemas.ts";
import { controller } from "../controllers/briefings.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BriefingsRead), validateQuery(listQuerySchema), auditAccess({ action: "briefings.list", resourceType: "briefings" }), controller.list);
router.post("/", requirePermission(Permission.BriefingsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "briefings.create", resourceType: "briefings" }), controller.create);
router.get("/:id", requirePermission(Permission.BriefingsRead), validateParams(idParamsSchema), auditAccess({ action: "briefings.get", resourceType: "briefings" }), controller.get);
router.patch("/:id", requirePermission(Permission.BriefingsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "briefings.update", resourceType: "briefings" }), controller.update);

export default router;
