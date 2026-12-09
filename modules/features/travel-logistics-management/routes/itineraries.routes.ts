import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/itineraries.schemas.ts";
import { controller } from "../controllers/itineraries.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.ItinerariesRead), validateQuery(listQuerySchema), auditAccess({ action: "itineraries.list", resourceType: "itineraries" }), controller.list);
router.post("/", requirePermission(Permission.ItinerariesManage), idempotency(), validateBody(createSchema), auditMutation({ action: "itineraries.create", resourceType: "itineraries" }), controller.create);
router.get("/:id", requirePermission(Permission.ItinerariesRead), validateParams(idParamsSchema), auditAccess({ action: "itineraries.get", resourceType: "itineraries" }), controller.get);
router.patch("/:id", requirePermission(Permission.ItinerariesManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "itineraries.update", resourceType: "itineraries" }), controller.update);

export default router;
