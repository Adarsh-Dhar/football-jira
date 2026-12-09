import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/transfer-windows.schemas.ts";
import { controller } from "../controllers/transfer-windows.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TransferWindowsRead), validateQuery(listQuerySchema), auditAccess({ action: "transfer-windows.list", resourceType: "transfer-windows" }), controller.list);
router.post("/", requirePermission(Permission.TransferWindowsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "transfer-windows.create", resourceType: "transfer-windows" }), controller.create);
router.get("/:id", requirePermission(Permission.TransferWindowsRead), validateParams(idParamsSchema), auditAccess({ action: "transfer-windows.get", resourceType: "transfer-windows" }), controller.get);
router.patch("/:id", requirePermission(Permission.TransferWindowsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "transfer-windows.update", resourceType: "transfer-windows" }), controller.update);

export default router;
