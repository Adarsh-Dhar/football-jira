import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/stock-levels.schemas.ts";
import { controller } from "../controllers/stock-levels.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.StockLevelsRead), validateQuery(listQuerySchema), auditAccess({ action: "stock-levels.list", resourceType: "stock-levels" }), controller.list);
router.post("/", requirePermission(Permission.StockLevelsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "stock-levels.create", resourceType: "stock-levels" }), controller.create);
router.get("/:id", requirePermission(Permission.StockLevelsRead), validateParams(idParamsSchema), auditAccess({ action: "stock-levels.get", resourceType: "stock-levels" }), controller.get);
router.patch("/:id", requirePermission(Permission.StockLevelsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "stock-levels.update", resourceType: "stock-levels" }), controller.update);

export default router;
