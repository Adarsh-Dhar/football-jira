import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/board-reports.schemas.ts";
import { controller } from "../controllers/board-reports.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.BoardReportsRead), validateQuery(listQuerySchema), auditAccess({ action: "board-reports.list", resourceType: "board-reports" }), controller.list);
router.post("/", requirePermission(Permission.BoardReportsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "board-reports.create", resourceType: "board-reports" }), controller.create);
router.get("/:id", requirePermission(Permission.BoardReportsRead), validateParams(idParamsSchema), auditAccess({ action: "board-reports.get", resourceType: "board-reports" }), controller.get);
router.patch("/:id", requirePermission(Permission.BoardReportsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "board-reports.update", resourceType: "board-reports" }), controller.update);

export default router;
