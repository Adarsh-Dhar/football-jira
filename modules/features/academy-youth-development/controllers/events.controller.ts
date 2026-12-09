import { pending } from "./pending.ts";

export const eventsController = {
  listEvents: pending("GET /events"),
  createEvent: pending("POST /events"),
  listCamps: pending("GET /events/camps"),
  createCamp: pending("POST /events/camps"),
  listTournaments: pending("GET /events/tournaments"),
  createTournament: pending("POST /events/tournaments"),
  listParentMeetings: pending(
    "GET /events/parent-meetings",
  ),
  createParentMeeting: pending(
    "POST /events/parent-meetings",
  ),
  listDevelopmentEvents: pending(
    "GET /events/development-events",
  ),
  createDevelopmentEvent: pending(
    "POST /events/development-events",
  ),
  getEvent: pending("GET /events/:eventId"),
  updateEvent: pending("PATCH /events/:eventId"),
  cancelEvent: pending(
    "POST /events/:eventId/cancel",
  ),
  registerParticipant: pending(
    "POST /events/:eventId/participants",
  ),
  removeParticipant: pending(
    "DELETE /events/:eventId/participants/:participantId",
  ),
};
