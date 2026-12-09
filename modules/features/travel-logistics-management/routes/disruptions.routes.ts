import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/disruptions.schemas.ts";
import { controller } from "../controllers/disruptions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.DisruptionsRead), validateQuery(listQuerySchema), auditAccess({ action: "disruptions.list", resourceType: "disruptions" }), controller.list);
router.post("/", requirePermission(Permission.DisruptionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "disruptions.create", resourceType: "disruptions" }), controller.create);
router.get("/:id", requirePermission(Permission.DisruptionsRead), validateParams(idParamsSchema), auditAccess({ action: "disruptions.get", resourceType: "disruptions" }), controller.get);
router.patch("/:id", requirePermission(Permission.DisruptionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "disruptions.update", resourceType: "disruptions" }), controller.update);

export default router;
