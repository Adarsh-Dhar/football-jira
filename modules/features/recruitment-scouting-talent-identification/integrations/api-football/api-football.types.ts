/**
 * API-Football (api-sports.io) v3 wire types plus the normalized
 * internal DTOs the recruitment module consumes. Raw provider
 * payloads are typed loosely on purpose: the provider adds and
 * removes fields between seasons, so the mapper treats everything
 * as optional and never invents values.
 */

// ------------------------------------------------------------ raw --

export interface ApiFootballPaging {
  current: number;
  total: number;
}

export interface ApiFootballResponse<T> {
  get?: string;
  parameters?: Record<string, unknown>;
  errors?: unknown[];
  results?: number;
  paging?: ApiFootballPaging;
  response?: T[];
}

export interface ApiFootballPlayerRaw {
  id?: number;
  name?: string;
  firstname?: string;
  lastname?: string;
  age?: number;
  birth?: {
    date?: string | null;
    place?: string | null;
    country?: string | null;
  };
  nationality?: string | null;
  height?: string | null;
  weight?: string | null;
  injured?: boolean | null;
  photo?: string | null;
}

export interface ApiFootballLeagueRaw {
  id?: number;
  name?: string;
  type?: string;
  season?: number | string | null;
  logo?: string | null;
  country?: { name?: string | null } | null;
}

export interface ApiFootballTeamRaw {
  id?: number;
  name?: string;
  logo?: string | null;
}

export interface ApiFootballGamesRaw {
  appearences?: number | null;
  lineups?: number | null;
  minutes?: number | null;
  number?: number | null;
  position?: string | null;
  rating?: string | null;
  captain?: boolean | null;
}

export interface ApiFootballSubstitutesRaw {
  /** Times the player came on as a substitute. */
  in?: number | null;
  /** Times the player was substituted off. */
  out?: number | null;
  /** Times named on the bench. */
  bench?: number | null;
}

export interface ApiFootballGoalsRaw {
  total?: number | null;
  assists?: number | null;
  saves?: number | null;
  conceded?: number | null;
}

export interface ApiFootballShotsRaw {
  total?: number | null;
  on?: number | null;
}

export interface ApiFootballPassesRaw {
  total?: number | null;
  key?: number | null;
  accuracy?: string | number | null;
}

export interface ApiFootballTacklesRaw {
  total?: number | null;
  blocks?: number | null;
  interceptions?: number | null;
}

export interface ApiFootballDuelsRaw {
  total?: number | null;
  won?: number | null;
}

export interface ApiFootballDribblesRaw {
  success?: number | null;
  attempts?: number | null;
}

export interface ApiFootballFoulsRaw {
  drawn?: number | null;
  committed?: number | null;
}

export interface ApiFootballCardsRaw {
  yellow?: number | null;
  yellowred?: number | null;
  red?: number | null;
}

export interface ApiFootballPenaltyRaw {
  won?: number | null;
  commited?: number | null;
  scored?: number | null;
  missed?: number | null;
  saved?: number | null;
}

export interface ApiFootballStatisticRaw {
  team?: ApiFootballTeamRaw | null;
  league?: ApiFootballLeagueRaw | null;
  games?: ApiFootballGamesRaw | null;
  goals?: ApiFootballGoalsRaw | null;
  shots?: ApiFootballShotsRaw | null;
  passes?: ApiFootballPassesRaw | null;
  tackles?: ApiFootballTacklesRaw | null;
  duels?: ApiFootballDuelsRaw | null;
  dribbles?: ApiFootballDribblesRaw | null;
  fouls?: ApiFootballFoulsRaw | null;
  cards?: ApiFootballCardsRaw | null;
  penalty?: ApiFootballPenaltyRaw | null;
  substitutes?: ApiFootballSubstitutesRaw | null;
}

export interface ApiFootballPlayerEntryRaw {
  player?: ApiFootballPlayerRaw | null;
  statistics?: ApiFootballStatisticRaw[] | null;
}

export interface ApiFootballStatisticsEntryRaw {
  player?: ApiFootballPlayerRaw | null;
  team?: ApiFootballTeamRaw | null;
  league?: ApiFootballLeagueRaw | null;
  statistics?: ApiFootballStatisticRaw[] | null;
}

// --------------------------------------------------------- DTOs --

export interface ExternalPlayerProfile {
  provider: string;
  providerPlayerId: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  age?: number;
  nationality?: string;
  birthDate?: string;
  birthPlace?: string;
  birthCountry?: string;
  height?: string;
  weight?: string;
  injured?: boolean;
  photoUrl?: string;
  position?: string;
  currentTeamName?: string;
  currentTeamId?: number;
  profileUrl?: string;
}

export interface ExternalPlayerSearchResult extends ExternalPlayerProfile {
  /** True when this club already imported the player. */
  alreadyImported?: boolean;
  importTargetId?: string;
}

export interface ExternalPlayerStatistics {
  provider: string;
  providerPlayerId: string;
  season?: string;
  competitionId?: number;
  competitionName?: string;
  teamId?: number;
  teamName?: string;
  position?: string;
  appearances?: number;
  starts?: number;
  minutes?: number;
  goals?: number;
  assists?: number;
  shots?: number;
  shotsOnTarget?: number;
  passes?: number;
  passAccuracy?: number;
  keyPasses?: number;
  tackles?: number;
  interceptions?: number;
  blocks?: number;
  duelsWon?: number;
  duelsTotal?: number;
  dribbleAttempts?: number;
  dribbleSuccess?: number;
  foulsCommitted?: number;
  yellowCards?: number;
  redCards?: number;
  penaltyScored?: number;
  penaltyMissed?: number;
  saves?: number;
  goalsConceded?: number;
  // Additional supported API-Football metrics mapped from fields the
  // provider already returns. xG is NOT part of the API-Football v3
  // statistics payload and is intentionally absent.
  substitutesIn?: number;
  substitutesOut?: number;
  bench?: number;
  foulsDrawn?: number;
  penaltyWon?: number;
  penaltyCommitted?: number;
  penaltySaved?: number;
  yellowRedCards?: number;
  rating?: string;
  sourceAttribution: string;
  fetchedAt: string;
}

export interface ExternalPlayerSearchQuery {
  search?: string;
  position?: string;
  nationality?: string;
  league?: string;
  team?: string;
  season?: string;
  page?: number;
}
