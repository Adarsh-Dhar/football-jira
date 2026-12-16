import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, linkPlayerSchema, listQuerySchema, updateSchema } from "../schemas/targets.schemas.ts";
import { controller } from "../controllers/targets.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TargetsRead), validateQuery(listQuerySchema), auditAccess({ action: "targets.list", resourceType: "targets" }), controller.list);
router.post("/", requirePermission(Permission.TargetsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "targets.create", resourceType: "targets" }), controller.create);
router.get("/:id", requirePermission(Permission.TargetsRead), validateParams(idParamsSchema), auditAccess({ action: "targets.get", resourceType: "targets" }), controller.get);
router.patch("/:id", requirePermission(Permission.TargetsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "targets.update", resourceType: "targets" }), controller.update);
// Conversion point: a signed recruit target becomes a squad player
// record so Player 360 can show the recruitment history.
router.post("/:id/link-player", requirePermission(Permission.TargetsManage), validateParams(idParamsSchema), idempotency(), validateBody(linkPlayerSchema), auditMutation({ action: "targets.link-player", resourceType: "targets" }), controller.linkPlayer);

export default router;
