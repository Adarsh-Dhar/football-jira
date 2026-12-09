import { Router } from "express";

import {
  AcademyPermission,
} from "../policies/permissions.ts";

import {
  auditAccess,
  auditMutation,
  authenticate,
  requireClubContext,
  requirePermission,
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/index.ts";

import {
  cancelEventSchema,
  createEventSchema,
  eventIdParamsSchema,
  eventParticipantParamsSchema,
  listEventsQuerySchema,
  registerParticipantSchema,
  updateEventSchema,
} from "../schemas/events.schemas.ts";

import { eventsController } from "../controllers/events.controller.ts";

const router = Router();

router.use(authenticate(), requireClubContext());

router.get(
  "/camps",
  requirePermission(AcademyPermission.EventsRead),
  validateQuery(listEventsQuerySchema),
  auditAccess({
    action: "events.camps.list",
    resourceType: "event",
  }),
  eventsController.listCamps,
);

router.post(
  "/camps",
  requirePermission(AcademyPermission.EventsManage),
  validateBody(createEventSchema),
  auditMutation({
    action: "events.camp.create",
    resourceType: "event",
  }),
  eventsController.createCamp,
);

router.get(
  "/tournaments",
  requirePermission(AcademyPermission.EventsRead),
  validateQuery(listEventsQuerySchema),
  auditAccess({
    action: "events.tournaments.list",
    resourceType: "event",
  }),
  eventsController.listTournaments,
);

router.post(
  "/tournaments",
  requirePermission(AcademyPermission.EventsManage),
  validateBody(createEventSchema),
  auditMutation({
    action: "events.tournament.create",
    resourceType: "event",
  }),
  eventsController.createTournament,
);

router.get(
  "/parent-meetings",
  requirePermission(AcademyPermission.EventsRead),
  validateQuery(listEventsQuerySchema),
  auditAccess({
    action: "events.parent_meetings.list",
    resourceType: "event",
  }),
  eventsController.listParentMeetings,
);

router.post(
  "/parent-meetings",
  requirePermission(AcademyPermission.EventsManage),
  validateBody(createEventSchema),
  auditMutation({
    action: "events.parent_meeting.create",
    resourceType: "event",
  }),
  eventsController.createParentMeeting,
);

router.get(
  "/development-events",
  requirePermission(AcademyPermission.EventsRead),
  validateQuery(listEventsQuerySchema),
  auditAccess({
    action: "events.development.list",
    resourceType: "event",
  }),
  eventsController.listDevelopmentEvents,
);

router.post(
  "/development-events",
  requirePermission(AcademyPermission.EventsManage),
  validateBody(createEventSchema),
  auditMutation({
    action: "events.development.create",
    resourceType: "event",
  }),
  eventsController.createDevelopmentEvent,
);

router.get(
  "/",
  requirePermission(AcademyPermission.EventsRead),
  validateQuery(listEventsQuerySchema),
  auditAccess({
    action: "events.list",
    resourceType: "event",
  }),
  eventsController.listEvents,
);

router.post(
  "/",
  requirePermission(AcademyPermission.EventsManage),
  validateBody(createEventSchema),
  auditMutation({
    action: "events.create",
    resourceType: "event",
  }),
  eventsController.createEvent,
);

router.get(
  "/:eventId",
  requirePermission(AcademyPermission.EventsRead),
  validateParams(eventIdParamsSchema),
  auditAccess({
    action: "events.read",
    resourceType: "event",
    resourceIdParam: "eventId",
  }),
  eventsController.getEvent,
);

router.patch(
  "/:eventId",
  requirePermission(AcademyPermission.EventsManage),
  validateParams(eventIdParamsSchema),
  validateBody(updateEventSchema),
  auditMutation({
    action: "events.update",
    resourceType: "event",
    resourceIdParam: "eventId",
  }),
  eventsController.updateEvent,
);

router.post(
  "/:eventId/cancel",
  requirePermission(AcademyPermission.EventsManage),
  validateParams(eventIdParamsSchema),
  validateBody(cancelEventSchema),
  auditMutation({
    action: "events.cancel",
    resourceType: "event",
    resourceIdParam: "eventId",
  }),
  eventsController.cancelEvent,
);

router.post(
  "/:eventId/participants",
  requirePermission(AcademyPermission.EventsManage),
  validateParams(eventIdParamsSchema),
  validateBody(registerParticipantSchema),
  auditMutation({
    action: "events.participant.register",
    resourceType: "event",
    resourceIdParam: "eventId",
  }),
  eventsController.registerParticipant,
);

router.delete(
  "/:eventId/participants/:participantId",
  requirePermission(AcademyPermission.EventsManage),
  validateParams(eventParticipantParamsSchema),
  auditMutation({
    action: "events.participant.remove",
    resourceType: "event",
    resourceIdParam: "eventId",
  }),
  eventsController.removeParticipant,
);

export default router;
