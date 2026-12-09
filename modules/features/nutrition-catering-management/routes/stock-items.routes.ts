import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/stock-items.schemas.ts";
import { controller } from "../controllers/stock-items.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.StockItemsRead), validateQuery(listQuerySchema), auditAccess({ action: "stock-items.list", resourceType: "stock-items" }), controller.list);
router.post("/", requirePermission(Permission.StockItemsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "stock-items.create", resourceType: "stock-items" }), controller.create);
router.get("/:id", requirePermission(Permission.StockItemsRead), validateParams(idParamsSchema), auditAccess({ action: "stock-items.get", resourceType: "stock-items" }), controller.get);
router.patch("/:id", requirePermission(Permission.StockItemsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "stock-items.update", resourceType: "stock-items" }), controller.update);

export default router;
