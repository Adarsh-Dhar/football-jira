import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/set-pieces.schemas.ts";
import { controller } from "../controllers/set-pieces.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.SetPiecesRead), validateQuery(listQuerySchema), auditAccess({ action: "set-pieces.list", resourceType: "set-pieces" }), controller.list);
router.post("/", requirePermission(Permission.SetPiecesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "set-pieces.create", resourceType: "set-pieces" }), controller.create);
router.get("/:id", requirePermission(Permission.SetPiecesRead), validateParams(idParamsSchema), auditAccess({ action: "set-pieces.get", resourceType: "set-pieces" }), controller.get);
router.patch("/:id", requirePermission(Permission.SetPiecesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "set-pieces.update", resourceType: "set-pieces" }), controller.update);

export default router;
