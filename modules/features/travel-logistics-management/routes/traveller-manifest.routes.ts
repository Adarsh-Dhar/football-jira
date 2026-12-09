import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/traveller-manifest.schemas.ts";
import { controller } from "../controllers/traveller-manifest.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.TravellerManifestRead), validateQuery(listQuerySchema), auditAccess({ action: "traveller-manifest.list", resourceType: "traveller-manifest" }), controller.list);
router.post("/", requirePermission(Permission.TravellerManifestManage), idempotency(), validateBody(createSchema), auditMutation({ action: "traveller-manifest.create", resourceType: "traveller-manifest" }), controller.create);
router.get("/:id", requirePermission(Permission.TravellerManifestRead), validateParams(idParamsSchema), auditAccess({ action: "traveller-manifest.get", resourceType: "traveller-manifest" }), controller.get);
router.patch("/:id", requirePermission(Permission.TravellerManifestManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "traveller-manifest.update", resourceType: "traveller-manifest" }), controller.update);

export default router;
