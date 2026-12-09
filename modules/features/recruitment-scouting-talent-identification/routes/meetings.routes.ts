import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/meetings.schemas.ts";
import { controller } from "../controllers/meetings.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.MeetingsRead), validateQuery(listQuerySchema), auditAccess({ action: "meetings.list", resourceType: "meetings" }), controller.list);
router.post("/", requirePermission(Permission.MeetingsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "meetings.create", resourceType: "meetings" }), controller.create);
router.get("/:id", requirePermission(Permission.MeetingsRead), validateParams(idParamsSchema), auditAccess({ action: "meetings.get", resourceType: "meetings" }), controller.get);
router.patch("/:id", requirePermission(Permission.MeetingsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "meetings.update", resourceType: "meetings" }), controller.update);

export default router;
