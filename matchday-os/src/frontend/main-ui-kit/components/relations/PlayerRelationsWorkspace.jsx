import React from "react";
import DepartmentWorkspace from "../ops/DepartmentWorkspace";
import PlayerCaseDetail from "./PlayerCaseDetail";

const REL = "/modules/player-relations-management";

// datetime-local inputs produce "YYYY-MM-DDTHH:mm"; the API expects
// an ISO datetime, so convert before submit.
const toIso = (value) => (value ? new Date(value).toISOString() : undefined);

const PLAYER_ENTITY = {
  module: "squad-player-coordination",
  resource: "players",
  labelKey: "fullName",
};
const STAFF_ENTITY = {
  module: "staff-management-human-resources",
  resource: "staff",
  labelKey: "fullName",
};

/**
 * PlayerRelationsWorkspace: the player-facing care queues -
 * meetings, feedback sessions, contract discussions, concerns,
 * grievances, mentoring, exit interviews, leadership group,
 * development objectives, surveys and recognitions - plus the
 * per-player case detail panel. Welfare and safeguarding material
 * stays behind its own restricted permissions; this workspace only
 * surfaces what the API returns.
 */
export default function PlayerRelationsWorkspace() {
  return (
    <DepartmentWorkspace
      title="Player Relations"
      subtitle="Meetings, feedback, concerns, grievances and player development."
      panels={[<PlayerCaseDetail key="case" />]}
      queues={[
        {
          title: "Player meetings",
          path: `${REL}/meetings`,
          fields: [
            { key: "title", label: "Meeting" },
            { key: "meetingType", label: "Type" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
          create: {
            label: "Schedule meeting",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              {
                key: "meetingType",
                label: "Meeting type",
                type: "select",
                required: true,
                options: [
                  { label: "One-to-one", value: "one_to_one" },
                  { label: "Review", value: "review" },
                  { label: "Check-in", value: "check_in" },
                  { label: "Exit", value: "exit" },
                  { label: "Other", value: "other" },
                ],
              },
              { key: "scheduledAt", label: "Scheduled at", type: "datetime-local", required: true },
            ],
            body: (values) => ({ ...values, scheduledAt: toIso(values.scheduledAt) }),
          },
          actions: [
            { label: "Mark held", status: "held", primary: true, when: ["scheduled"] },
            { label: "Cancel", status: "cancelled", when: ["scheduled"] },
          ],
        },
        {
          title: "Feedback sessions",
          path: `${REL}/feedback-sessions`,
          fields: [
            { key: "title", label: "Session" },
            { key: "heldOn", label: "Held" },
          ],
          create: {
            label: "Schedule feedback session",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "heldOn", label: "Held on", type: "date" },
              { key: "summaryRef", label: "Summary reference" },
            ],
          },
          actions: [
            { label: "Mark held", status: "held", primary: true, when: ["scheduled"] },
          ],
        },
        {
          title: "Contract discussions",
          path: `${REL}/contract-discussions`,
          fields: [
            { key: "title", label: "Discussion" },
            { key: "scheduledAt", label: "Scheduled" },
          ],
          create: {
            label: "Schedule discussion",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "scheduledAt", label: "Scheduled at", type: "datetime-local", required: true },
            ],
            body: (values) => ({ ...values, scheduledAt: toIso(values.scheduledAt) }),
          },
          actions: [
            { label: "Mark held", status: "held", primary: true, when: ["planned"] },
            { label: "Cancel", status: "cancelled", when: ["planned"] },
          ],
        },
        {
          title: "Concerns & requests",
          path: `${REL}/concerns-requests`,
          fields: [
            { key: "title", label: "Concern" },
            { key: "summary", label: "Summary" },
            { key: "createdAt", label: "Raised" },
          ],
          create: {
            label: "Raise concern",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "summary", label: "Summary", type: "textarea", required: true },
            ],
          },
          actions: [
            { label: "Start review", status: "in_progress", primary: true, when: ["open", "received", "new"] },
            { label: "Resolve", status: "resolved", when: ["in_progress", "open"] },
          ],
        },
        {
          title: "Grievances",
          path: `${REL}/grievances`,
          fields: [
            { key: "title", label: "Grievance" },
            { key: "summary", label: "Summary" },
            { key: "createdAt", label: "Raised" },
          ],
          create: {
            label: "Raise grievance",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "summary", label: "Summary", type: "textarea", required: true },
            ],
          },
          actions: [
            { label: "Start review", status: "under_review", primary: true, when: ["received", "open"] },
            { label: "Resolve", status: "resolved", when: ["under_review"] },
            { label: "Close", status: "closed", when: ["resolved", "under_review"] },
          ],
        },
        {
          title: "Mentoring",
          path: `${REL}/mentoring`,
          fields: [
            { key: "mentorId", label: "Mentor" },
            { key: "menteeId", label: "Mentee" },
            { key: "startsOn", label: "Started" },
          ],
          create: {
            label: "New mentoring pair",
            fields: [
              {
                key: "mentorId",
                label: "Mentor",
                type: "entity",
                entity: STAFF_ENTITY,
                required: true,
              },
              {
                key: "menteeId",
                label: "Mentee",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "startsOn", label: "Starts on", type: "date" },
            ],
          },
          actions: [
            { label: "End", status: "ended", danger: true, when: ["active"] },
          ],
        },
        {
          title: "Exit interviews",
          path: `${REL}/exit-interviews`,
          fields: [
            { key: "title", label: "Interview" },
            { key: "conductedOn", label: "Conducted" },
          ],
          create: {
            label: "Schedule exit interview",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "conductedOn", label: "Conducted on", type: "date" },
              { key: "summaryRef", label: "Summary reference" },
            ],
          },
          actions: [
            { label: "Mark held", status: "held", primary: true, when: ["scheduled"] },
          ],
        },
        {
          title: "Leadership group",
          path: `${REL}/leadership-group`,
          fields: [
            { key: "playerId", label: "Player" },
            { key: "leadershipRole", label: "Role" },
            { key: "fromOn", label: "From" },
          ],
          create: {
            label: "Appoint leader",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              {
                key: "leadershipRole",
                label: "Leadership role",
                type: "select",
                required: true,
                options: [
                  { label: "Captain", value: "captain" },
                  { label: "Vice-captain", value: "vice_captain" },
                  { label: "Senior player", value: "senior_player" },
                  { label: "Youth ambassador", value: "youth_ambassador" },
                ],
              },
              { key: "fromOn", label: "From on", type: "date" },
            ],
          },
          actions: [
            { label: "End term", status: "ended", when: ["active"] },
          ],
        },
        {
          title: "Development objectives",
          path: `${REL}/development-objectives`,
          fields: [
            { key: "objective", label: "Objective" },
            { key: "playerId", label: "Player" },
            { key: "reviewOn", label: "Review" },
          ],
          create: {
            label: "New objective",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "objective", label: "Objective", type: "textarea", required: true },
              { key: "reviewOn", label: "Review on", type: "date" },
            ],
          },
          actions: [
            { label: "Mark achieved", status: "achieved", primary: true, when: ["active"] },
            { label: "Drop", status: "dropped", danger: true, when: ["active"] },
          ],
        },
        {
          title: "Player surveys",
          path: `${REL}/surveys`,
          fields: [
            { key: "title", label: "Survey" },
            { key: "opensOn", label: "Opens" },
            { key: "closesOn", label: "Closes" },
          ],
          create: {
            label: "New survey",
            fields: [
              { key: "title", label: "Title", required: true },
              { key: "opensOn", label: "Opens on", type: "date" },
              { key: "closesOn", label: "Closes on", type: "date" },
            ],
          },
          actions: [
            { label: "Open", status: "open", primary: true, when: ["draft"] },
            { label: "Close", status: "closed", when: ["open"] },
          ],
        },
        {
          title: "Recognitions",
          path: `${REL}/recognitions`,
          fields: [
            { key: "title", label: "Recognition" },
            { key: "playerId", label: "Player" },
            { key: "awardedOn", label: "Awarded" },
          ],
          create: {
            label: "New recognition",
            fields: [
              {
                key: "playerId",
                label: "Player",
                type: "entity",
                entity: PLAYER_ENTITY,
                required: true,
              },
              { key: "title", label: "Title", required: true },
              { key: "awardedOn", label: "Awarded on", type: "date" },
            ],
          },
        },
      ]}
    />
  );
}
