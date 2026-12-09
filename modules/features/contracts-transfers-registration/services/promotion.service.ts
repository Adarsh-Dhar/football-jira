import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";

export interface PromotionApplication {
  clubId: string;
  playerId: string;
  targetSquad?: string;
  promotedOn: string; // YYYY-MM-DD
}

/**
 * academy.player.promoted -> draft a professional contract and
 * open a first-team registration task.
 */
export class ContractsPromotionService {
  constructor(private readonly db: SqlClient) {}

  async applyPromotion(input: PromotionApplication): Promise<void> {
    await this.db.query(
      `INSERT INTO ctr_contracts
         (club_id, title, player_id, starts_on, status)
       VALUES ($1, $2, $3, $4::date, 'draft')`,
      [
        input.clubId,
        `Professional contract — academy promotion (${input.targetSquad ?? "first team"})`,
        input.playerId,
        input.promotedOn,
      ],
    );

    await this.db.query(
      `INSERT INTO ctr_registrations
         (club_id, title, player_id, competition, due_on, status)
       VALUES ($1, $2, $3, 'first_team', $4::date, 'pending')`,
      [
        input.clubId,
        `First-team registration — ${input.playerId}`,
        input.playerId,
        input.promotedOn,
      ],
    );
  }
}
