import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SquadRepository,
} from "../repositories/squad.repository.ts";
import {
  SquadMembershipRepository,
} from "../repositories/membership.repository.ts";
import {
  OnboardingTaskRepository,
} from "../repositories/onboarding-task.repository.ts";
import { squadNotFound } from "../errors/index.ts";
import { todayIso } from "../utils/index.ts";

export interface PromotionApplication {
  clubId: string;
  playerId: string;
  targetSquad?: string;
  promotedOn: string; // YYYY-MM-DD
}

/**
 * Applies an academy.player.promoted event inside the squad
 * module: squad membership, the onboarding workflow, and the
 * executed downstream actions (PR announcement request and
 * travel booking request).
 */
export class SquadPromotionService {
  private readonly squads: SquadRepository;
  private readonly memberships: SquadMembershipRepository;
  private readonly tasks: OnboardingTaskRepository;

  constructor(private readonly db: SqlClient) {
    this.squads = new SquadRepository(db);
    this.memberships = new SquadMembershipRepository(db);
    this.tasks = new OnboardingTaskRepository(db);
  }

  private async resolveSquadId(
    clubId: string,
    targetSquad?: string,
  ): Promise<string> {
    if (targetSquad) {
      const named = await this.squads.findActiveByName(
        clubId,
        targetSquad,
      );
      if (named) return named.id;
    }

    const typed = await this.squads.findLatestActiveByType(
      clubId,
      "first_team",
    );
    if (typed) return typed.id;

    const newest = await this.squads.findLatestActive(clubId);
    if (newest) return newest.id;

    // Fail loudly: the relay marks the event failed and retries
    // rather than silently dropping the promotion.
    throw squadNotFound(
      `No active squad found for club ${clubId} ` +
        `(target: ${targetSquad ?? "any"})`,
    );
  }

  async applyPromotion(input: PromotionApplication): Promise<void> {
    const squadId = await this.resolveSquadId(
      input.clubId,
      input.targetSquad,
    );

    const existing =
      await this.memberships.findActiveBySquadAndPlayer(
        input.clubId,
        squadId,
        input.playerId,
      );
    if (!existing) {
      await this.memberships.create({
        clubId: input.clubId,
        squadId,
        playerId: input.playerId,
        joinedOn: input.promotedOn ?? todayIso(),
      });
    }

    const onboardingTasks: [string, string][] = [
      ["kit", "Issue first-team kit and equipment"],
      ["travel", "Arrange first-team travel and accommodation"],
      ["player_relations", "Introduce player to PR and media team"],
      ["coaching", "Schedule coaching staff introductions"],
    ];
    for (const [department, title] of onboardingTasks) {
      await this.tasks.create({
        clubId: input.clubId,
        playerId: input.playerId,
        department,
        title,
      });
    }

    // Executed onboarding actions (best-effort: a failure here
    // must not roll back the membership, but is logged).
    await this.requestPrAnnouncement(input).catch((error) =>
      console.error("PR announcement request failed:", error),
    );
    await this.requestTravelBooking(input).catch((error) =>
      console.error("Travel booking request failed:", error),
    );
  }

  /** PR announcement -> media module media request. */
  private async requestPrAnnouncement(
    input: PromotionApplication,
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO media_media_requests
         (club_id, title, requested_by)
       VALUES ($1, $2, 'academy-youth-development')`,
      [
        input.clubId,
        `PR announcement: academy player ${input.playerId} promoted to ${input.targetSquad ?? "first team"}`,
      ],
    );
  }

  /** Travel booking -> travel module trip + booking request. */
  private async requestTravelBooking(
    input: PromotionApplication,
  ): Promise<void> {
    const trip = await this.db.query<{ id: string }>(
      `INSERT INTO logi_trips
         (club_id, title, trip_type, departs_at, status)
       VALUES ($1, $2, 'player', $3::timestamptz, 'planning')
       RETURNING id`,
      [
        input.clubId,
        `First-team travel — player ${input.playerId}`,
        `${input.promotedOn}T00:00:00Z`,
      ],
    );
    const tripId = trip.rows[0]?.id;
    if (!tripId) return;
    await this.db.query(
      `INSERT INTO logi_bookings
         (club_id, trip_id, booking_type, status)
       VALUES ($1, $2, 'travel', 'requested')`,
      [input.clubId, tripId],
    );
  }
}
