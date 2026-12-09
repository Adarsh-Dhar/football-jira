import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/traditions.schemas.ts";
import { controller } from "../controllers/traditions.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TraditionsRead), validateQuery(listQuerySchema), auditAccess({ action: "traditions.list", resourceType: "traditions" }), controller.list);
router.post("/", requirePermission(Permission.TraditionsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "traditions.create", resourceType: "traditions" }), controller.create);
router.get("/:id", requirePermission(Permission.TraditionsRead), validateParams(idParamsSchema), auditAccess({ action: "traditions.get", resourceType: "traditions" }), controller.get);
router.patch("/:id", requirePermission(Permission.TraditionsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "traditions.update", resourceType: "traditions" }), controller.update);

export default router;
