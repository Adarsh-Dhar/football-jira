import type { SqlClient } from "./types.ts";
import { DomainReferenceError } from "./errors.ts";

export { DomainReferenceError } from "./errors.ts";
export type { SqlClient } from "./types.ts";

/**
 * Reference-owner assertions.
 *
 * Modules may store ids that point at records owned by OTHER feature
 * modules (players, staff, fixtures, departments, competitions).
 * Because no foreign key crosses a module boundary, every service
 * that accepts such an id must call the matching assert* helper on
 * BOTH create() and update() whenever the referenced id is set or
 * changed. Each helper queries by (club_id, id) so a record from
 * another club can never satisfy the check.
 *
 * Academy player ids and first-team squad player ids are DIFFERENT
 * namespaces: use assertAcademyPlayerExists for academy_youth
 * records and assertSquadPlayerExists everywhere else.
 */

const notFound = (type: string, id: string, clubId: string) =>
  new DomainReferenceError(type, id, clubId);

/** squad_players - first-team player reference owner. */
export async function assertSquadPlayerExists(
  db: SqlClient,
  clubId: string,
  playerId: string,
): Promise<void> {
  const result = await db.query<{ id: string }>(
    `SELECT id FROM squad_players WHERE club_id = $1 AND id = $2`,
    [clubId, playerId],
  );
  if (result.rows.length === 0) {
    throw notFound("squad_player", playerId, clubId);
  }
}

/** academy_players - academy/youth player reference owner. */
export async function assertAcademyPlayerExists(
  db: SqlClient,
  clubId: string,
  playerId: string,
): Promise<void> {
  const result = await db.query<{ id: string }>(
    `SELECT id FROM academy_players WHERE club_id = $1 AND id = $2`,
    [clubId, playerId],
  );
  if (result.rows.length === 0) {
    throw notFound("academy_player", playerId, clubId);
  }
}

/** hr_staff - staff member reference owner. */
export async function assertStaffExists(
  db: SqlClient,
  clubId: string,
  staffId: string,
): Promise<void> {
  const result = await db.query<{ id: string }>(
    `SELECT id FROM hr_staff WHERE club_id = $1 AND id = $2`,
    [clubId, staffId],
  );
  if (result.rows.length === 0) {
    throw notFound("staff", staffId, clubId);
  }
}

/** fixt_fixtures - fixture reference owner. */
export async function assertFixtureExists(
  db: SqlClient,
  clubId: string,
  fixtureId: string,
): Promise<void> {
  const result = await db.query<{ id: string }>(
    `SELECT id FROM fixt_fixtures WHERE club_id = $1 AND id = $2`,
    [clubId, fixtureId],
  );
  if (result.rows.length === 0) {
    throw notFound("fixture", fixtureId, clubId);
  }
}

/** dept_departments - department reference owner. */
export async function assertDepartmentExists(
  db: SqlClient,
  clubId: string,
  departmentId: string,
): Promise<void> {
  const result = await db.query<{ id: string }>(
    `SELECT id FROM dept_departments WHERE club_id = $1 AND id = $2`,
    [clubId, departmentId],
  );
  if (result.rows.length === 0) {
    throw notFound("department", departmentId, clubId);
  }
}

/** fixt_competitions - competition reference owner. */
export async function assertCompetitionExists(
  db: SqlClient,
  clubId: string,
  competitionId: string,
): Promise<void> {
  const result = await db.query<{ id: string }>(
    `SELECT id FROM fixt_competitions WHERE club_id = $1 AND id = $2`,
    [clubId, competitionId],
  );
  if (result.rows.length === 0) {
    throw notFound("competition", competitionId, clubId);
  }
}
