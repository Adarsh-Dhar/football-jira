import { Router } from "express";
import { Permission } from "../policies/permissions.ts";
import {
  auditAccess, auditMutation, authenticate, idempotency, requireClubContext,
  requirePermission, validateBody, validateParams, validateQuery,
} from "../middleware/index.ts";
import { createSchema, idParamsSchema, listQuerySchema, updateSchema } from "../schemas/competition-registrations.schemas.ts";
import { controller } from "../controllers/competition-registrations.controller.ts";

const router = Router();
router.use(authenticate(), requireClubContext());

router.get("/", requirePermission(Permission.CompetitionRegistrationsRead), validateQuery(listQuerySchema), auditAccess({ action: "competition-registrations.list", resourceType: "competition-registrations" }), controller.list);
router.post("/", requirePermission(Permission.CompetitionRegistrationsManage), idempotency(), validateBody(createSchema), auditMutation({ action: "competition-registrations.create", resourceType: "competition-registrations" }), controller.create);
router.get("/:id", requirePermission(Permission.CompetitionRegistrationsRead), validateParams(idParamsSchema), auditAccess({ action: "competition-registrations.get", resourceType: "competition-registrations" }), controller.get);
router.patch("/:id", requirePermission(Permission.CompetitionRegistrationsManage), validateParams(idParamsSchema), validateBody(updateSchema), auditMutation({ action: "competition-registrations.update", resourceType: "competition-registrations" }), controller.update);

export default router;
