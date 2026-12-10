import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  idempotency,
  publicApplicationRateLimit,
  requireAnyPermission,
  requireClubContext,
  requirePermission,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";
import {
  isUuid,
  runWithClubContext,
} from "../../../shared/database/context.ts";
import { HttpError } from "../errors/app-error.ts";

import {
  createTrialApplicationSchema,
  listTrialsQuerySchema,
  recordTrialDecisionSchema,
  recordTrialFeedbackSchema,
  scheduleTrialSchema,
  trialIdParamsSchema,
} from "../schemas/trials.schemas.ts";

import { trialsController } from "../controllers/trials.controller.ts";

const router = Router();

function publicClubContext() {
  return (req: any, _res: any, next: any) => {
    try {
      const clubId = req.headers["x-club-id"];
      if (typeof clubId !== "string" || !isUuid(clubId)) {
        throw new HttpError(400, "Club context could not be determined");
      }
      req.clubId = clubId;
      runWithClubContext(clubId, () => next());
    } catch (error) {
      next(error);
    }
  };
}

// Public trial applications are registered before the
// auth middleware so unauthenticated candidates can apply.
router.post(
  "/applications",
  publicApplicationRateLimit,
  publicClubContext(),
  idempotency(),
  validateBody(createTrialApplicationSchema),
  auditMutation({
    action: "trials.application.submit",
    resourceType: "trial",
  }),
  trialsController.createApplication,
);

router.use(authenticate(), requireClubContext());

router.get(
  "/",
  requirePermission(AcademyPermission.TrialsRead),
  validateQuery(listTrialsQuerySchema),
  auditAccess({
    action: "trials.list",
    resourceType: "trial",
  }),
  trialsController.listTrials,
);

router.get(
  "/:trialId",
  requirePermission(AcademyPermission.TrialsRead),
  validateParams(trialIdParamsSchema),
  auditAccess({
    action: "trials.read",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.getTrial,
);

router.post(
  "/:trialId/schedule",
  requirePermission(AcademyPermission.TrialsManage),
  validateParams(trialIdParamsSchema),
  validateBody(scheduleTrialSchema),
  auditMutation({
    action: "trials.schedule",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.scheduleTrial,
);

router.post(
  "/:trialId/feedback/scout",
  requirePermission(AcademyPermission.TrialsManage),
  validateParams(trialIdParamsSchema),
  validateBody(recordTrialFeedbackSchema),
  auditMutation({
    action: "trials.feedback.scout",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.recordScoutFeedback,
);

router.post(
  "/:trialId/feedback/coach",
  requirePermission(AcademyPermission.TrialsManage),
  validateParams(trialIdParamsSchema),
  validateBody(recordTrialFeedbackSchema),
  auditMutation({
    action: "trials.feedback.coach",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.recordCoachFeedback,
);

router.post(
  "/:trialId/decision",
  requirePermission(AcademyPermission.TrialsManage),
  validateParams(trialIdParamsSchema),
  validateBody(recordTrialDecisionSchema),
  auditMutation({
    action: "trials.decision.record",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.recordDecision,
);

router.post(
  "/:trialId/approve",
  requirePermission(AcademyPermission.TrialsManage),
  validateParams(trialIdParamsSchema),
  auditMutation({
    action: "trials.approve",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.approveCandidate,
);

router.post(
  "/:trialId/reject",
  requirePermission(AcademyPermission.TrialsManage),
  validateParams(trialIdParamsSchema),
  validateBody(recordTrialDecisionSchema.pick({
    notes: true,
  })),
  auditMutation({
    action: "trials.reject",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.rejectCandidate,
);

router.post(
  "/:trialId/convert",
  requireAnyPermission(
    AcademyPermission.TrialsManage,
    AcademyPermission.PlayersCreate,
  ),
  idempotency(),
  validateParams(trialIdParamsSchema),
  auditMutation({
    action: "trials.convert",
    resourceType: "trial",
    resourceIdParam: "trialId",
  }),
  trialsController.convertToPlayer,
);

export default router;
