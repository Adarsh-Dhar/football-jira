import type { SqlClient } from "../../academy-youth-development/database/database.types.ts";

export interface PromotionApplication {
  clubId: string;
  playerId: string;
  promotedOn: string; // YYYY-MM-DD
}

/**
 * academy.player.promoted -> request a medical assessment.
 * Only the player id and promotion date cross the boundary;
 * no medical detail is exchanged in either direction.
 */
export class MedicalPromotionService {
  constructor(private readonly db: SqlClient) {}

  async applyPromotion(input: PromotionApplication): Promise<void> {
    await this.db.query(
      `INSERT INTO medp_clearance_requests
         (club_id, subject_id, request_type, requested_on, status)
       VALUES ($1, $2, 'promotion_medical', $3::date, 'requested')`,
      [input.clubId, input.playerId, input.promotedOn],
    );
  }
}
