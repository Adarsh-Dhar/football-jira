import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/interviews.schemas.ts";
import { controller } from "../controllers/interviews.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.InterviewsRead), validateQuery(listQuerySchema), auditAccess({ action: "interviews.list", resourceType: "interviews" }), controller.list);
router.post("/", requirePermission(Permission.InterviewsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "interviews.create", resourceType: "interviews" }), controller.create);
router.get("/:id", requirePermission(Permission.InterviewsRead), validateParams(idParamsSchema), auditAccess({ action: "interviews.get", resourceType: "interviews" }), controller.get);
router.patch("/:id", requirePermission(Permission.InterviewsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "interviews.update", resourceType: "interviews" }), controller.update);

export default router;
