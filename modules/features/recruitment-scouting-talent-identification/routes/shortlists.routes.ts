import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, strictRateLimit, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import {
  addMemberSchema, compareQuerySchema, createSchema, idParamsSchema, listQuerySchema,
  memberParamsSchema, membersQuerySchema, updateSchema,
} from "../schemas/shortlists.schemas.ts";
import { controller } from "../controllers/shortlists.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ShortlistsRead), validateQuery(listQuerySchema), auditAccess({ action: "shortlists.list", resourceType: "shortlists" }), controller.list);
router.post("/", requirePermission(Permission.ShortlistsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "shortlists.create", resourceType: "shortlists" }), controller.create);
router.get("/:id", requirePermission(Permission.ShortlistsRead), validateParams(idParamsSchema), auditAccess({ action: "shortlists.get", resourceType: "shortlists" }), controller.get);
router.patch("/:id", requirePermission(Permission.ShortlistsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "shortlists.update", resourceType: "shortlists" }), controller.update);

// Membership and comparison. A shortlist is a list of PLAYERS, so each
// route also needs the restricted targets grant (player data), and
// comparison additionally needs the restricted reports grant. The
// service then narrows which reports a caller sees.
router.get("/:id/targets", requirePermission(Permission.ShortlistsRead), requirePermission(Permission.TargetsRead), validateParams(idParamsSchema), validateQuery(membersQuerySchema), auditAccess({ action: "shortlists.targets.list", resourceType: "shortlists" }), controller.listTargets);
router.post("/:id/targets", requirePermission(Permission.ShortlistsManage), requirePermission(Permission.TargetsRead), idempotency(), validateParams(idParamsSchema), validateBody(addMemberSchema), auditMutation({ action: "shortlists.targets.add", resourceType: "shortlists" }), controller.addTarget);
router.delete("/:id/targets/:targetId", requirePermission(Permission.ShortlistsManage), validateParams(memberParamsSchema), auditMutation({ action: "shortlists.targets.remove", resourceType: "shortlists" }), controller.removeTarget);
router.get("/:id/compare", requirePermission(Permission.ShortlistsRead), requirePermission(Permission.TargetsRead), requirePermission(Permission.ScoutingReportsRead), validateParams(idParamsSchema), validateQuery(compareQuerySchema), auditAccess({ action: "shortlists.compare", resourceType: "shortlists" }), controller.compare);

export default router;
