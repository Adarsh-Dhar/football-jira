import type { Seed } from "./seed.types.ts";

/**
 * Local-development sample data. Only produces statements when
 * a clubId is supplied and the environment is development or
 * test - production runs never receive sample children.
 */
export const seed: Seed = {
  id: "development",
  name: "Development sample data",
  dependsOn: ["age-groups", "team-categories"],
  statements: (ctx) => {
    if (
      !ctx.clubId ||
      !["development", "test"].includes(ctx.environment)
    ) {
      return [];
    }

    const clubId = ctx.clubId;

    return [
      {
        text: `INSERT INTO academy_players
                 (id, club_id, first_name, last_name, date_of_birth, status)
               VALUES
                 ('11111111-1111-4111-8111-111111111111', $1,
                  'Sample', 'Player One', '2015-01-15', 'active'),
                 ('22222222-2222-4222-8222-222222222222', $1,
                  'Sample', 'Player Two', '2014-06-20', 'active')
               ON CONFLICT DO NOTHING`,
        params: [clubId],
      },
      {
        text: `INSERT INTO guardians
                 (id, club_id, first_name, last_name, email)
               VALUES
                 ('33333333-3333-4333-8333-333333333333', $1,
                  'Sample', 'Guardian', 'sample.guardian@example.com')
               ON CONFLICT DO NOTHING`,
        params: [clubId],
      },
      {
        text: `INSERT INTO academy_teams
                 (id, club_id, name, age_group, category, season, status)
               VALUES
                 ('44444444-4444-4444-8444-444444444444', $1,
                  'U12 Development', 'U12', 'development',
                  'dev-season', 'active')
               ON CONFLICT DO NOTHING`,
        params: [clubId],
      },
      {
        text: `INSERT INTO team_players
                 (club_id, team_id, player_id, jersey_number)
               VALUES
                 ($1, '44444444-4444-4444-8444-444444444444',
                  '11111111-1111-4111-8111-111111111111', 7),
                 ($1, '44444444-4444-4444-8444-444444444444',
                  '22222222-2222-4222-8222-222222222222', 8)
               ON CONFLICT DO NOTHING`,
        params: [clubId],
      },
    ];
  },
};
