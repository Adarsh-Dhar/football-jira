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
  requirePermission,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  addQualificationSchema,
  coachIdParamsSchema,
  createCoachSchema,
  listCoachesQuerySchema,
  qualificationParamsSchema,
  updateCoachSchema,
  updateQualificationSchema,
} from "../schemas/coaches.schemas.ts";

import { coachesController } from "../controllers/coaches.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.CoachesRead),
  validateQuery(listCoachesQuerySchema),
  auditAccess({
    action: "coaches.list",
    resourceType: "coach",
  }),
  coachesController.listCoaches,
);

router.post(
  "/",
  requirePermission(AcademyPermission.CoachesManage),
  validateBody(createCoachSchema),
  auditMutation({
    action: "coaches.create",
    resourceType: "coach",
  }),
  coachesController.createCoach,
);

router.get(
  "/:coachId",
  requirePermission(AcademyPermission.CoachesRead),
  validateParams(coachIdParamsSchema),
  auditAccess({
    action: "coaches.read",
    resourceType: "coach",
    resourceIdParam: "coachId",
  }),
  coachesController.getCoach,
);

router.patch(
  "/:coachId",
  requirePermission(AcademyPermission.CoachesManage),
  validateParams(coachIdParamsSchema),
  validateBody(updateCoachSchema),
  auditMutation({
    action: "coaches.update",
    resourceType: "coach",
    resourceIdParam: "coachId",
  }),
  coachesController.updateCoach,
);

router.get(
  "/:coachId/teams",
  requireAnyPermission(
    AcademyPermission.CoachesRead,
    AcademyPermission.TeamsRead,
  ),
  validateParams(coachIdParamsSchema),
  auditAccess({
    action: "coaches.teams.read",
    resourceType: "coach",
    resourceIdParam: "coachId",
  }),
  coachesController.getAssignedTeams,
);

router.post(
  "/:coachId/qualifications",
  requirePermission(AcademyPermission.CoachesManage),
  validateParams(coachIdParamsSchema),
  validateBody(addQualificationSchema),
  auditMutation({
    action: "coaches.qualification.add",
    resourceType: "coach",
    resourceIdParam: "coachId",
  }),
  coachesController.addQualification,
);

router.patch(
  "/:coachId/qualifications/:qualificationId",
  requirePermission(AcademyPermission.CoachesManage),
  validateParams(qualificationParamsSchema),
  validateBody(updateQualificationSchema),
  auditMutation({
    action: "coaches.qualification.update",
    resourceType: "coach",
    resourceIdParam: "coachId",
  }),
  coachesController.updateQualification,
);

export default router;
