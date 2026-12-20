import type {
  ApiFootballPlayerEntryRaw,
  ApiFootballPlayerRaw,
  ApiFootballStatisticRaw,
  ApiFootballStatisticsEntryRaw,
  ApiFootballTeamRaw,
  ExternalPlayerProfile,
  ExternalPlayerStatistics,
} from "./api-football.types.ts";

export const API_FOOTBALL_PROVIDER = "api-football";

function str(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}

function num(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function bool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function firstStatistic(
  entry: ApiFootballPlayerEntryRaw | ApiFootballStatisticsEntryRaw,
): ApiFootballStatisticRaw | undefined {
  const stats = entry.statistics;
  return Array.isArray(stats) && stats.length > 0 ? stats[0] : undefined;
}

function teamFrom(
  stat: ApiFootballStatisticRaw | undefined,
  entry?: ApiFootballStatisticsEntryRaw,
): ApiFootballTeamRaw | undefined {
  return stat?.team ?? entry?.team ?? undefined;
}

/** Best-effort current team/position: first statistic block that has one. */
function currentAffiliation(
  entry: ApiFootballPlayerEntryRaw | ApiFootballStatisticsEntryRaw,
): { team?: ApiFootballTeamRaw; position?: string } {
  const stats = Array.isArray(entry.statistics) ? entry.statistics : [];
  for (const stat of stats) {
    const team = teamFrom(stat, entry as ApiFootballStatisticsEntryRaw);
    const position = str(stat?.games?.position);
    if (team?.name || position) return { team, position };
  }
  const fallbackTeam = (entry as ApiFootballStatisticsEntryRaw).team;
  return { team: fallbackTeam ?? undefined };
}

export function mapPlayerProfile(
  player: ApiFootballPlayerRaw | null | undefined,
  entry?: ApiFootballPlayerEntryRaw | ApiFootballStatisticsEntryRaw,
): ExternalPlayerProfile | null {
  if (!player?.id) return null;

  const affiliation = entry ? currentAffiliation(entry) : {};
  const birthDate = str(player.birth?.date);

  return {
    provider: API_FOOTBALL_PROVIDER,
    providerPlayerId: String(player.id),
    name: str(player.name),
    firstName: str(player.firstname),
    lastName: str(player.lastname),
    age: num(player.age),
    nationality: str(player.nationality),
    birthDate: birthDate && birthDate !== "0000-00-00" ? birthDate : undefined,
    birthPlace: str(player.birth?.place),
    birthCountry: str(player.birth?.country),
    height: str(player.height),
    weight: str(player.weight),
    injured: bool(player.injured),
    photoUrl: str(player.photo),
    position: affiliation.position,
    currentTeamName: str(affiliation.team?.name),
    currentTeamId: num(affiliation.team?.id),
    profileUrl: `https://www.api-football.com/players/${player.id}`,
  };
}

export function mapPlayerEntry(
  entry: ApiFootballPlayerEntryRaw,
): ExternalPlayerProfile | null {
  return mapPlayerProfile(entry.player, entry);
}

export function mapStatisticsEntry(
  entry: ApiFootballStatisticsEntryRaw,
  fetchedAt: Date,
): ExternalPlayerStatistics[] {
  const playerId = entry.player?.id;
  if (!playerId) return [];

  const stats = Array.isArray(entry.statistics) ? entry.statistics : [];
  const out: ExternalPlayerStatistics[] = [];

  for (const stat of stats) {
    const team = teamFrom(stat, entry);
    const league = stat?.league ?? entry.league ?? undefined;
    const games = stat?.games;

    out.push({
      provider: API_FOOTBALL_PROVIDER,
      providerPlayerId: String(playerId),
      season: str(league?.season),
      competitionId: num(league?.id),
      competitionName: str(league?.name),
      teamId: num(team?.id),
      teamName: str(team?.name),
      position: str(games?.position),
      appearances: num(games?.appearences),
      starts: num(games?.lineups),
      minutes: num(games?.minutes),
      goals: num(stat?.goals?.total),
      assists: num(stat?.goals?.assists),
      shots: num(stat?.shots?.total),
      shotsOnTarget: num(stat?.shots?.on),
      passes: num(stat?.passes?.total),
      passAccuracy: num(stat?.passes?.accuracy),
      keyPasses: num(stat?.passes?.key),
      tackles: num(stat?.tackles?.total),
      interceptions: num(stat?.tackles?.interceptions),
      blocks: num(stat?.tackles?.blocks),
      duelsWon: num(stat?.duels?.won),
      duelsTotal: num(stat?.duels?.total),
      dribbleAttempts: num(stat?.dribbles?.attempts),
      dribbleSuccess: num(stat?.dribbles?.success),
      foulsCommitted: num(stat?.fouls?.committed),
      yellowCards: num(stat?.cards?.yellow),
      redCards: num(stat?.cards?.red),
      penaltyScored: num(stat?.penalty?.scored),
      penaltyMissed: num(stat?.penalty?.missed),
      saves: num(stat?.goals?.saves),
      goalsConceded: num(stat?.goals?.conceded),
      substitutesIn: num(stat?.substitutes?.in),
      substitutesOut: num(stat?.substitutes?.out),
      bench: num(stat?.substitutes?.bench),
      foulsDrawn: num(stat?.fouls?.drawn),
      // API-Football spells the field "commited" (single t).
      penaltyWon: num(stat?.penalty?.won),
      penaltyCommitted: num(stat?.penalty?.commited),
      penaltySaved: num(stat?.penalty?.saved),
      yellowRedCards: num(stat?.cards?.yellowred),
      rating: str(games?.rating),
      sourceAttribution: `API-Football v3 - ${str(league?.name) ?? "unknown competition"}`,
      fetchedAt: fetchedAt.toISOString(),
    });
  }

  return out;
}

export function firstProfileFromSearch(
  entries: ApiFootballPlayerEntryRaw[],
): ExternalPlayerProfile[] {
  return entries
    .map(mapPlayerEntry)
    .filter((p): p is ExternalPlayerProfile => p !== null);
}
