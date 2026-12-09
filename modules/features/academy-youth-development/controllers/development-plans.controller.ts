import { pending } from "./pending.ts";

export const developmentPlansController = {
  listPlans: pending("GET /development-plans"),
  createPlan: pending("POST /development-plans"),
  getPlan: pending(
    "GET /development-plans/:planId",
  ),
  updatePlan: pending(
    "PATCH /development-plans/:planId",
  ),
  addGoal: pending(
    "POST /development-plans/:planId/goals",
  ),
  updateGoal: pending(
    "PATCH /development-plans/:planId/goals/:goalId",
  ),
  completeGoal: pending(
    "POST /development-plans/:planId/goals/:goalId/complete",
  ),
  scheduleReview: pending(
    "POST /development-plans/:planId/reviews",
  ),
  recordFeedback: pending(
    "POST /development-plans/:planId/feedback",
  ),
  getHistory: pending(
    "GET /development-plans/:planId/history",
  ),
};
