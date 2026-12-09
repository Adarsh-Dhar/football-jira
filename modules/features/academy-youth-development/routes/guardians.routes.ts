import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  requireAnyPermission,
  requireClubContext,
  requireGuardianAccess,
  requirePermission,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  createGuardianSchema,
  guardianIdParamsSchema,
  registerDeviceSchema,
  guardianPlayerParamsSchema,
  linkGuardianSchema,
  listGuardiansQuerySchema,
  updateContactPreferencesSchema,
  updateGuardianSchema,
} from "../schemas/guardians.schemas.ts";

import { guardiansController } from "../controllers/guardians.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.GuardiansRead),
  validateQuery(listGuardiansQuerySchema),
  auditAccess({
    action: "guardians.list",
    resourceType: "guardian",
  }),
  guardiansController.listGuardians,
);

router.post(
  "/",
  requirePermission(AcademyPermission.GuardiansManage),
  validateBody(createGuardianSchema),
  auditMutation({
    action: "guardians.create",
    resourceType: "guardian",
  }),
  guardiansController.createGuardian,
);

router.get(
  "/:guardianId",
  requirePermission(AcademyPermission.GuardiansRead),
  validateParams(guardianIdParamsSchema),
  requireGuardianAccess(),
  auditAccess({
    action: "guardians.read",
    resourceType: "guardian",
    resourceIdParam: "guardianId",
  }),
  guardiansController.getGuardian,
);

router.patch(
  "/:guardianId",
  requirePermission(AcademyPermission.GuardiansManage),
  validateParams(guardianIdParamsSchema),
  requireGuardianAccess(),
  validateBody(updateGuardianSchema),
  auditMutation({
    action: "guardians.update",
    resourceType: "guardian",
    resourceIdParam: "guardianId",
  }),
  guardiansController.updateGuardian,
);

router.post(
  "/:guardianId/players",
  requirePermission(AcademyPermission.GuardiansManage),
  validateParams(guardianIdParamsSchema),
  requireGuardianAccess(),
  validateBody(linkGuardianSchema),
  auditMutation({
    action: "guardians.link_player",
    resourceType: "guardian",
    resourceIdParam: "guardianId",
  }),
  guardiansController.linkGuardianToPlayer,
);

router.delete(
  "/:guardianId/players/:playerId",
  requirePermission(AcademyPermission.GuardiansManage),
  validateParams(guardianPlayerParamsSchema),
  requireGuardianAccess(),
  auditMutation({
    action: "guardians.unlink_player",
    resourceType: "guardian",
    resourceIdParam: "guardianId",
  }),
  guardiansController.unlinkGuardianFromPlayer,
);

router.get(
  "/:guardianId/players",
  requireAnyPermission(
    AcademyPermission.GuardiansRead,
    AcademyPermission.PlayersRead,
  ),
  validateParams(guardianIdParamsSchema),
  requireGuardianAccess(),
  auditAccess({
    action: "guardians.players.read",
    resourceType: "guardian",
    resourceIdParam: "guardianId",
  }),
  guardiansController.getGuardianPlayers,
);

router.patch(
  "/:guardianId/contact-preferences",
  requirePermission(AcademyPermission.GuardiansManage),
  validateParams(guardianIdParamsSchema),
  requireGuardianAccess(),
  validateBody(updateContactPreferencesSchema),
  auditMutation({
    action: "guardians.contact_preferences.update",
    resourceType: "guardian",
    resourceIdParam: "guardianId",
  }),
  guardiansController.updateContactPreferences,
);

router.post(
  "/:guardianId/devices",
  requirePermission(AcademyPermission.GuardiansManage),
  validateParams(guardianIdParamsSchema),
  requireGuardianAccess(),
  validateBody(registerDeviceSchema),
  auditMutation({
    action: "guardians.device.register",
    resourceType: "guardian",
    resourceIdParam: "guardianId",
  }),
  guardiansController.registerDevice,
);

export default router;
