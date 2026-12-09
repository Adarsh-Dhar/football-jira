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
  assignSessionStaffSchema,
  cancelSessionSchema,
  createTrainingSessionSchema,
  listSessionsQuerySchema,
  sessionIdParamsSchema,
  updateTrainingSessionSchema,
} from "../schemas/training-sessions.schemas.ts";

import { trainingSessionsController } from "../controllers/training-sessions.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.TrainingRead),
  validateQuery(listSessionsQuerySchema),
  auditAccess({
    action: "training.list",
    resourceType: "training_session",
  }),
  trainingSessionsController.listSessions,
);

router.post(
  "/",
  requirePermission(AcademyPermission.TrainingManage),
  validateBody(createTrainingSessionSchema),
  auditMutation({
    action: "training.create",
    resourceType: "training_session",
  }),
  trainingSessionsController.createSession,
);

router.get(
  "/:sessionId",
  requirePermission(AcademyPermission.TrainingRead),
  validateParams(sessionIdParamsSchema),
  auditAccess({
    action: "training.read",
    resourceType: "training_session",
    resourceIdParam: "sessionId",
  }),
  trainingSessionsController.getSession,
);

router.patch(
  "/:sessionId",
  requirePermission(AcademyPermission.TrainingManage),
  validateParams(sessionIdParamsSchema),
  validateBody(updateTrainingSessionSchema),
  auditMutation({
    action: "training.update",
    resourceType: "training_session",
    resourceIdParam: "sessionId",
  }),
  trainingSessionsController.updateSession,
);

router.post(
  "/:sessionId/cancel",
  requirePermission(AcademyPermission.TrainingManage),
  validateParams(sessionIdParamsSchema),
  validateBody(cancelSessionSchema),
  auditMutation({
    action: "training.cancel",
    resourceType: "training_session",
    resourceIdParam: "sessionId",
  }),
  trainingSessionsController.cancelSession,
);

router.put(
  "/:sessionId/coaches",
  requirePermission(AcademyPermission.TrainingManage),
  validateParams(sessionIdParamsSchema),
  validateBody(assignSessionStaffSchema),
  auditMutation({
    action: "training.assign_coaches",
    resourceType: "training_session",
    resourceIdParam: "sessionId",
  }),
  trainingSessionsController.assignCoaches,
);

router.get(
  "/:sessionId/participants",
  requireAnyPermission(
    AcademyPermission.TrainingRead,
    AcademyPermission.AttendanceRead,
  ),
  validateParams(sessionIdParamsSchema),
  auditAccess({
    action: "training.participants.read",
    resourceType: "training_session",
    resourceIdParam: "sessionId",
  }),
  trainingSessionsController.getParticipants,
);

router.post(
  "/:sessionId/complete",
  requirePermission(AcademyPermission.TrainingManage),
  validateParams(sessionIdParamsSchema),
  auditMutation({
    action: "training.complete",
    resourceType: "training_session",
    resourceIdParam: "sessionId",
  }),
  trainingSessionsController.completeSession,
);

export default router;
