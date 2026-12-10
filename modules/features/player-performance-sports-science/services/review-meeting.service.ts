import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ReviewMeetingRepository,
  toReviewMeeting,
} from "../repositories/review-meeting.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  reviewMeetingNotFound,
  reviewMeetingInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createReviewMeetingEvent } from "../events/index.ts";
import {
  REVIEW_MEETING_STATUSES,
  REVIEW_MEETING_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ReviewMeetingListQuery {
  status?: string;
  playerId?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateReviewMeetingInput {
  playerId?: string;
  meetingOn: string;
  summary?: string;
}

export interface UpdateReviewMeetingInput {
  playerId?: string;
  meetingOn?: string;
  summary?: string;
  status?: string;
}

export class ReviewMeetingService {
  private readonly meetings: ReviewMeetingRepository;

  constructor(private readonly db: SqlClient) {
    this.meetings = new ReviewMeetingRepository(db);
  }

  async list(clubId: string, query: ReviewMeetingListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !REVIEW_MEETING_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown review meeting status: ${query.status}`);
    }

    const { rows, total } = await this.meetings.list(clubId, {
      status: query.status,
      playerId: query.playerId,
      page,
      limit,
    });

    return paginatedResult(rows.map(toReviewMeeting), total, page, limit);
  }

  async get(clubId: string, meetingId: string) {
    const row = await this.meetings.findById(clubId, meetingId);
    if (!row) {
      throw reviewMeetingNotFound(meetingId);
    }
    return toReviewMeeting(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateReviewMeetingInput,
    correlationId?: string,
  ) {
    const meeting = await this.meetings.create({
      clubId,
      playerId: input.playerId,
      meetingOn: input.meetingOn,
      summary: input.summary,
    });

    await new EventOutboxWriter(this.db).append(
      createReviewMeetingEvent(
        "created",
        toReviewMeeting(meeting),
        domainEventMeta(clubId, actorId, "review_meeting", meeting.id, correlationId),
      ),
    );

    return toReviewMeeting(meeting);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    meetingId: string,
    fields: UpdateReviewMeetingInput,
  ) {
    const existing = await this.meetings.findById(clubId, meetingId);
    if (!existing) {
      throw reviewMeetingNotFound(meetingId);
    }

    if (existing.status === "held") {
      throw reviewMeetingInvalidTransition({
        reason: "Held review meetings cannot be modified",
      });
    }

    if (fields.status !== undefined) {
      if (!REVIEW_MEETING_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown review meeting status: ${fields.status}`);
      }
      if (fields.status !== existing.status) {
        if (!isValidTransition(REVIEW_MEETING_STATUS_TRANSITIONS, existing.status, fields.status)) {
          throw reviewMeetingInvalidTransition({
            from: existing.status,
            to: fields.status,
          });
        }
      }
    }

    const updated = await this.meetings.update(clubId, meetingId, {
      playerId: fields.playerId,
      meetingOn: fields.meetingOn,
      summary: fields.summary,
      status: fields.status,
    });
    if (!updated) {
      throw reviewMeetingNotFound(meetingId);
    }

    const meta = domainEventMeta(clubId, actorId, "review_meeting", meetingId);
    const outbox = new EventOutboxWriter(this.db);

    if (fields.status === "held" && existing.status !== "held") {
      await outbox.append(
        createReviewMeetingEvent("held", toReviewMeeting(updated), meta),
      );
    } else {
      await outbox.append(
        createReviewMeetingEvent(
          "updated",
          { meetingId, changes: Object.keys(fields) },
          meta,
        ),
      );
    }

    return toReviewMeeting(updated);
  }
}

export async function getReviewMeetingService(): Promise<ReviewMeetingService> {
  return new ReviewMeetingService(await getDatabaseClient());
}
