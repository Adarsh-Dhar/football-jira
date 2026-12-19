import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateQuery,
} from "../middleware/index.ts";
import { linkSchema, listQuerySchema, meLinkSchema } from "../schemas/scouts.schemas.ts";
import { controller } from "../controllers/scouts.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ScoutsRead), validateQuery(listQuerySchema), auditAccess({ action: "scouts.list", resourceType: "scouts" }), controller.list);
router.get("/me", requirePermission(Permission.ScoutsRead), auditAccess({ action: "scouts.me", resourceType: "scouts" }), controller.me);
router.get("/members", requirePermission(Permission.ScoutsManage), auditAccess({ action: "scouts.members", resourceType: "scouts" }), controller.members);
router.post("/link", requirePermission(Permission.ScoutsManage), idempotency(), validateBody(linkSchema), auditMutation({ action: "scouts.link", resourceType: "scouts" }), controller.link);
// Manager-only: a self-service link would let any scout claim any staff record.
router.post("/me/link", requirePermission(Permission.ScoutsManage), idempotency(), validateBody(meLinkSchema), auditMutation({ action: "scouts.me.link", resourceType: "scouts" }), controller.linkSelf);

export default router;
