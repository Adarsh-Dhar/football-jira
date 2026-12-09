import { pending } from "./pending.ts";

export const trainingSessionsController = {
  listSessions: pending("GET /training-sessions"),
  createSession: pending("POST /training-sessions"),
  getSession: pending(
    "GET /training-sessions/:sessionId",
  ),
  updateSession: pending(
    "PATCH /training-sessions/:sessionId",
  ),
  cancelSession: pending(
    "POST /training-sessions/:sessionId/cancel",
  ),
  assignCoaches: pending(
    "PUT /training-sessions/:sessionId/coaches",
  ),
  getParticipants: pending(
    "GET /training-sessions/:sessionId/participants",
  ),
  completeSession: pending(
    "POST /training-sessions/:sessionId/complete",
  ),
};
