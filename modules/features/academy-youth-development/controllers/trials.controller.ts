import { pending } from "./pending.ts";

export const trialsController = {
  listTrials: pending("GET /trials"),
  createApplication: pending("POST /trials/applications"),
  getTrial: pending("GET /trials/:trialId"),
  scheduleTrial: pending(
    "POST /trials/:trialId/schedule",
  ),
  recordScoutFeedback: pending(
    "POST /trials/:trialId/feedback/scout",
  ),
  recordCoachFeedback: pending(
    "POST /trials/:trialId/feedback/coach",
  ),
  recordDecision: pending(
    "POST /trials/:trialId/decision",
  ),
  approveCandidate: pending(
    "POST /trials/:trialId/approve",
  ),
  rejectCandidate: pending(
    "POST /trials/:trialId/reject",
  ),
  convertToPlayer: pending(
    "POST /trials/:trialId/convert",
  ),
};
